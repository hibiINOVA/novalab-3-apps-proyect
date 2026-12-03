import 'dart:convert';

import 'package:novalab_api/novalab_api.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../auth_state.dart';

/// Almacenamiento de la sesión (P-01: sesión persistente en el dispositivo).
///
/// En web respalda en `localStorage` a través de SharedPreferences. No guarda
/// contraseñas; solo tokens y datos mínimos del usuario.
abstract interface class AuthTokenStore {
  /// Devuelve la sesión guardada, o `null` si no hay o está corrupta.
  Future<AuthState?> read();

  Future<void> save(AuthState state);

  Future<void> clear();

  /// Devuelve si el usuario ya aceptó los Términos y Condiciones (v1).
  Future<bool> readTermsAccepted();

  /// Guarda si el usuario aceptó los Términos y Condiciones (v1).
  Future<void> saveTermsAccepted(bool accepted);
}

class SharedPreferencesAuthTokenStore implements AuthTokenStore {
  SharedPreferencesAuthTokenStore(this._prefs);

  final SharedPreferences _prefs;

  static const String _accessKey = 'auth.access_token';
  static const String _refreshKey = 'auth.refresh_token';
  static const String _userKey = 'auth.user';
  static const String _termsKey = 'novalab_terms_accepted_v1';

  @override
  Future<AuthState?> read() async {
    final accessToken = _prefs.getString(_accessKey);
    final refreshToken = _prefs.getString(_refreshKey);
    if (accessToken == null || accessToken.isEmpty) return null;

    return AuthState(
      status: AuthStatus.authenticated,
      accessToken: accessToken,
      refreshToken: refreshToken,
      user: _decodeUser(_prefs.getString(_userKey)),
    );
  }

  @override
  Future<void> save(AuthState state) async {
    final accessToken = state.accessToken;
    if (accessToken == null || accessToken.isEmpty) return;
    await _prefs.setString(_accessKey, accessToken);
    if (state.refreshToken != null) {
      await _prefs.setString(_refreshKey, state.refreshToken!);
    }
    if (state.user != null) {
      await _prefs.setString(_userKey, _encodeUser(state.user!));
    }
  }

  @override
  Future<void> clear() async {
    await _prefs.remove(_accessKey);
    await _prefs.remove(_refreshKey);
    await _prefs.remove(_userKey);
  }

  @override
  Future<bool> readTermsAccepted() async => _prefs.getBool(_termsKey) ?? false;

  @override
  Future<void> saveTermsAccepted(bool accepted) async =>
      await _prefs.setBool(_termsKey, accepted);

  String _encodeUser(User user) => jsonEncode(<String, Object?>{
        'id': user.id,
        'name': user.name,
        'email': user.email,
        'role': user.role == Role.owner ? 'owner' : 'operator',
        'organization_id': user.organizationId,
        'organization_code': user.organizationCode,
        'membership_status': user.membershipStatus?.name,
      });

  User? _decodeUser(String? raw) {
    if (raw == null) return null;
    try {
      final map = jsonDecode(raw) as Map<String, dynamic>;
      return User(
        (b) => b
          ..id = map['id'] as int
          ..name = map['name'] as String
          ..email = map['email'] as String
          ..role = map['role'] == 'owner' ? Role.owner : Role.operator_
          ..organizationId = map['organization_id'] as int?
          ..organizationCode = map['organization_code'] as String?
          ..membershipStatus = _decodeMembership(map['membership_status']),
      );
    } catch (_) {
      return null;
    }
  }

  MembershipStatus? _decodeMembership(Object? value) {
    if (value == null) return null;
    try {
      return MembershipStatus.valueOf(value.toString());
    } catch (_) {
      return null;
    }
  }
}

/// Implementación en memoria para pruebas.
class InMemoryAuthTokenStore implements AuthTokenStore {
  AuthState? _state;
  bool _termsAccepted = false;

  @override
  Future<AuthState?> read() async => _state;

  @override
  Future<void> save(AuthState state) async => _state = state;

  @override
  Future<void> clear() async => _state = null;

  @override
  Future<bool> readTermsAccepted() async => _termsAccepted;

  @override
  Future<void> saveTermsAccepted(bool accepted) async =>
      _termsAccepted = accepted;
}
