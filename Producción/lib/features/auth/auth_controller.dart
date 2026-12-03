import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:novalab_api/novalab_api.dart';

import '../../core/config/app_providers.dart';
import '../../core/branding/branding_provider.dart';
import '../../core/i18n/app_strings.dart';
import '../../features/organization/organization_providers.dart';
import '../../features/orders/orders_providers.dart';
import '../../features/printers/printers_providers.dart';
import '../../features/queue/queue_providers.dart';
import 'auth_providers.dart';
import 'auth_state.dart';

/// Controla la sesión del operador/dueño (P-01).
///
/// La lógica de credenciales vive en el backend; aquí solo se orquesta la
/// llamada, se guarda el resultado y se persiste la sesión en el dispositivo.
class AuthController extends Notifier<AuthState> {
  @override
  AuthState build() {
    final initial = ref.watch(initialAuthStateProvider);
    // Al restaurar una sesión persistida (F5), validar la organización activa
    // contra el backend ANTES de que el router evalúe sus redirecciones, para
    // no enviar al usuario a /organization/create con datos de sesión obsoletos.
    if (initial.accessToken != null && initial.isInitializing) {
      _initSession();
    }
    return initial;
  }

  /// Valida la sesión restaurada contra `GET /api/organizations/current`
  /// (equivalente a `GET /api/auth/me` para el estado de membresía) y publica
  /// la organización vigente en [state] antes de desbloquear las redirecciones.
  Future<void> _initSession() async {
    try {
      await refreshSessionUser();
    } finally {
      state = state.copyWith(isInitializing: false);
    }
  }

  Future<bool> signIn({required String email, required String password}) async {
    state = state.copyWith(status: AuthStatus.authenticating, clearError: true);

    try {
      final response = await ref
          .read(novalabApiProvider)
          .getAuthApi()
          .login(
            loginRequest: LoginRequest(
              (b) => b
                ..email = email
                ..password = password,
            ),
          );
      final data = response.data;
      if (data == null) {
        state = state.copyWith(
          status: AuthStatus.unauthenticated,
          errorMessage: AppStrings.loginGenericError,
        );
        return false;
      }
      final next = AuthState(
        status: AuthStatus.authenticated,
        user: data.user,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      );
      state = next;
      await _persist(next);
      // Invalida todo el estado de dominio de la sesión anterior para que no
      // quede caché de otra organización al cambiar de cuenta sin recargar (F5).
      _invalidateDomainState();
      return true;
    } on DioException catch (error) {
      state = state.copyWith(
        status: AuthStatus.unauthenticated,
        errorMessage: _messageFor(error),
      );
      return false;
    }
  }

  Future<bool> signUp({
    required String name,
    required String email,
    required String password,
    required Role role,
  }) async {
    state = state.copyWith(status: AuthStatus.authenticating, clearError: true);

    try {
      final response = await ref
          .read(novalabApiProvider)
          .getAuthApi()
          .register(
            registerRequest: RegisterRequest(
              (b) => b
                ..name = name
                ..email = email
                ..password = password
                ..role = role,
            ),
          );
      final data = response.data;
      if (data == null) {
        state = state.copyWith(
          status: AuthStatus.unauthenticated,
          errorMessage: AppStrings.registerGenericError,
        );
        return false;
      }
      final next = AuthState(
        status: AuthStatus.authenticated,
        user: data.user,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      );
      state = next;
      await _persist(next);
      // Invalida todo el estado de dominio de la sesión anterior para que no
      // quede caché de otra organización al cambiar de cuenta sin recargar (F5).
      _invalidateDomainState();
      return true;
    } on DioException catch (error) {
      state = state.copyWith(
        status: AuthStatus.unauthenticated,
        errorMessage: _registerMessageFor(error),
      );
      return false;
    }
  }

  void signOut() {
    state = const AuthState();
    unawaited(_clearPersisted());
    // Invalida todo el estado de dominio para que el siguiente usuario que inicie
    // sesión en la misma pestaña no vea datos cacheados de la organización previa.
    _invalidateDomainState();
  }

  /// Limpia el mensaje de error de autenticación sin tocar la sesión.
  void clearError() {
    if (state.errorMessage != null) {
      state = state.copyWith(clearError: true);
    }
  }

  Future<void> refreshSessionUser() async {
    if (state.user == null) return;
    try {
      final response = await ref
          .read(novalabApiProvider)
          .getOrganizationsApi()
          .getCurrentOrganization();
      final status = response.data;
      if (status != null && state.user != null) {
        final updatedUser = state.user!.rebuild((b) {
          b
            ..organizationId = status.organization?.id
            ..organizationCode = status.organization?.code
            ..membershipStatus = status.membershipStatus;
        });
        final next = state.copyWith(user: updatedUser);
        state = next;
        await _persist(next);
      }
    } catch (_) {
      // Ignorar fallos de red al refrescar estado de sesión.
    }
  }

  Future<void> _persist(AuthState session) async {
    try {
      await ref.read(authTokenStoreProvider).save(session);
    } catch (_) {
      // No romper la sesión si falla la persistencia.
    }
  }

  Future<void> _clearPersisted() async {
    try {
      await ref.read(authTokenStoreProvider).clear();
    } catch (_) {
      // Ignorar fallos de almacenamiento al cerrar sesión.
    }
  }

  /// Invalida todos los providers de dominio que cachesan datos de la
  /// organización activa, para evitar contaminación entre sesiones de
  /// distintos usuarios en la misma pestaña sin recargar (F5).
  void _invalidateDomainState() {
    ref.invalidate(organizationStatusProvider);
    ref.invalidate(pendingRequestsProvider);
    ref.invalidate(organizationMembersProvider);
    ref.invalidate(organizationLogoProvider);
    ref.invalidate(printersProvider);
    ref.invalidate(printersFilterProvider);
    ref.invalidate(queueProvider);
    ref.invalidate(printJobIdsProvider);
    ref.invalidate(ordersListProvider);
    ref.invalidate(customersListProvider);
    ref.invalidate(customerSearchQueryProvider);
    ref.invalidate(productsCatalogProvider);
    ref.invalidate(brandingProvider);
  }

  String _messageFor(DioException error) {
    switch (error.response?.statusCode) {
      case 429:
        return AppStrings.loginTooManyAttempts;
      default:
        return AppStrings.loginGenericError;
    }
  }

  String _registerMessageFor(DioException error) {
    switch (error.response?.statusCode) {
      case 409:
        return AppStrings.registerEmailTaken;
      case 429:
        return AppStrings.loginTooManyAttempts;
      default:
        return AppStrings.registerGenericError;
    }
  }
}
