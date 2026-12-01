import 'package:flutter/material.dart';

import '../../../core/i18n/app_strings.dart';
import '../../../core/theme/design_tokens.dart';

/// Diálogo modal con el texto de los Términos y Condiciones de Uso
/// y el Aviso de Privacidad de NOVALAB (estética terminal industrial).
class TermsModal extends StatelessWidget {
  const TermsModal({super.key});

  static const String _legalText = '''
NOVALAB — Términos y Condiciones de Uso y Aviso de Privacidad (v1.0.0)

1. Objeto de la plataforma
Proveer un sistema integral para la gestión de órdenes de manufactura bajo
pedido, trazabilidad en tiempo real para el consumidor final y control
administrativo/financiero del taller o empresa.

2. Aceptación por aplicación
Producción y Finanzas requieren aceptación expresa (opt-in mediante casilla)
antes de iniciar sesión o ingresar al panel operativo. El sistema registra
localmente la versión aceptada (novalab_terms_accepted_v1).
El portal de Seguimiento del Cliente opera con consentimiento tácito: al
ingresar y consultar un pedido se aceptan los términos, con aviso visible en
el pie de página y enlace al texto completo.

3. Cuentas y control de acceso (RBAC)
El administrador del tenant gestiona altas, bajas y roles de su equipo.
Las credenciales (usuarios, contraseñas y tokens JWT) son personales e
intransferibles. Cualquier actividad bajo una cuenta autenticada se presume
efectuada por su titular.

4. Uso aceptable y prohibiciones
Queda prohibido usar la plataforma para actividades ilícitas, vulnerar el
aislamiento multi-tenant, acceder a datos de otras organizaciones o realizar
pruebas de intrusión no autorizadas. También queda prohibido automatizar
consultas masivas o sobrecargar los endpoints públicos (/api/public/*).

5. Privacidad y protección de datos
Cada taller o empresa que opere su propia instancia es Responsable del
Tratamiento de los datos de sus empleados y clientes finales.
Datos recabados: nombre, identificador de usuario, rol, credenciales
(hash), nombre/alias del cliente, teléfono y historial de órdenes.
Finalidades: gestionar el ciclo de vida de las órdenes, permitir la consulta
pública del estatus (Folio + últimos 4 dígitos del teléfono) y generar
reportes internos de ingresos, egresos y saldos.
NOVALAB no comercializa, alquila ni transfiere bases de datos personales a
terceros con fines publicitarios.
Derechos ARCO: los titulares pueden ejercer acceso, rectificación,
cancelación u oposición ante el taller o empresa responsable.

6. Exención de garantías
En la modalidad autoalojada el software se entrega "TAL CUAL" (AS IS),
sin garantías expresas o implícitas. No se es responsable por pérdida de
datos por interrupciones eléctricas, fallos físicos de almacenamiento,
errores de configuración de red o ausencia de respaldos.

Licencia dual: código bajo Apache License 2.0 para uso comunitario
(autoalojado) y licencia comercial para entrega a clientes. No otorga
derechos sobre las marcas comerciales de NOVALAB.

Repositorio oficial: github.com/hibiINOVA/novalab-3-apps-proyect
''';

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: DesignTokens.bgElevated,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
        side: const BorderSide(color: DesignTokens.borderGlow, width: 1),
      ),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 640, maxHeight: 600),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            Container(
              padding: const EdgeInsets.all(DesignTokens.spaceMd),
              decoration: const BoxDecoration(
                border: Border(
                  bottom: BorderSide(color: DesignTokens.borderDim, width: 1),
                ),
              ),
              child: Row(
                children: <Widget>[
                  Expanded(
                    child: Text(
                      AppStrings.termsPrivacyTitle,
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 0.04,
                        color: DesignTokens.textPrimary,
                      ),
                    ),
                  ),
                  IconButton(
                    onPressed: () => Navigator.of(context).pop(),
                    icon: const Icon(Icons.close, size: 20),
                    color: DesignTokens.neonMint,
                  ),
                ],
              ),
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(DesignTokens.spaceMd),
                child: Text(
                  _legalText,
                  style: const TextStyle(
                    fontSize: 12,
                    height: 1.5,
                    color: Color(0xFF90A4AE),
                    fontFamily: 'monospace',
                  ),
                ),
              ),
            ),
            Container(
              padding: const EdgeInsets.all(DesignTokens.spaceMd),
              child: Align(
                alignment: Alignment.centerRight,
                child: TextButton(
                  onPressed: () => Navigator.of(context).pop(),
                  child: Text(
                    AppStrings.termsModalClose,
                    style: const TextStyle(
                      color: DesignTokens.neonMint,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
