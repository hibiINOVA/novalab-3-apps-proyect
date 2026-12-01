# Marco Legal, Licenciamiento, Términos de Uso y Aviso de Privacidad — NOVALAB

**Versión del documento:** v1.0.0 | **Última actualización:** Diciembre 2026

Este documento unifica el marco jurídico, las condiciones de propiedad intelectual, los términos de uso del servicio, las modalidades de consentimiento por aplicación y el aviso de privacidad que rigen el ecosistema NOVALAB (conformado por Producción, Seguimiento del Cliente, Finanzas y el Backend Único), tanto en su distribución abierta para la comunidad como en su entrega comercial a clientes finales.

---

## Parte I. Marco Legal y Modelo de Licenciamiento

Con inspiración en ecosistemas abiertos de manufactura digital como Klipper, NOVALAB opera bajo un esquema de licenciamiento dual que protege la autoría intelectual del proyecto mientras fomenta su adopción libre en talleres, laboratorios y emprendimientos.

### 1. Licencia de Código Abierto (Apache License 2.0) — Uso Autoalojado (Self-Hosted)

El código fuente del ecosistema NOVALAB se distribuye bajo la **Licencia Apache 2.0**, facultando a cualquier taller, laboratorio maker o emprendedor para:

- Usar, estudiar y modificar el software sin costo de licencia en su propia infraestructura (Raspberry Pi, servidor local o nube propia).
- Personalizar la identidad visual (branding), logotipos, colores, catálogos y flujos internos para adaptarlos a su propia marca comercial.
- Distribuir mejoras o derivados, siempre que se conserven íntegros los avisos originales de derechos de autor (Copyright) y atribución a NOVALAB / hibiINOVA.

**Alcance:** Esta licencia cubre exclusivamente el código fuente; no otorga derechos sobre las marcas comerciales de NOVALAB ni incluye soporte técnico dedicado o garantía de disponibilidad sin un contrato comercial vigente.

### 2. Licencia Comercial y Servicio Administrado — Entrega a Clientes

Para empresas, talleres o clientes que contraten la implementación llave en mano, hospedaje administrado o soporte técnico dedicado:

- Se otorga una **licencia de uso comercial no exclusiva, intransferible y revocable**, vinculada a la vigencia del contrato o suscripción acordada.
- El cliente conserva en todo momento la titularidad y propiedad absoluta sobre sus bases de datos, registros operativos, movimientos financieros y cartera de clientes.

### 3. Acuerdo de Nivel de Servicio (SLA) y Soporte

| Concepto | Modalidad Autoalojada (Comunidad / Apache 2.0) | Modalidad Comercial / Entrega a Cliente |
|----------|-----------------------------------------------|-----------------------------------------|
| Costo de Licencia | Gratuito (Apache License 2.0) | Conforme a contrato o plan comercial vigente |
| Infraestructura | Hardware propio del usuario (ej. Raspberry Pi) | Servidor dedicado del cliente o instancia administrada |
| Actualizaciones | Vía repositorio oficial (git pull / GitHub Releases) | Actualizaciones programadas con continuidad operativa |
| Respaldos (Backups) | Configurados y gestionados por el usuario | Respaldos automáticos periódicos de base de datos |
| Soporte Técnico | Comunidad e Issues en GitHub | Atención directa por canal acordado en horario hábil |

---

## Parte II. Términos y Condiciones de Uso del Servicio

Al acceder, registrarse o utilizar cualquiera de las aplicaciones que integran el ecosistema NOVALAB, el usuario o empresa cliente acepta quedar vinculado por las siguientes disposiciones.

### 1. Objeto de la Plataforma

Proveer un sistema integral para la gestión de órdenes de manufactura bajo pedido, trazabilidad en tiempo real para el consumidor final y control administrativo/financiero del taller o empresa.

### 2. Modalidades de Aceptación por Aplicación

Para equilibrar la seguridad operativa con la experiencia del usuario final, el sistema aplica dos mecanismos de consentimiento diferenciados:

**Consentimiento Expreso (Módulos de Producción y Finanzas):**

El acceso a las aplicaciones internas de Producción y Finanzas requiere la aceptación explícita e informada de estos Términos y Condiciones y del Aviso de Privacidad mediante casilla de verificación activa (opt-in) antes de iniciar sesión o ingresar al panel operativo.

El sistema registra localmente la versión aceptada (v1.0.0). Ante actualizaciones sustanciales del presente documento, se solicitará una nueva aceptación expresa antes de continuar operando.

**Consentimiento Tácito (Portal de Seguimiento del Cliente):**

Con el propósito de brindar una consulta inmediata y sin fricciones al consumidor final, el simple ingreso, navegación o consulta de pedidos en el Portal de Seguimiento del Cliente constituye la aceptación plena, tácita e incondicional de los presentes Términos y Condiciones de Uso y del Aviso de Privacidad.

El portal mantiene visible en todo momento un aviso informativo en el pie de página junto con acceso directo al texto íntegro de este documento para su libre consulta.

### 3. Gestión de Cuentas y Control de Acceso (RBAC)

El administrador del tenant (taller o empresa) es el único responsable de gestionar las altas, bajas y asignación de roles (Admin, Operador, etc.) de su equipo de trabajo.

Las credenciales de acceso (usuarios, contraseñas y tokens JWT) son personales e intransferibles. Cualquier actividad realizada bajo una cuenta autenticada se presumirá efectuada por su titular.

### 4. Uso Aceptable y Prohibiciones

Queda estrictamente prohibido:

- Utilizar la plataforma para registrar, almacenar o gestionar actividades ilícitas.
- Intentar vulnerar el aislamiento lógico multi-tenant, acceder a datos de otras organizaciones o realizar pruebas de intrusión no autorizadas.
- Automatizar consultas masivas o sobrecargar intencionalmente los endpoints públicos (`/api/public/*`).

### 5. Exención de Garantías y Limitación de Responsabilidad

En la modalidad autoalojada, el software se entrega **"TAL CUAL" ("AS IS")**, sin garantías expresas o implícitas de comerciabilidad o idoneidad para un fin particular.

Ni el autor ni los colaboradores de NOVALAB serán responsables por pérdida de datos ocasionada por interrupciones eléctricas, fallos físicos en medios de almacenamiento (tarjetas SD, discos), errores de configuración de red local o ausencia de respaldos por parte del administrador de la instancia.

---

## Parte III. Aviso de Privacidad y Protección de Datos Personales

En cumplimiento con la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP) y principios internacionales de privacidad desde el diseño.

### 1. Responsable del Tratamiento

Cada taller, laboratorio o empresa que opere su propia instancia o tenant dentro del ecosistema NOVALAB actúa como **Responsable del Tratamiento** respecto de los datos personales de sus empleados y clientes finales. En instancias administradas directamente por NOVALAB, éste actuará como Encargado o Responsable según la relación contractual aplicable.

### 2. Datos Personales Recabados

**Personal operativo y administrativo (Producción y Finanzas):** Nombre, identificador de usuario, rol asignado y credenciales de acceso almacenadas mediante cifrado criptográfico irreversible (hash).

**Clientes finales (Seguimiento de Pedidos):** Nombre o alias de identificación, número telefónico (empleado para notificaciones de pedido y validación parcial de seguridad mediante sus últimos 4 dígitos) e historial de órdenes.

**Registros operativos y financieros:** Conceptos de trabajo, fechas de entrega, anticipos, saldos y movimientos de caja vinculados a cada folio.

### 3. Finalidades del Tratamiento

Los datos recabados se utilizan única y exclusivamente para:

- Gestionar el ciclo de vida de las órdenes de trabajo en taller.
- Permitir al cliente final consultar el estatus de su pedido mediante la combinación de Folio + últimos 4 dígitos de teléfono.
- Generar reportes internos de ingresos, egresos y saldos pendientes para la administración del negocio.

NOVALAB no comercializa, alquila ni transfiere bases de datos personales a terceros con fines publicitarios o comerciales.

### 4. Medidas de Seguridad Técnicas y Administrativas

- **Aislamiento Multi-Tenant:** Separación lógica estricta de registros por organización en el backend.
- **Cifrado en Tránsito:** Todas las comunicaciones entre los frontends (GitHub Pages) y el servidor (Tailscale Funnel) viajan cifradas mediante protocolos HTTPS / TLS.
- **Principio de Minimización de Datos:** El portal público de seguimiento (`/api/public/*`) expone únicamente el estado operativo del pedido, omitiendo datos sensibles o información financiera interna.

### 5. Derechos ARCO (Acceso, Rectificación, Cancelación y Oposición)

Los titulares de los datos personales pueden ejercer en todo momento sus derechos de Acceso, Rectificación, Cancelación u Oposición (ARCO), así como revocar su consentimiento, presentando una solicitud directa ante el taller o empresa responsable de su orden de servicio.

---

## Parte IV. Autoría y Contacto

**Autor y Arquitecto del Ecosistema:** hibiINOVA — Proyecto Final de Carrera y Plataforma Base de NOVALAB.

**Repositorio Oficial:** github.com/hibiINOVA/novalab-3-apps-proyect

---

*Documento de carácter jurídico y operativo que rige el ecosistema NOVALAB en todas sus modalidades de distribución y uso.*
