import { useState } from "react";

export function TermsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [_, setInternal] = useState(false);

  const legalText = `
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
`;

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="bg-[#1C2541] text-[#F8FAFC] w-full max-w-2xl p-6 rounded-xl shadow-2xl border border-[#3A506B] max-h-[85vh] overflow-y-auto">
        <div className="flex justify-between items-start mb-4">
          <h2 className="text-xl font-bold text-[#00FF87]">
            Términos y Condiciones de Uso y Aviso de Privacidad
          </h2>
          <button
            onClick={onClose}
            className="text-[#00FF87] hover:text-[#00FF87]/80"
          >
            Cerrar
          </button>
        </div>
        <pre className="text-sm text-[#CBD5E1] leading-relaxed whitespace-pre-wrap">
          {legalText}
        </pre>
      </div>
    </div>
  );
}
