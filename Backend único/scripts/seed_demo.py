"""Poblado realista e idempotente de la base de datos activa de NOVALAB.

Dopea la base de datos que usa el servicio backend activo (puerto :8081/
:8082) con datos de un taller de manufactura digital listo para demostración
con clientes y evaluadores.

Diseño idempotente: no borra ni duplica registros. Cada entidad se identifica
por una clave natural (email de usuario/cliente, folio de orden, nombre de
impresora, material+color de spool) y solo se inserta si aún no existe.
Se puede volver a ejecutar tantas veces como se quiera.

Uso (apuntando a la DB activa del backend en la Raspberry Pi):

    NOVALAB_DB_URL=sqlite:////opt/novalab/data/novalab.db \
      python -m scripts.seed_demo

O, si se ejecuta desde la raíz del repo con la DB local:

    python -m scripts.seed_demo

Credenciales demo (todas usan la misma contraseña de prueba "novalab"):
  - dueno@novalab.mx      -> owner   (Administrador / Dueño)
  - operador@novalab.mx   -> operator (Operador de Taller)
  - finanzas@novalab.mx   -> operator (Finanzas)

Nunca uses estas credenciales en producción; son únicamente de demostración.
"""

from __future__ import annotations

from datetime import UTC, date, datetime, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy import select
from sqlalchemy.orm import Session

# Permite ejecutar el script como `python -m scripts.seed_demo` desde la raíz
# del backend o como archivo suelto.
try:  # pragma: no cover - compatibilidad de importación
    from app.config import settings
    from app.db import Base, get_engine, get_session_factory, init_db
    from app.models import (
        Business,
        Customer,
        Expense,
        Order,
        OrderItem,
        OrderStatusHistory,
        Organization,
        OrganizationMember,
        PrintJob,
        Printer,
        Product,
        Spool,
        Setting,
        User,
    )
    from app.security import hash_password, new_tracking_token
except Exception:  # pragma: no cover - ejecución directa por ruta de archivo
    import os
    import sys

    sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
    from app.config import settings  # noqa: E402
    from app.db import Base, get_engine, get_session_factory, init_db  # noqa: E402
    from app.models import (  # noqa: E402
        Business,
        Customer,
        Expense,
        Order,
        OrderItem,
        OrderStatusHistory,
        Organization,
        OrganizationMember,
        PrintJob,
        Printer,
        Product,
        Spool,
        Setting,
        User,
    )
    from app.security import hash_password, new_tracking_token  # noqa: E402

DEMO_PASSWORD = "novalab"
_TZ = ZoneInfo("America/Mexico_City")
_ORG_CODE = "ORG-NOVA-101"
_ORG_NAME = "NOVALAB — Manufactura Digital & Prototipado"

# ---------------------------------------------------------------------------
# Usuarios demo (RBAC): dueño, operador y finanzas.
# ---------------------------------------------------------------------------
USERS = [
    {
        "name": "Dueño NOVALAB",
        "email": "dueno@novalab.mx",
        "role": "owner",
    },
    {
        "name": "Operador de Taller",
        "email": "operador@novalab.mx",
        "role": "operator",
    },
    {
        "name": "Responsable de Finanzas",
        "email": "finanzas@novalab.mx",
        "role": "operator",
    },
]

# ---------------------------------------------------------------------------
# Clientes (teléfonos válidos MX para probar folio + últimos 4 dígitos en
# el portal de Seguimiento del Cliente).
# ---------------------------------------------------------------------------
CLIENTES = [
    ("Ana López", "55 1234 5678", "ana@example.com"),
    ("Carlos Méndez", "55 2345 6789", "carlos@example.com"),
    ("Sofía Ramírez", "55 3456 7890", "sofia@example.com"),
    ("Luis Torres", "55 4567 8901", None),
    ("Mariana Cruz", "55 5678 9012", "mariana@example.com"),
    ("Juan Pérez", "55 1111 2222", "juan@example.com"),
    ("Lucía Gómez", "55 3333 4444", "lucia@example.com"),
    ("Miguel Ángel", "55 5555 6666", "miguel@example.com"),
    ("Valentina Rojas", "55 7777 8888", "valentina@example.com"),
    ("Diego Herrera", "55 9999 0000", "diego@example.com"),
    ("Elena Vargas", "55 2222 3333", "elena@example.com"),
    ("Andrés Castillo", "55 4444 5555", "andres@example.com"),
]

# ---------------------------------------------------------------------------
# Materiales / filamentos con costo por kg en MXN.
# ---------------------------------------------------------------------------
SPOOLS = [
    ("PLA+", "Blanco", 350.0),
    ("PLA+", "Negro", 360.0),
    ("PETG", "Azul", 420.0),
    ("PETG", "Negro", 410.0),
    ("ASA", "Gris", 520.0),
    ("TPU", "Negro", 680.0),
]

# ---------------------------------------------------------------------------
# Impresoras del taller. La protagonista es la Ender-3 V3 SE (Klipper/Moonraker)
# controlada desde el mismo nodo Raspberry Pi que aloja el backend.
# ---------------------------------------------------------------------------
IMPRESORAS = [
    {
        "name": "Ender-3 V3 SE (Klipper)",
        "model": "Creality Ender-3 V3 SE",
        "octoprint_url": "http://192.168.1.84",
        "state": "idle",
        "bed_width": 220.0,
        "bed_depth": 220.0,
        "camera_available": True,
        "notes": (
            "Controlada por Klipper + Moonraker desde el mismo nodo Raspberry Pi "
            "que aloja el backend de NOVALAB. Host: ender3 (192.168.1.84). "
            "Cámara vía snapshot del backend (BE-08)."
        ),
    },
    {
        "name": "Segunda FDM (Reserva)",
        "model": "Creality Ender-3 V2",
        "octoprint_url": None,
        "state": "idle",
        "bed_width": 220.0,
        "bed_depth": 220.0,
        "camera_available": False,
        "notes": "Impresora FDM de respaldo para pedidos pequeños y pruebas de material.",
    },
    {
        "name": "Cortadora Láser CO2",
        "model": "K40 40W",
        "octoprint_url": None,
        "state": "idle",
        "bed_width": 300.0,
        "bed_depth": 200.0,
        "camera_available": False,
        "notes": "Grabado y corte de acrílico, madera y cartón para post-procesado.",
    },
]

# ---------------------------------------------------------------------------
# Productos del catálogo (ya existen varios en la seed base; estos se agregan
# solo si no hay ninguno con ese nombre exacto en la org).
# ---------------------------------------------------------------------------
PRODUCTOS = [
    ("Portavasos hexagonal", "PETG", "Azul", 28, 35, 120.0, True),
    ("Llavero personalizado", "PLA+", "Blanco", 8, 15, 80.0, True),
    ("Soporte de celular", "PETG", "Negro", 45, 55, 180.0, True),
    ("Maceta pequeña", "PLA+", "Blanco", 60, 75, 220.0, True),
    ("Organizador de escritorio", "PETG", "Negro", 120, 150, 350.0, True),
    ("Mini figura dragón", "PLA+", "Verde", 15, 40, 90.0, True),
    ("Soporte de auriculares", "PETG", "Negro", 35, 60, 150.0, True),
    ("Caja de herramientas", "ABS", "Gris", 90, 200, 400.0, False),
    ("Torre de calibración", "PLA+", "Blanco", 12, 25, 60.0, True),
    ("Pieza de engranaje", "ASA", "Gris", 32, 90, 210.0, True),
]

# Estados del flujo de producción que debe cubrir la demostración.
ESTADOS_FLUJO = [
    "confirmed",   # cotización / pendiente de aceptación
    "queued",      # en diseño / preparación de cola
    "printing",    # imprimiendo en la Ender-3 V3 SE
    "printed",     # post-procesado / impreso
    "packed",      # listo para entrega (empaquetado)
    "shipped",     # en tránsito
    "delivered",   # entregado al cliente
    "cancelled",   # cancelado
]


def _get_or_create_user(db: Session, data: dict) -> User:
    user = db.scalar(select(User).where(User.email == data["email"]))
    if user is None:
        user = User(
            name=data["name"],
            email=data["email"],
            password_hash=hash_password(DEMO_PASSWORD),
            role=data["role"],
            membership_status="active",
        )
        db.add(user)
        db.flush()
    return user


def _ensure_organization_and_business(db: Session) -> Organization:
    org = db.scalar(
        select(Organization).where(Organization.code == _ORG_CODE)
    )
    if org is None:
        org = Organization(code=_ORG_CODE, name=_ORG_NAME, owner_id=None)
        db.add(org)
        db.flush()

    org.name = _ORG_NAME
    org.description = (
        "Taller de manufactura digital y prototipado rápido con impresoras 3D "
        "FDM (Klipper/Moonraker), cortadora láser y post-procesado. Servicios "
        "de impresión bajo demanda para clientes locales."
    )

    # Owner: asignar al usuario dueño si existe y no hay owner.
    dueno = db.scalar(select(User).where(User.email == "dueno@novalab.mx"))
    if org.owner_id is None and dueno is not None:
        org.owner_id = dueno.id

    db.flush()

    # Miembros activos de la organización.
    for u in db.scalars(select(User)).all():
        if u.organization_id != org.id:
            u.organization_id = org.id
            u.membership_status = "active"
        memb = db.scalar(
            select(OrganizationMember).where(
                OrganizationMember.user_id == u.id,
                OrganizationMember.organization_id == org.id,
            )
        )
        if memb is None:
            db.add(
                OrganizationMember(
                    user_id=u.id,
                    organization_id=org.id,
                    status="active",
                )
            )

    # Negocio / branding por organización.
    business = db.scalar(select(Business).where(Business.organization_id == org.id))
    if business is None:
        business = Business(organization_id=org.id)
        db.add(business)
    business.business_name = _ORG_NAME
    business.primary_color = "#0B132B"
    business.accent_color = "#00FF87"
    business.background_color = "#FFFFFF"
    business.currency = "MXN"
    business.timezone = "America/Mexico_City"
    business.language = "es-MX"
    business.electricity_tariff_kwh = 4.5
    business.printer_kw = 0.15
    business.monthly_goal = 75000.0

    db.flush()
    return org


def _ensure_spools(db: Session, org: Organization) -> None:
    for material, color, cost_per_kg in SPOOLS:
        existe = db.scalar(
            select(Spool).where(
                Spool.organization_id == org.id,
                Spool.material == material,
                Spool.color == color,
            )
        )
        if existe is None:
            db.add(
                Spool(
                    organization_id=org.id,
                    material=material,
                    color=color,
                    grams_total=1000.0,
                    grams_remaining=1000.0,
                    cost_per_kg=cost_per_kg,
                )
            )


def _ensure_impresoras(db: Session, org: Organization) -> None:
    for datos in IMPRESORAS:
        existe = db.scalar(
            select(Printer).where(
                Printer.organization_id == org.id,
                Printer.name == datos["name"],
            )
        )
        if existe is None:
            db.add(
                Printer(
                    organization_id=org.id,
                    name=datos["name"],
                    model=datos["model"],
                    octoprint_url=datos["octoprint_url"],
                    state=datos["state"],
                    bed_width=datos["bed_width"],
                    bed_depth=datos["bed_depth"],
                    camera_available=datos["camera_available"],
                    camera_urls=datos["notes"],  # notas técnicas (JSON-like)
                    loaded_spool_id=None,
                    last_seen=datetime.now(UTC),
                )
            )


def _ensure_productos(db: Session, org: Organization) -> None:
    existentes = {
        p.name for p in db.scalars(
            select(Product).where(Product.organization_id == org.id)
        ).all()
    }
    for nombre, material, color, peso, minutos, precio, gcode in PRODUCTOS:
        if nombre in existentes:
            continue
        db.add(
            Product(
                organization_id=org.id,
                name=nombre,
                material=material,
                color=color,
                estimated_weight_g=float(peso),
                estimated_minutes=minutos,
                base_price=precio,
                has_gcode=gcode,
            )
        )


def _ensure_clientes(db: Session, org: Organization) -> None:
    for nombre, telefono, email in CLIENTES:
        existe = db.scalar(
            select(Customer).where(
                Customer.organization_id == org.id,
                Customer.phone == telefono,
            )
        )
        if existe is None:
            db.add(
                Customer(
                    organization_id=org.id,
                    name=nombre,
                    phone=telefono,
                    email=email,
                    notes="Cliente demo para pruebas de seguimiento (folio + últimos 4 dígitos del teléfono).",
                )
            )


def _ensure_ordenes_y_finanzas(
    db: Session, org: Organization, usuarios: dict, impresoras: dict
) -> None:
    """Crea órdenes de muestra en todos los estados del flujo y gastos.

    Idempotente: usa un flag de settings para no duplicar si ya se ejecutó.
    """
    flag = db.scalar(
        select(Setting.value).where(Setting.key == "demo_datos_seeded")
    )
    if flag is not None:
        return

    productos = list(
        db.scalars(
            select(Product).where(Product.organization_id == org.id).order_by(
                Product.id
            )
        ).all()
    )
    clientes = list(
        db.scalars(
            select(Customer).where(Customer.organization_id == org.id).order_by(
                Customer.id
            )
        ).all()
    )
    if not productos or not clientes:
        return

    impresora_ender3 = impresoras.get("Ender-3 V3 SE (Klipper)")

    now = datetime.now(UTC)
    hoy = date.today()

    # Especificaciones de órdenes de demostración (folio, cliente, producto,
    # qty, estado, impresora, días de promesa, usuario, impresora en item).
    ordenes_spec = [
        # folio,    cliente_idx, prod_idx, qty, estado, impresora_nombre,  dias, user
        ("NL-4001", 0, 0, 2, "confirmed", None, 7, "dueno@novalab.mx"),
        ("NL-4002", 1, 1, 3, "queued", None, 5, "operador@novalab.mx"),
        ("NL-4003", 2, 2, 1, "printing", "Ender-3 V3 SE (Klipper)", 3, "operador@novalab.mx"),
        ("NL-4004", 3, 3, 1, "printing", "Ender-3 V3 SE (Klipper)", 2, "operador@novalab.mx"),
        ("NL-4005", 4, 4, 2, "printed", "Ender-3 V3 SE (Klipper)", 1, "dueno@novalab.mx"),
        ("NL-4006", 5, 5, 1, "packed", None, -1, "operador@novalab.mx"),
        ("NL-4007", 6, 6, 2, "shipped", None, -2, "dueno@novalab.mx"),
        ("NL-4008", 7, 7, 1, "delivered", "Ender-3 V3 SE (Klipper)", -5, "operador@novalab.mx"),
        ("NL-4009", 8, 8, 3, "delivered", "Ender-3 V3 SE (Klipper)", -7, "dueno@novalab.mx"),
        ("NL-4010", 9, 0, 1, "cancelled", None, 10, "operador@novalab.mx"),
        ("NL-4011", 10, 1, 2, "queued", None, 4, "dueno@novalab.mx"),
        ("NL-4012", 11, 2, 1, "confirmed", None, 6, "operador@novalab.mx"),
        ("NL-4013", 0, 9, 1, "printing", "Ender-3 V3 SE (Klipper)", 1, "dueno@novalab.mx"),
        ("NL-4014", 1, 3, 1, "packed", None, -3, "operador@novalab.mx"),
        ("NL-4015", 2, 4, 2, "delivered", None, -6, "dueno@novalab.mx"),
    ]

    for folio, c_idx, p_idx, qty, estado, imp_nombre, dias, user_email in ordenes_spec:
        if db.scalar(select(Order).where(Order.folio == folio)) is not None:
            continue
        producto = productos[p_idx % len(productos)]
        cliente = clientes[c_idx % len(clientes)]
        impresora = (
            impresoras[imp_nombre] if imp_nombre in impresoras else impresora_ender3
        )
        imp_id = impresora.id if impresora is not None else None
        usuario = usuarios.get(user_email)

        orden = Order(
            folio=folio,
            organization_id=org.id,
            customer_id=cliente.id,
            user_id=usuario.id if usuario else None,
            status=estado,
            manual_status=estado if estado in ("packed", "shipped", "delivered", "cancelled") else None,
            promised_date=(hoy + timedelta(days=dias)),
            total=round(producto.base_price * qty, 2),
            tracking_token=new_tracking_token(),
            notes="Orden de demostración del taller NOVALAB.",
            created_at=now - timedelta(days=abs(dias) % 10),
        )
        db.add(orden)
        db.flush()

        impresora_item = imp_id if estado in ("printing", "printed", "delivered") else None
        estado_item = (
            "printing" if estado == "printing" else (
                "printed" if estado in ("printed", "packed", "shipped", "delivered")
                else ("failed" if estado == "cancelled" else "pending")
            )
        )
        cantidad_impresa = qty if estado_item == "printed" else 0
        item = OrderItem(
            organization_id=org.id,
            order_id=orden.id,
            product_id=producto.id,
            quantity=qty,
            printed_quantity=cantidad_impresa,
            state=estado_item,
            printer_id=impresora_item,
            position=0,
            estimated_minutes=producto.estimated_minutes,
        )
        db.add(item)
        db.flush()

        db.add(
            OrderStatusHistory(
                organization_id=org.id,
                order_id=orden.id,
                status=estado,
                previous_status=None,
                user_name=usuario.name if usuario else "Sistema",
                occurred_at=orden.created_at,
            )
        )

        # Job de impresión para items en la impresora.
        if impresora_item is not None and estado_item in ("printing", "printed", "failed"):
            started = orden.created_at + timedelta(hours=2)
            finished = (
                started + timedelta(minutes=producto.estimated_minutes or 30)
                if estado_item in ("printed", "failed")
                else None
            )
            db.add(
                PrintJob(
                    organization_id=org.id,
                    item_id=item.id,
                    printer_id=impresora_item,
                    user_id=usuario.id if usuario else None,
                    state=estado_item,
                    started_at=started,
                    finished_at=finished,
                    grams_real=float(producto.estimated_weight_g or 20.0),
                    minutes_real=producto.estimated_minutes or 30,
                    failure_reason=(
                        "Filamento atascado en boquilla" if estado_item == "failed" else None
                    ),
                    current_file=f"{producto.name}.gcode",
                )
            )

    # --- Gastos operativos del taller (Finanzas) ---------------------------
    gastos = [
        (date(hoy.year, hoy.month, 5), "luz", 210.0, None),
        (date(hoy.year, hoy.month, 10), "empaque", 95.0, None),
        (date(hoy.year, hoy.month, 15), "mantenimiento", 350.0, None),
        (date(hoy.year, hoy.month, 20), "boquillas/refacciones Klipper", 180.0, None),
        (date(hoy.year, hoy.month, 25), "otro", 60.0, None),
    ]
    # Categoría válida del enum FinanceCategory: luz|empaque|envio|comisiones|mantenimiento|otro
    CATEGORIAS_VALIDAS = {"luz", "empaque", "envio", "comisiones", "mantenimiento", "otro"}
    for fecha, categoria, monto, order_id in gastos:
        cat = categoria if categoria in CATEGORIAS_VALIDAS else "otro"
        ya = db.scalar(
            select(Expense).where(
                Expense.organization_id == org.id,
                Expense.date == fecha,
                Expense.category == cat,
                Expense.amount == monto,
            )
        )
        if ya is None:
            db.add(
                Expense(
                    organization_id=org.id,
                    date=fecha,
                    category=cat,
                    amount=monto,
                    order_id=order_id,
                )
            )

    db.add(Setting(key="demo_datos_seeded", value="1"))
    db.commit()
    print("demo_datos: órdenes y gastos de demostración inyectados (org "
          f"{org.code}).")


def main(db_url: str | None = None) -> None:
    url = db_url or settings.db_url
    init_db(url)
    Base.metadata.create_all(get_engine())
    session = get_session_factory()()
    try:
        org = _ensure_organization_and_business(session)

        usuarios = {}
        for data in USERS:
            u = _get_or_create_user(session, data)
            usuarios[u.email] = u
        session.flush()

        # Asociar usuarios a la organización y membresías activas.
        for u in session.scalars(select(User)).all():
            if u.organization_id != org.id:
                u.organization_id = org.id
                u.membership_status = "active"
            memb = session.scalar(
                select(OrganizationMember).where(
                    OrganizationMember.user_id == u.id,
                    OrganizationMember.organization_id == org.id,
                )
            )
            if memb is None:
                session.add(
                    OrganizationMember(
                        user_id=u.id, organization_id=org.id, status="active"
                    )
                )

        _ensure_spools(session, org)
        _ensure_impresoras(session, org)
        _ensure_productos(session, org)
        _ensure_clientes(session, org)
        session.flush()

        impresoras = {
            p.name: p
            for p in session.scalars(select(Printer).where(Printer.organization_id == org.id)).all()
        }
        _ensure_ordenes_y_finanzas(session, org, usuarios, impresoras)

        session.commit()
    finally:
        session.close()

    print("=" * 60)
    print("POBLADO DEMO COMPLETADO (idempotente)")
    print("=" * 60)
    print(f"DB: {url}")
    print(f"Organización: {_ORG_NAME} (código {_ORG_CODE})")
    print(f"Branding: primario #0B132B / acento #00FF87 / moneda MXN")
    print()
    print("Credenciales demo (contraseña: novalab):")
    for data in USERS:
        print(f"  - {data['email']}  [{data['role']}]")
    print()
    print("Impresoras:")
    for p in IMPRESORAS:
        print(f"  - {p['name']} ({p['model']}) -> {p['octoprint_url'] or 'sin URL'}")
    print()
    print("Materiales (spools):")
    for material, color, costo in SPOOLS:
        print(f"  - {material} {color} -> ${costo:.2f} MXN/kg")
    print()
    print("Clientes para probar folio + últimos 4 dígitos del teléfono:")
    for nombre, telefono, _ in CLIENTES:
        print(f"  - {nombre} | {telefono}")
    print("=" * 60)


if __name__ == "__main__":
    import sys

    url = sys.argv[1] if len(sys.argv) > 1 else None
    main(url)
