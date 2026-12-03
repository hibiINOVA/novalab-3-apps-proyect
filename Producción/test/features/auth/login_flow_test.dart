import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:produccion/app.dart';
import 'package:produccion/core/api/mock/mock_backend.dart';
import 'package:produccion/core/config/app_providers.dart';
import 'package:produccion/core/i18n/app_strings.dart';
import 'package:produccion/core/realtime/realtime_client.dart';
import 'package:produccion/core/realtime/realtime_providers.dart';
import 'package:produccion/features/auth/auth_providers.dart';
import 'package:produccion/features/auth/data/auth_token_store.dart';

void main() {
  testWidgets('login entra al tablero y logout regresa al login', (
    tester,
  ) async {
    final store = InMemoryAuthTokenStore();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          authTokenStoreProvider.overrideWithValue(store),
          mockLatencyProvider.overrideWithValue(Duration.zero),
          realtimeClientProvider.overrideWithValue(
            ManualRealtimeClient()..start(),
          ),
        ],
        child: const NovalabApp(),
      ),
    );
    // Deja responder al backend simulado.
    await tester.pump(const Duration(milliseconds: 400));
    await tester.pumpAndSettle();

    expect(find.text(AppStrings.loginSubmit), findsOneWidget);

    await tester.enterText(find.byType(TextFormField).at(0), kMockOwnerEmail);
    await tester.enterText(find.byType(TextFormField).at(1), kMockPassword);
    // Consentimiento expreso de Términos y Condiciones (requerido para entrar).
    await tester.tap(find.byType(Checkbox));
    await tester.pump();
    await tester.tap(find.widgetWithText(FilledButton, AppStrings.loginSubmit));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));
    await tester.pumpAndSettle();

    expect(find.text(AppStrings.navPrinters), findsWidgets);
    expect(await store.read(), isNotNull);

    await tester.tap(find.byIcon(Icons.logout));
    await tester.pumpAndSettle();

    expect(find.text(AppStrings.loginSubmit), findsOneWidget);
  });

  testWidgets('credenciales incorrectas muestran un aviso', (tester) async {
    final store = InMemoryAuthTokenStore();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          authTokenStoreProvider.overrideWithValue(store),
          mockLatencyProvider.overrideWithValue(Duration.zero),
          realtimeClientProvider.overrideWithValue(
            ManualRealtimeClient()..start(),
          ),
        ],
        child: const NovalabApp(),
      ),
    );
    await tester.pump(const Duration(milliseconds: 400));
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextFormField).at(0), kMockOwnerEmail);
    await tester.enterText(find.byType(TextFormField).at(1), 'incorrecta');
    await tester.tap(find.byType(Checkbox));
    await tester.pump();
    await tester.tap(find.widgetWithText(FilledButton, AppStrings.loginSubmit));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));
    await tester.pumpAndSettle();

    expect(find.text(AppStrings.loginGenericError), findsOneWidget);
    expect(await store.read(), isNull);
  });

  testWidgets(
    'cambiar de usuario sin recargar muestra los datos del nuevo usuario',
    (tester) async {
      final store = InMemoryAuthTokenStore();
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            authTokenStoreProvider.overrideWithValue(store),
            mockLatencyProvider.overrideWithValue(Duration.zero),
            realtimeClientProvider.overrideWithValue(
              ManualRealtimeClient()..start(),
            ),
          ],
          child: const NovalabApp(),
        ),
      );
      await tester.pump(const Duration(milliseconds: 400));
      await tester.pumpAndSettle();

      // --- Usuario 1: Dueño Demo (ORG-NOVA-101) ---
      await tester.enterText(find.byType(TextFormField).at(0), kMockOwnerEmail);
      await tester.enterText(find.byType(TextFormField).at(1), kMockPassword);
      await tester.tap(find.byType(Checkbox));
      await tester.pump();
      await tester.tap(
        find.widgetWithText(FilledButton, AppStrings.loginSubmit),
      );
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
      await tester.pumpAndSettle();

      expect(find.textContaining('ORG-NOVA-101'), findsOneWidget);

      // --- Cerrar sesión en la misma pestaña (sin F5) ---
      await tester.tap(find.byIcon(Icons.logout));
      await tester.pumpAndSettle();
      expect(find.text(AppStrings.loginSubmit), findsOneWidget);

      // --- Usuario 2: Administrador Bajío (ORG-NOVA-202), misma instancia ---
      await tester.enterText(
        find.byType(TextFormField).at(0),
        'admin.bajio@novalab.mx',
      );
      await tester.enterText(find.byType(TextFormField).at(1), kMockPassword);
      await tester.tap(find.byType(Checkbox));
      await tester.pump();
      await tester.tap(
        find.widgetWithText(FilledButton, AppStrings.loginSubmit),
      );
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
      await tester.pumpAndSettle();

      // Debe mostrar la organización del segundo usuario, no la cacheada del primero.
      expect(find.textContaining('ORG-NOVA-202'), findsOneWidget);
      expect(find.textContaining('ORG-NOVA-101'), findsNothing);
    },
  );
}
