import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:produccion/app.dart';
import 'package:produccion/core/api/api_client_factory.dart';
import 'package:produccion/core/config/app_config.dart';
import 'package:produccion/core/config/app_providers.dart';
import 'package:produccion/core/i18n/app_strings.dart';
import 'package:produccion/core/realtime/realtime_client.dart';
import 'package:produccion/core/realtime/realtime_providers.dart';
import 'package:produccion/features/auth/auth_providers.dart';
import 'package:produccion/features/auth/auth_state.dart';
import 'package:produccion/features/auth/data/auth_token_store.dart';
import 'package:novalab_api/novalab_api.dart';

/// Restaura una sesión con organización activa y verifica que, al recargar
/// (F5), el router no envíe al usuario a `/organization/create`.
void main() {
  testWidgets(
    'con sesión activa y organización, no redirige a crear organización',
    (tester) async {
      final store = InMemoryAuthTokenStore();
      final client = ApiClientFactory(
        const AppConfig(apiBaseUrl: 'http://localhost:8081', useMocks: true),
        mockLatency: Duration.zero,
      ).create();

      final session = AuthState(
        status: AuthStatus.authenticated,
        user: User(
          (b) => b
            ..id = 1
            ..name = 'Dueño Demo'
            ..email = 'dueno@novalab.mx'
            ..role = Role.owner
            ..organizationId = 1
            ..organizationCode = 'ORG-NOVA-101'
            ..membershipStatus = MembershipStatus.active,
        ),
        accessToken: 'test-token',
        refreshToken: 'test-token',
        isInitializing: true,
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            authTokenStoreProvider.overrideWithValue(store),
            novalabApiProvider.overrideWithValue(client),
            mockLatencyProvider.overrideWithValue(Duration.zero),
            initialAuthStateProvider.overrideWithValue(session),
            realtimeClientProvider.overrideWithValue(
              ManualRealtimeClient()..start(),
            ),
          ],
          child: const NovalabApp(),
        ),
      );
      await tester.pump(const Duration(milliseconds: 400));
      await tester.pumpAndSettle();

      // Sesión válida con organización activa: se queda en la app (tablero)
      // y no se redirige a crear organización ni se devuelve al login.
      expect(find.text(AppStrings.orgCreateTitle), findsNothing);
      expect(find.text(AppStrings.loginSubmit), findsNothing);
    },
  );
}
