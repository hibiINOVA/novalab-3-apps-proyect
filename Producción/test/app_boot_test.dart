import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:produccion/app.dart';
import 'package:produccion/core/api/api_client_factory.dart';
import 'package:produccion/core/config/app_config.dart';
import 'package:produccion/core/config/app_providers.dart';
import 'package:produccion/core/i18n/app_strings.dart';
import 'package:produccion/core/realtime/realtime_client.dart';
import 'package:produccion/core/realtime/realtime_providers.dart';

void main() {
  testWidgets('sin sesión la app arranca en la pantalla de login', (
    tester,
  ) async {
    final client = ApiClientFactory(
      const AppConfig(apiBaseUrl: 'http://localhost:8081', useMocks: true),
      mockLatency: Duration.zero,
    ).create();

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          novalabApiProvider.overrideWithValue(client),
          mockLatencyProvider.overrideWithValue(Duration.zero),
          realtimeClientProvider.overrideWithValue(
            ManualRealtimeClient()..start(),
          ),
        ],
        child: const NovalabApp(),
      ),
    );
    // Deja responder al backend simulado (tiene latencia artificial).
    await tester.pump(const Duration(milliseconds: 400));
    await tester.pumpAndSettle();

    expect(find.text(AppStrings.appTitle), findsOneWidget);
    expect(find.text(AppStrings.loginSubmit), findsOneWidget);
  });
}
