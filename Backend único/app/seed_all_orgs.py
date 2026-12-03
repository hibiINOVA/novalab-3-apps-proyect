"""Seed idempotente de datos históricos de 6 meses (jul-dic 2026) para TODAS
las organizaciones que tengan menos de 20 pedidos.

Itera sobre cada fila de `organizations` y genera registros independientes
vinculados exclusivamente a su propio `organization_id` (sin mezclar datos
entre organizaciones).

Ejecuta: `python -m app.seed_all_orgs` (usa NOVALAB_DB_URL).
También se invoca al arrancar el backend desde `app/main.py` cuando alguna
organización tiene menos de 20 pedidos.
"""

from datetime import UTC, date, datetime, timedelta
import random

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import (
    Business,
    Customer,
    Expense,
    MonthlyGoal,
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

ORG_TARGET_PEDIDOS = 46  # dentro del rango 40-50
PEDIDOS_POR_MES = {7: 6, 8: 7, 9: 7, 10: 8, 11: 8, 12: 10}  # tendencia creciente
MESES = [7, 8, 9, 10, 11, 12]
ANO = 2026
PEDIDOS_MINIMOS_PARA_SKIP = 20

# Estados de pedido y su distribución (con bias a entregados para ingresos reales).
ESTADOS_PEDIDO = [
    ("delivered", 0.30),
    ("shipped", 0.10),
    ("packed", 0.05),
    ("printed", 0.05),
    ("printing", 0.12),
    ("queued", 0.10),
    ("confirmed", 0.08),
    ("cancelled", 0.20),
]

# Categorías de gasto válidas (FinanceCategory del contrato) con sus etiquetas
# legibles y montos base por mes (jul..dic). El backend solo acepta estos
# valores en Expense.category, por lo que usamos los valores del enum.
# Categoría -> (valor DB, etiqueta legible, [monto base jul, ago, sep, oct, nov, dic])
GASTOS = [
    ("luz", "Electricidad", [650, 720, 800, 850, 890, 930]),
    ("empaque", "Empaque y Envíos", [200, 220, 250, 270, 290, 310]),
    ("mantenimiento", "Mantenimiento y Refacciones", [390, 430, 470, 420, 500, 540]),
    ("otro", "Filamento y Resina", [800, 860, 940, 1080, 1000, 1150]),
    ("otro", "Software y Licencias", [260, 260, 310, 310, 360, 360]),
    ("otro", "Renta y Servicios", [1200, 1200, 1250, 1250, 1300, 1300]),
]


def _mes_inicio(mes: int) -> datetime:
    return datetime(ANO, mes, 1, 8, 0, 0, tzinfo=UTC)


def _n_existentes(db: Session, modelo, org_id: int) -> int:
    return db.scalar(
        select(func.count(modelo.id)).where(
            modelo.organization_id == org_id
        )
    ) or 0


def _crear_usuarios_faltantes(db: Session, org: Organization) -> int:
    """Garantiza un owner activo para la org. Devuelve el user_id del owner."""
    if org.owner_id:
        owner = db.get(User, org.owner_id)
        if owner is not None and owner.organization_id == org.id:
            owner.membership_status = "active"
            owner.role = "owner"
            db.add(OrganizationMember(
                user_id=owner.id, organization_id=org.id, status="active",
            ))
            return owner.id

    # No hay owner válido: crear uno.
    email = f"owner.{org.code.lower()}@novalab.mx"
    owner = db.scalar(select(User).where(User.email == email))
    if owner is None:
        owner = User(
            name=f"Dueño {org.name}",
            email=email,
            password_hash=hash_password("novalab"),
            role="owner",
        )
        db.add(owner)
        db.flush()
    owner.organization_id = org.id
    owner.membership_status = "active"
    owner.role = "owner"
    org.owner_id = owner.id
    db.flush()
    return owner.id


def _asegurar_negocio(db: Session, org: Organization) -> Business:
    biz = db.scalar(
        select(Business).where(Business.organization_id == org.id)
    )
    if biz is None:
        biz = Business(
            organization_id=org.id, business_name=org.name,
            currency="MXN", timezone="America/Mexico_City", language="es-MX",
            electricity_tariff_kwh=4.5, printer_kw=0.15, monthly_goal=50000.0,
        )
        db.add(biz)
        db.flush()
    for mes in MESES:
        db.add(MonthlyGoal(
            organization_id=org.id,
            month=f"{ANO}-{mes:02d}",
            goal_amount=45000.0,
        ))
    db.flush()
    return biz


def _crear_impresoras(db: Session, org: Organization, rng: random.Random):
    n = _n_existentes(db, Printer, org.id)
    if n >= 6:
        return []  # ya tiene flota suficiente

    variedad = [
        ("Bambu Lab X1C", "Bambu Lab X1 Carbon", 256, 256, "printing"),
        ("Prusa MK4", "Prusa MK4", 250, 210, "idle"),
        ("Voron 2.4", "Voron 2.4 R2", 350, 350, "maintenance"),
        ("Ender 3 V3 KE", "Creality Ender 3 V3 KE", 220, 220, "idle"),
        ("Elegoo Saturn 4", "Elegoo Saturn 4 Ultra", 160, 100, "idle"),
        ("Anycubic Kobra 3", "Anycubic Kobra 3", 250, 220, "printing"),
    ]
    a_crear = max(0, 6 - n)
    creadas = []
    for i in range(a_crear):
        name, model, bw, bd, state = variedad[i % len(variedad)]
        p = Printer(
            organization_id=org.id, name=f"{name} #{i + 1}", model=model,
            bed_width=bw, bed_depth=bd, state=state,
            camera_available=True,
            last_seen=_mes_inicio(7) + timedelta(days=i),
        )
        db.add(p)
        creadas.append(p)
    db.flush()
    return creadas


def _crear_spools(db: Session, org: Organization, rng: random.Random):
    materiales = [
        ("PLA+", "Blanco", 350.0), ("PETG", "Negro", 420.0),
        ("ASA", "Gris", 520.0), ("TPU", "Negro", 680.0),
        ("Resina", "Transparente", 750.0),
    ]
    spools = []
    for material, color, cpg in materiales:
        s = Spool(
            organization_id=org.id, material=material, color=color,
            grams_total=1000.0, grams_remaining=rng.uniform(300, 1000),
            cost_per_kg=cpg,
        )
        db.add(s)
        spools.append(s)
    db.flush()
    return spools


def _cargar_spool_en_impresoras(db: Session, org: Organization, spools):
    """Asigna un spool cargado a cada impresora para el cálculo de costo
    de material/luz (BE-16)."""
    impresoras_db = db.scalars(
        select(Printer).where(Printer.organization_id == org.id)
    ).all()
    if not spools or not impresoras_db:
        return
    for i, p in enumerate(impresoras_db):
        p.loaded_spool_id = spools[i % len(spools)].id
    db.flush()


def _crear_productos(db: Session, org: Organization, rng: random.Random):
    productos = [
        ("Soporte de monitor ergonómico", "PETG", "Negro", 140, 110, 380.0),
        ("Fundina para audífonos inalámbricos", "PLA+", "Blanco", 32, 45, 160.0),
        ("Engrane cónico de repuesto", "ASA", "Gris", 55, 80, 260.0),
        ("Maceta autorriegable con reserva", "PETG", "Negro", 210, 220, 520.0),
        ("Llavero con grabado 3D", "PLA+", "Blanco", 10, 20, 70.0),
        ("Junta personalizada (TPU)", "TPU", "Negro", 25, 50, 140.0),
        ("Cubierta de control CNC", "ASA", "Gris", 180, 180, 860.0),
        ("Pieza de motor aeroespacial", "ASA", "Negro", 420, 480, 3200.0),
    ]
    objs = []
    for name, material, color, peso, mins, precio in productos:
        pr = Product(
            organization_id=org.id, name=name, material=material, color=color,
            estimated_weight_g=float(peso), estimated_minutes=mins,
            extra_cost=rng.uniform(5, 40), base_price=precio, has_gcode=True,
        )
        db.add(pr)
        objs.append(pr)
    db.flush()
    return objs


def _crear_clientes(db: Session, org: Organization, rng: random.Random):
    """Crea 8-12 clientes por org. Uno de ellos (B2B) será claramente el
    Mejor Comprador con mayor facturación acumulada y recurrencia."""
    particulares = [
        "Carlos Méndez", "Lucía Fernández", "Javier Morales", "Andrea Rojas",
        "Ricardo Silva", "Elena Torres",
    ]
    b2b = [
        "Prótesis Médicas León",      # Mejor Comprador (mayor volumen)
        "AeroTech Bajío",             # Segundo B2B con volumen
        "Automatización Industrial QRO",
        "Diseño Automotriz Celaya",
    ]
    objs = []
    for nombre in particulares + b2b:
        c = Customer(
            organization_id=org.id, name=nombre,
            phone=f"55{rng.randint(1000,9999):04d}{rng.randint(1000,9999):04d}",
            email=f"cliente{rng.randint(1,9999)}@correo.com",
        )
        db.add(c)
        objs.append(c)
    db.flush()
    return objs


def _estado_a_item_state(estado: str) -> str:
    if estado in ("delivered", "shipped", "packed"):
        return "printed"
    if estado == "printing":
        return "printing"
    if estado == "queued":
        return "queued"
    return "pending"  # confirmed / cancelled


def _crear_pedidos(db: Session, org: Organization, owner_id: int,
                   clientes, productos, impresora_ids, rng: random.Random):
    if not impresora_ids:
        impresora_ids = [None]
    folio_seq = 0
    pedidos_creados = 0

    # Índices de clientes B2B (últimos 4 de la lista creada en _crear_clientes).
    idx_b2b = set(range(len(clientes) - 4, len(clientes)))
    idx_mejor = len(clientes) - 4  # Prótesis Médicas León = Mejor Comprador

    # IDs de clientes B2B para lookup rápido.
    b2b_ids = {clientes[i].id for i in idx_b2b}
    mejor_id = clientes[idx_mejor].id

    # Garantiza que se cree el Pedido Más Grande en diciembre (una sola vez).
    gran_pedido_creado = False

    # Pesos de estado por mes (progreso: más entregados hacia diciembre,
    # menos cancelados en todos los meses para mantener ingresos estables).
    # Orden: delivered, shipped, packed, printed, printing, queued, confirmed,
    # cancelled.
    PESOS_POR_MES = {
        7: [0.40, 0.12, 0.05, 0.05, 0.10, 0.10, 0.08, 0.10],
        8: [0.42, 0.12, 0.05, 0.05, 0.10, 0.10, 0.08, 0.08],
        9: [0.45, 0.10, 0.05, 0.05, 0.10, 0.10, 0.05, 0.10],
        10: [0.48, 0.10, 0.05, 0.05, 0.08, 0.08, 0.08, 0.08],
        11: [0.50, 0.10, 0.05, 0.05, 0.08, 0.08, 0.06, 0.08],
        12: [0.55, 0.10, 0.05, 0.05, 0.08, 0.07, 0.05, 0.05],
    }

    for mes in MESES:
        n_mes = PEDIDOS_POR_MES[mes]
        for i_mes in range(n_mes):
            folio_seq += 1
            folio = f"NL-SEED-{org.code}-{folio_seq}"

            # Varios pedidos activos en la primera semana de diciembre.
            if mes == 12:
                dia = rng.randint(1, 7)
            else:
                dia = rng.randint(1, 26)
            created_at = _mes_inicio(mes) + timedelta(
                days=dia, hours=rng.randint(8, 18)
            )
            cliente = rng.choice(clientes)

            # Bias de volumen: los clientes B2B reciben más y más caro.
            es_b2b = cliente.id in b2b_ids
            if es_b2b and rng.random() < 0.6:
                producto = productos[len(productos) - 1]  # pieza aeroespacial cara
                qty = rng.randint(3, 10)  # capado para mantener total <= ~35k
            else:
                producto = rng.choice(productos)
                qty = rng.randint(1, 6)

            total = round(producto.base_price * qty, 2)
            # Tope de $35,000 MXN para que el Pedido Más Grande siga siendo el
            # de mayor valor dentro del rango requerido.
            if total > 35000:
                qty = max(1, int(35000 / producto.base_price))
                total = round(producto.base_price * qty, 2)

            estado = rng.choices(
                [e for e, _ in ESTADOS_PEDIDO], weights=PESOS_POR_MES[mes]
            )[0]

            # Pedido Más Grande garantizado: diciembre, Mejor Comprador, alto valor.
            # Se fuerza en el primer pedido de diciembre del Mejor Comprador.
            if (mes == 12 and cliente.id == mejor_id
                    and not gran_pedido_creado):
                total = round(rng.uniform(15000, 35000), 2)
                qty = max(qty, 4)
                estado = "delivered"
                gran_pedido_creado = True

            # Si diciembre y aún no se creó el gran pedido, forzar que el
            # último pedido de diciembre sea del Mejor Comprador con alto valor.
            if (mes == 12 and i_mes == n_mes - 1 and not gran_pedido_creado):
                cliente = clientes[idx_mejor]
                total = round(rng.uniform(15000, 35000), 2)
                qty = max(qty, 4)
                estado = "delivered"
                gran_pedido_creado = True

            order = Order(
                folio=folio, organization_id=org.id, customer_id=cliente.id,
                user_id=owner_id, status=estado,
                manual_status=estado if estado in (
                    "delivered", "shipped", "packed", "cancelled"
                ) else None,
                promised_date=(created_at + timedelta(days=rng.randint(3, 12))).date(),
                total=total, tracking_token=new_tracking_token(),
                created_at=created_at,
            )
            db.add(order)
            db.flush()

            item_state = _estado_a_item_state(estado)
            printed_qty = qty if estado in ("delivered", "shipped", "packed", "printed") else 0
            item = OrderItem(
                organization_id=org.id, order_id=order.id,
                product_id=producto.id, quantity=qty,
                printed_quantity=printed_qty, state=item_state,
                printer_id=rng.choice(impresora_ids),
                position=0,
                estimated_minutes=producto.estimated_minutes,
            )
            db.add(item)
            db.flush()

            db.add(OrderStatusHistory(
                organization_id=org.id, order_id=order.id, status=estado,
                previous_status=None, user_name="Sistema Seed",
                occurred_at=created_at,
            ))

            # PrintJob para estados que implican impresión.
            if estado in ("delivered", "shipped", "packed", "printed"):
                grams = float(producto.estimated_weight_g or 0) * qty
                minutes = int((producto.estimated_minutes or 60) * qty)
                db.add(PrintJob(
                    organization_id=org.id, item_id=item.id,
                    printer_id=item.printer_id, user_id=owner_id,
                    state="printed",
                    started_at=created_at + timedelta(hours=2),
                    finished_at=created_at + timedelta(
                        hours=2, minutes=minutes
                    ),
                    grams_real=grams, minutes_real=minutes,
                ))
                # Merma ocasional en pedidos entregados.
                if rng.random() < 0.15:
                    db.add(PrintJob(
                        organization_id=org.id, item_id=item.id,
                        printer_id=item.printer_id, user_id=owner_id,
                        state="failed",
                        started_at=created_at + timedelta(hours=1),
                        finished_at=created_at + timedelta(hours=3),
                        grams_real=0.0, minutes_real=120,
                        failure_reason="Desprendimiento de cama",
                    ))
            elif estado == "printing":
                grams = float(producto.estimated_weight_g or 0) * qty
                minutes = int((producto.estimated_minutes or 60) * qty // 2)
                db.add(PrintJob(
                    organization_id=org.id, item_id=item.id,
                    printer_id=item.printer_id, user_id=owner_id,
                    state="printing",
                    started_at=created_at + timedelta(hours=2),
                    grams_real=grams * 0.5, minutes_real=minutes // 2,
                ))
            elif estado == "queued":
                db.add(PrintJob(
                    organization_id=org.id, item_id=item.id,
                    printer_id=item.printer_id or (
                        impresora_ids[0] if impresora_ids else None
                    ), user_id=owner_id,
                    state="queued",
                    started_at=None,
                    grams_real=None, minutes_real=None,
                ))
            elif estado == "cancelled":
                if rng.random() < 0.4:
                    db.add(PrintJob(
                        organization_id=org.id, item_id=item.id,
                        printer_id=item.printer_id or (
                            impresora_ids[0] if impresora_ids else None
                        ), user_id=owner_id,
                        state="failed",
                        started_at=created_at + timedelta(hours=1),
                        finished_at=created_at + timedelta(hours=2),
                        grams_real=0.0, minutes_real=90,
                        failure_reason="Cancelado por el cliente",
                    ))

            pedidos_creados += 1

    db.flush()
    return pedidos_creados


def _crear_gastos(db: Session, org: Organization, rng: random.Random):
    cont = 0
    for idx, mes in enumerate(MESES):
        for cat_db, _etiqueta, montos in GASTOS:
            monto_base = montos[idx]
            # 1-2 gastos por mes/categoría con variación.
            veces = 2 if cat_db in ("luz", "otro") else 1
            for i in range(veces):
                dia = (mes * 7 + i * 11) % 26 + 1
                monto = monto_base
                if veces == 2:
                    monto = round(monto * (0.7 if i == 0 else 0.4), 2)
                db.add(Expense(
                    organization_id=org.id,
                    date=date(ANO, mes, dia),
                    category=cat_db,
                    amount=monto,
                    order_id=None,
                ))
                cont += 1
    db.flush()
    return cont


def _seed_org(db: Session, org: Organization) -> int:
    """Semea una organización si tiene menos de 20 pedidos y aún no fue
    procesada por este seed (marca en settings). Devuelve pedidos creados."""
    pedidos_actuales = db.scalar(
        select(func.count(Order.id)).where(
            Order.organization_id == org.id
        )
    ) or 0
    if pedidos_actuales >= PEDIDOS_MINIMOS_PARA_SKIP:
        print(
            f"seed_all_orgs: {org.code} ya tiene {pedidos_actuales} pedidos, "
            f"se omite."
        )
        return 0

    marca = db.scalar(
        select(Setting).where(Setting.key == f"seed_all_orgs:{org.id}")
    )
    if marca is not None:
        print(f"seed_all_orgs: {org.code} ya fue semeado, se omite.")
        return 0

    rng = random.Random(sum(ord(c) for c in org.code))
    owner_id = _crear_usuarios_faltantes(db, org)
    ya = db.scalar(
        select(OrganizationMember).where(
            OrganizationMember.user_id == owner_id,
            OrganizationMember.organization_id == org.id,
        )
    )
    if ya is None:
        db.add(OrganizationMember(
            user_id=owner_id, organization_id=org.id, status="active",
        ))
    _asegurar_negocio(db, org)
    impresoras = _crear_impresoras(db, org, rng)
    spools = _crear_spools(db, org, rng)
    _cargar_spool_en_impresoras(db, org, spools)
    productos = _crear_productos(db, org, rng)
    clientes = _crear_clientes(db, org, rng)
    impresoras_db = db.scalars(
        select(Printer).where(Printer.organization_id == org.id)
    ).all()
    impresora_ids = [p.id for p in impresoras_db]
    n_pedidos = _crear_pedidos(
        db, org, owner_id, clientes, productos, impresora_ids, rng
    )
    _crear_gastos(db, org, rng)

    db.add(Setting(key=f"seed_all_orgs:{org.id}", value="1"))
    db.flush()
    print(
        f"seed_all_orgs: {org.code} semeado ({n_pedidos} pedidos, "
        f"{len(impresoras)} impresoras nuevas, {len(clientes)} clientes)."
    )
    return n_pedidos


def seed_all_orgs(db: Session) -> None:
    orgs = db.scalars(select(Organization)).all()
    total = 0
    for org in orgs:
        total += _seed_org(db, org)
    db.commit()
    print(f"seed_all_orgs: completado. {total} pedidos nuevos en total.")


if __name__ == "__main__":
    from app.db import get_engine, get_session_factory
    from app.db import Base
    engine = get_engine()
    if engine is None:
        raise SystemExit("NOVALAB_DB_URL no configurada")
    Base.metadata.create_all(engine)
    session = get_session_factory()()
    try:
        seed_all_orgs(session)
    finally:
        session.close()
