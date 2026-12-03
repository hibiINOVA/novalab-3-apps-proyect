"""Seed de datos demo para la organización **ORG-NOVA-202** ("NOVALAB Studio Bajío").

Este seed es **independiente y aditivo**: crea una organización aislada por
`organization_id` sin tocar las organizaciones ni usuarios existentes. Es
**idempotente**: si la organización ya existe, borra sus datos (orders,
order_items, print_jobs, expenses, settings, members, users, business) y los
vuelve a poblar, dejando la org en un estado conocido.

Datos diseñados para probar de punta a punta las 3 aplicaciones del
ecosistema NOVALAB (Producción, Seguimiento, Finanzas):

* Organización, dueño, 2 operadores (1 activo, 1 solicitud pending) y negocio.
* 4 spools (BE-16), 4 impresoras con estados variados, 7 productos.
* 14 clientes (incluye cuentas corporativas con volumen para "Mejor Comprador").
* 40 pedidos distribuidos entre julio y diciembre de 2026 con estados
  delivered / printing / queued / cancelled / printed / shipped.
* PrintJobs con horas, gramos, piezas y fallos (Mejor Máquina, Tasa de Éxito,
  Merma, Finanzas).
* Gastos operativos mensuales en 5 categorías durante los últimos 6 meses para
  que Finanzas muestre curvas ricas y coherentes.

Ejecuta: `python -m app.seed_nova202` (usa NOVALAB_DB_URL).
"""

from datetime import UTC, date, datetime, timedelta

from sqlalchemy import delete, select, text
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
    Setting,
    Spool,
    User,
)
from app.security import hash_password, new_tracking_token

ORG_CODE = "ORG-NOVA-202"
ORG_NAME = "NOVALAB Studio Bajío"
DEMO_PASSWORD = "novalab2026"


def _now() -> datetime:
    return datetime.now(UTC)


def _mes_inicio(mes: int, ano: int = 2026) -> datetime:
    return datetime(ano, mes, 1, 8, 0, 0, tzinfo=UTC)


def _crear_usuarios(db: Session, org: Organization):
    """Crea (o reusa si ya existen) los 3 usuarios demo de la org."""
    owner = db.scalar(
        select(User).where(User.email == "admin.bajio@novalab.mx")
    )
    if owner is None:
        owner = User(
            name="Administrador Bajío",
            email="admin.bajio@novalab.mx",
            password_hash=hash_password(DEMO_PASSWORD),
            role="owner",
        )
        db.add(owner)
        db.flush()
    owner.organization_id = org.id
    owner.membership_status = "active"
    owner.role = "owner"

    op1 = db.scalar(select(User).where(User.email == "op.bajio@novalab.mx"))
    if op1 is None:
        op1 = User(
            name="Operador Bajío Uno",
            email="op.bajio@novalab.mx",
            password_hash=hash_password(DEMO_PASSWORD),
            role="operator",
        )
        db.add(op1)
        db.flush()
    op1.organization_id = org.id
    op1.membership_status = "active"
    op1.role = "operator"

    op2 = db.scalar(select(User).where(User.email == "op2.bajio@novalab.mx"))
    if op2 is None:
        op2 = User(
            name="Operador Bajío Dos",
            email="op2.bajio@novalab.mx",
            password_hash=hash_password(DEMO_PASSWORD),
            role="operator",
        )
        db.add(op2)
        db.flush()
    op2.organization_id = org.id
    op2.membership_status = "pending"
    op2.role = "operator"

    db.add_all([
        OrganizationMember(user_id=owner.id, organization_id=org.id,
                           status="active"),
        OrganizationMember(user_id=op1.id, organization_id=org.id,
                           status="active"),
        OrganizationMember(user_id=op2.id, organization_id=org.id,
                           status="pending"),
    ])
    db.flush()
    return owner, op1, op2


def _seed(db: Session) -> None:
    # ---------------------------------------------------------------- org
    existing = db.scalar(
        select(Organization).where(Organization.code == ORG_CODE)
    )
    if existing is not None:
        org = existing
        # Idempotente: limpia TODOS los datos previos de esta org para dejarla
        # en un estado conocido antes de volver a poblar (sin tocar otras orgs).
        # Se desactivan las FK temporalmente para poder borrar en cualquier
        # orden sin violar restricciones integrales.
        db.execute(text("PRAGMA foreign_keys=OFF"))
        for tabla in [
            OrderStatusHistory,
            PrintJob,
            OrderItem,
            Expense,
            Order,
            OrganizationMember,
            Spool,
            Printer,
            Product,
            Customer,
            Business,
            MonthlyGoal,
            User,
        ]:
            db.execute(delete(tabla).where(tabla.organization_id == org.id))
        db.execute(
            delete(Setting).where(Setting.key == f"queue_version:{org.id}")
        )
        db.execute(text("PRAGMA foreign_keys=ON"))
        db.flush()
        print(f"Seed ORG-NOVA-202: org existente (id={org.id}), limpiada.")
    else:
        # El dueño se crea primero porque organizations.owner_id es NOT NULL.
        owner = User(
            name="Administrador Bajío",
            email="admin.bajio@novalab.mx",
            password_hash=hash_password(DEMO_PASSWORD),
            role="owner",
        )
        op1 = User(
            name="Operador Bajío Uno",
            email="op.bajio@novalab.mx",
            password_hash=hash_password(DEMO_PASSWORD),
            role="operator",
        )
        op2 = User(
            name="Operador Bajío Dos",
            email="op2.bajio@novalab.mx",
            password_hash=hash_password(DEMO_PASSWORD),
            role="operator",
        )
        db.add_all([owner, op1, op2])
        db.flush()

        org = Organization(
            code=ORG_CODE,
            name=ORG_NAME,
            owner_id=owner.id,
            description=(
                "Taller de fabricación aditiva y prototipado funcional en el "
                "Bajío. Impresión 3D en PLA+, PETG, ASA y TPU para piezas "
                "finales, herramientas y repuestos industriales."
            ),
            vision=(
                "Ser el referente de fabricación aditiva en la región, "
                "entregando piezas funcionales de calidad industrial con "
                "tiempos de entrega competitivos."
            ),
            mission=(
                "Proveer servicios de impresión 3D, escaneo y diseño de piezas "
                "a empresas locales, emprendedores y makers, con enfoque en "
                "sostenibilidad y precisión."
            ),
        )
        db.add(org)
        db.flush()
        owner.organization_id = org.id
        owner.membership_status = "active"
        op1.organization_id = org.id
        op1.membership_status = "active"
        op2.organization_id = org.id
        op2.membership_status = "pending"
        db.add_all([
            OrganizationMember(user_id=owner.id, organization_id=org.id,
                               status="active"),
            OrganizationMember(user_id=op1.id, organization_id=org.id,
                               status="active"),
            OrganizationMember(user_id=op2.id, organization_id=org.id,
                               status="pending"),
        ])
        db.flush()
        print(f"Seed ORG-NOVA-202: org creada (id={org.id}).")

    owner, op1, op2 = _crear_usuarios(db, org)

    # ------------------------------------------------- negocio / branding
    business = Business(
        organization_id=org.id, business_name=ORG_NAME,
        currency="MXN", timezone="America/Mexico_City", language="es-MX",
        electricity_tariff_kwh=4.5, printer_kw=0.15, monthly_goal=45000.0,
    )
    db.add(business)
    db.add(MonthlyGoal(organization_id=org.id, month="2026-12",
                       goal_amount=45000.0))
    db.add(MonthlyGoal(organization_id=org.id, month="2026-11",
                       goal_amount=40000.0))
    db.add(MonthlyGoal(organization_id=org.id, month="2026-10",
                       goal_amount=38000.0))
    db.flush()

    # ------------------------------------------------------------------ spools (BE-16)
    spools = [
        Spool(organization_id=org.id, material="PLA+", color="Blanco",
              grams_total=1000, grams_remaining=780, cost_per_kg=350.0),
        Spool(organization_id=org.id, material="PETG", color="Negro",
              grams_total=1000, grams_remaining=540, cost_per_kg=400.0),
        Spool(organization_id=org.id, material="ASA", color="Gris",
              grams_total=1000, grams_remaining=900, cost_per_kg=520.0),
        Spool(organization_id=org.id, material="TPU", color="Negro",
              grams_total=1000, grams_remaining=1000, cost_per_kg=680.0),
    ]
    db.add_all(spools)
    db.flush()
    s_pla, s_petg, s_asa, s_tpu = spools

    # ---------------------------------------------------- impresoras
    printers = [
        Printer(organization_id=org.id, name="Creality K1 Max",
                model="Creality K1 Max", octoprint_url="http://192.168.1.100",
                snapshot_url=None, bed_width=300, bed_depth=300,
                state="printing", camera_available=True,
                loaded_spool_id=s_pla.id,
                nozzle_temp=235.0, nozzle_target=235.0,
                bed_temp=60.0, bed_target=60.0, last_seen=_now()),
        Printer(organization_id=org.id, name="Bambu Lab P1S",
                model="Bambu Lab P1S", octoprint_url="http://192.168.1.101",
                snapshot_url=None, bed_width=256, bed_depth=256,
                state="idle", camera_available=True,
                loaded_spool_id=s_petg.id,
                nozzle_temp=0.0, nozzle_target=0.0,
                bed_temp=0.0, bed_target=0.0, last_seen=_now()),
        Printer(organization_id=org.id, name="Prusa XL 5-Tool",
                model="Prusa XL 5-Tool", octoprint_url=None,
                snapshot_url=None, bed_width=360, bed_depth=360,
                state="error", camera_available=False,
                loaded_spool_id=None,
                nozzle_temp=0.0, nozzle_target=0.0,
                bed_temp=0.0, bed_target=0.0, last_seen=None),
        Printer(organization_id=org.id, name="Ender-3 V3 SE #2",
                model="Creality Ender-3 V3 SE",
                octoprint_url="http://192.168.1.102",
                snapshot_url=None, bed_width=220, bed_depth=220,
                state="offline", camera_available=True,
                loaded_spool_id=s_asa.id,
                nozzle_temp=0.0, nozzle_target=0.0,
                bed_temp=0.0, bed_target=0.0, last_seen=None),
    ]
    db.add_all(printers)
    db.flush()
    p_k1, p_p1s, p_xl, p_ender = printers

    # ------------------------------------------------------------------ products
    products = [
        Product(organization_id=org.id, name="Soporte de monitor ergonómico",
                material="PETG", color="Negro",
                estimated_weight_g=140, estimated_minutes=110,
                base_price=380.0, has_gcode=True),
        Product(organization_id=org.id,
                name="Fundina para audífonos inalámbricos",
                material="PLA+", color="Blanco",
                estimated_weight_g=32, estimated_minutes=45,
                base_price=160.0, has_gcode=True),
        Product(organization_id=org.id,
                name="Engrane cónico de repuesto",
                material="ASA", color="Gris",
                estimated_weight_g=55, estimated_minutes=80,
                base_price=260.0, has_gcode=True),
        Product(organization_id=org.id,
                name="Maceta autorriegable con reserva",
                material="PETG", color="Negro",
                estimated_weight_g=210, estimated_minutes=220,
                base_price=520.0, has_gcode=True),
        Product(organization_id=org.id,
                name="Llavero con grabado 3D",
                material="PLA+", color="Blanco",
                estimated_weight_g=10, estimated_minutes=20,
                base_price=70.0, has_gcode=True),
        Product(organization_id=org.id,
                name="Junta personalizada (TPU)",
                material="TPU", color="Negro",
                estimated_weight_g=25, estimated_minutes=50,
                base_price=140.0, has_gcode=True),
        Product(organization_id=org.id,
                name="Cubierta de control CNC",
                material="ASA", color="Gris",
                estimated_weight_g=180, estimated_minutes=180,
                base_price=860.0, has_gcode=True),
    ]
    db.add_all(products)
    db.flush()
    (pr_soporte, pr_fundina, pr_engrane, pr_maceta, pr_llavero,
     pr_junta, pr_cubierta) = products

    # ----------------------------------------------------------------- customers
    customers = [
        Customer(organization_id=org.id, name="Carlos Méndez",
                 phone="5510230045", email="cmendez@correo.com"),
        Customer(organization_id=org.id, name="Lucía Fernández",
                 phone="5510980123", email="lfernandez@correo.com"),
        Customer(organization_id=org.id, name="Javier Morales",
                 phone="5511450278", email="jmorales@correo.com"),
        Customer(organization_id=org.id, name="Andrea Rojas",
                 phone="5512010341", email="arojas@correo.com"),
        Customer(organization_id=org.id, name="Ricardo Silva",
                 phone="5512670403", email="rsilva@correo.com"),
        Customer(organization_id=org.id, name="Elena Torres",
                 phone="5513330512", email="etorres@correo.com"),
        Customer(organization_id=org.id, name="Diego Castro",
                 phone="5513990624", email="castro@correo.com"),
        Customer(organization_id=org.id, name="Patricia Jiménez",
                 phone="5514550735", email="pjimenez@correo.com"),
        Customer(organization_id=org.id, name="Miguel Herrera",
                 phone="5515210846", email="mherrera@correo.com"),
        Customer(organization_id=org.id, name="Susana Ramos",
                 phone="5515870957", email="sramos@correo.com"),
        # Cuentas corporativas (volumen para Mejor Comprador / Pedido Más Grande)
        Customer(organization_id=org.id, name="Prótesis Médicas León",
                 phone="5520010001", email="contacto@protesisleon.mx"),
        Customer(organization_id=org.id, name="AeroTech Bajío",
                 phone="5520010002", email="ventas@aerotechbajio.mx"),
        Customer(organization_id=org.id, name="Automatización Industrial QRO",
                 phone="5520010003", email="soporte@aiqro.mx"),
        Customer(organization_id=org.id, name="Diseño Automotriz Celaya",
                 phone="5520010004", email="diseno@autocelaya.mx"),
    ]
    db.add_all(customers)
    db.flush()
    (c_carlos, c_lucia, c_javier, c_andrea, c_ricardo, c_elena,
     c_diego, c_patricia, c_miguel, c_susana,
     c_protesis, c_aerotech, c_automatizacion, c_diseno) = customers

    demo_users = [owner, op1]

    # ------------------------------------------------------- pedidos (40, 6 meses)
    # (mes, cliente_idx, producto_idx, qty, estado, printer_key, es_failed)
    # printer_key: 'k1', 'p1s', 'xl', 'ender', None
    printer_map = {
        'k1': p_k1.id, 'p1s': p_p1s.id, 'xl': p_xl.id, 'ender': p_ender.id,
        None: None,
    }
    estados = ["delivered", "delivered", "delivered", "delivered", "delivered",
               "delivered", "printing", "queued", "cancelled", "printed",
               "shipped"]

    pedidos_spec = []
    # Julio 2026 (7 pedidos)
    pedidos_spec += [
        (7, 10, 6, 2, "delivered", 'k1', False),   # Prótesis - cubierta CNC (grande)
        (7, 0, 1, 5, "delivered", 'p1s', False),
        (7, 1, 0, 1, "delivered", 'k1', False),
        (7, 2, 2, 3, "queued", 'xl', False),
        (7, 3, 4, 10, "cancelled", None, True),
        (7, 4, 5, 2, "delivered", 'p1s', False),
        (7, 5, 3, 1, "delivered", 'k1', False),
    ]
    # Agosto 2026 (7 pedidos)
    pedidos_spec += [
        (8, 10, 6, 1, "delivered", 'k1', False),   # Prótesis
        (8, 10, 1, 8, "delivered", 'p1s', False),  # Prótesis (volumen)
        (8, 11, 3, 2, "delivered", 'k1', False),   # AeroTech
        (8, 6, 0, 2, "queued", 'p1s', False),
        (8, 7, 2, 1, "printing", 'k1', False),
        (8, 8, 4, 5, "delivered", 'p1s', False),
        (8, 9, 5, 3, "cancelled", None, True),
    ]
    # Septiembre 2026 (6 pedidos)
    pedidos_spec += [
        (9, 10, 6, 3, "delivered", 'k1', False),   # Prótesis (volumen)
        (9, 0, 3, 1, "delivered", 'p1s', False),
        (9, 11, 0, 4, "delivered", 'k1', False),   # AeroTech
        (9, 12, 2, 2, "queued", 'xl', False),      # Automatización QRO
        (9, 13, 1, 6, "delivered", 'p1s', False),  # Diseño Automotriz
        (9, 1, 4, 12, "cancelled", None, True),
    ]
    # Octubre 2026 (7 pedidos)
    pedidos_spec += [
        (10, 10, 6, 2, "delivered", 'k1', False),  # Prótesis
        (10, 10, 0, 5, "delivered", 'p1s', False), # Prótesis
        (10, 12, 3, 1, "delivered", 'k1', False),  # Automatización QRO
        (10, 2, 2, 2, "printing", 'k1', False),
        (10, 3, 5, 4, "queued", 'p1s', False),
        (10, 4, 1, 3, "shipped", 'k1', False),
        (10, 5, 3, 1, "delivered", 'p1s', False),
    ]
    # Noviembre 2026 (6 pedidos)
    pedidos_spec += [
        (11, 10, 6, 2, "delivered", 'k1', False),  # Prótesis
        (11, 11, 3, 2, "delivered", 'k1', False),  # AeroTech
        (11, 12, 0, 6, "delivered", 'p1s', False), # Automatización QRO
        (11, 13, 2, 1, "printing", 'xl', False),   # Diseño Automotriz
        (11, 6, 4, 8, "queued", 'p1s', False),
        (11, 7, 5, 2, "cancelled", None, True),
    ]
    # Diciembre 2026 (7 pedidos) -> 40 total
    pedidos_spec += [
        (12, 10, 6, 4, "delivered", 'k1', False),  # Prótesis (el más grande)
        (12, 10, 1, 10, "delivered", 'p1s', False),# Prótesis (volumen)
        (12, 11, 0, 3, "delivered", 'k1', False),  # AeroTech
        (12, 0, 3, 2, "delivered", 'p1s', False),
        (12, 1, 2, 2, "printing", 'k1', False),
        (12, 2, 4, 15, "queued", 'p1s', False),
        (12, 3, 6, 1, "delivered", 'k1', False),
    ]

    assert len(pedidos_spec) == 40, f"esperaba 40 pedidos, tengo {len(pedidos_spec)}"

    order_objs = []
    folio_counter = 5001
    for (mes, c_idx, p_idx, qty, estado, printer_key, es_failed) in pedidos_spec:
        folio = f"NL-{folio_counter}"
        folio_counter += 1
        dia = (folio_counter % 25) + 1
        created_at = _mes_inicio(mes) + timedelta(days=dia, hours=9)
        product = products[p_idx]
        printer_id = printer_map[printer_key]
        total = round(product.base_price * qty, 2)
        order = Order(
            folio=folio,
            organization_id=org.id,
            customer_id=customers[c_idx].id,
            user_id=demo_users[len(order_objs) % 2].id,
            promised_date=(created_at + timedelta(days=5)).date(),
            total=total,
            tracking_token=new_tracking_token(),
            status=estado,
            created_at=created_at,
        )
        db.add(order)
        db.flush()
        item = OrderItem(
            organization_id=org.id,
            order_id=order.id,
            product_id=product.id,
            quantity=qty,
            printed_quantity=qty if estado in ("delivered", "printed",
                                               "shipped") else 0,
            state="printed" if estado in ("delivered", "printed", "shipped")
            else ("printing" if estado == "printing" else "pending"),
            printer_id=printer_id,
            position=0,
            estimated_minutes=product.estimated_minutes,
        )
        db.add(item)
        db.flush()
        # Historial de estado
        db.add(OrderStatusHistory(
            organization_id=org.id, order_id=order.id,
            status=estado, previous_status=None, user_name=owner.name,
            occurred_at=created_at,
        ))
        # PrintJob para estados que implican impresión
        if estado in ("delivered", "printed", "shipped"):
            grams = product.estimated_weight_g * qty
            minutes = product.estimated_minutes * qty
            db.add(PrintJob(
                organization_id=org.id, item_id=item.id,
                printer_id=printer_id,
                user_id=demo_users[len(order_objs) % 2].id,
                state="printed",
                started_at=created_at + timedelta(hours=2),
                finished_at=created_at + timedelta(hours=2, minutes=minutes),
                grams_real=float(grams),
                minutes_real=int(minutes),
            ))
        elif estado == "printing":
            grams = product.estimated_weight_g * qty
            minutes = product.estimated_minutes * qty // 2
            db.add(PrintJob(
                organization_id=org.id, item_id=item.id,
                printer_id=printer_id,
                user_id=demo_users[len(order_objs) % 2].id,
                state="printing",
                started_at=created_at + timedelta(hours=2),
                grams_real=float(grams),
                minutes_real=int(minutes),
            ))
        elif es_failed:
            db.add(PrintJob(
                organization_id=org.id, item_id=item.id,
                printer_id=printer_id or p_k1.id,
                user_id=owner.id,
                state="failed",
                started_at=created_at + timedelta(hours=2),
                finished_at=created_at + timedelta(hours=5),
                grams_real=0.0,
                minutes_real=180,
                failure_reason="Desprendimiento de cama",
            ))
        order_objs.append((order, item, product, qty, estado, printer_id))
    db.flush()

    # ---------------------------------------------------- gastos operativos (6 meses, 5 categorías)
    categorias = ["filamento", "electricidad", "empaque",
                  "mantenimiento", "software"]
    montos_por_categoria = {
        "filamento": [780.0, 850.0, 920.0, 1050.0, 980.0, 1120.0],
        "electricidad": [640.0, 700.0, 780.0, 820.0, 860.0, 900.0],
        "empaque": [190.0, 210.0, 240.0, 260.0, 280.0, 300.0],
        "mantenimiento": [380.0, 420.0, 450.0, 400.0, 480.0, 520.0],
        "software": [250.0, 250.0, 300.0, 300.0, 350.0, 350.0],
    }
    expense_count = 0
    for mes in range(7, 13):  # julio..diciembre
        for cat in categorias:
            # 1-2 gastos por mes/categoria
            veces = 2 if cat in ("filamento", "electricidad") else 1
            for i in range(veces):
                dia = (mes * 7 + i * 10) % 26 + 1
                monto = montos_por_categoria[cat][mes - 7]
                if veces == 2:
                    monto = round(monto * (0.7 if i == 0 else 0.4), 2)
                db.add(Expense(
                    organization_id=org.id,
                    date=date(2026, mes, dia),
                    category=cat,
                    amount=monto,
                    order_id=None,
                ))
                expense_count += 1
    db.flush()

    # versión de cola por org
    db.add(Setting(key=f"queue_version:{org.id}", value="1"))
    db.commit()
    print(
        f"Seed ORG-NOVA-202 OK: org id={org.id}, dueño {owner.email}, "
        f"{len(spools)} spools, {len(printers)} impresoras, "
        f"{len(products)} productos, {len(customers)} clientes, "
        f"{len(pedidos_spec)} pedidos, {expense_count} gastos."
    )


def seed_nova202(db: Session) -> None:
    _seed(db)


if __name__ == "__main__":
    from app.db import get_session_factory, get_engine
    engine = get_engine()
    if engine is None:
        raise SystemExit("NOVALAB_DB_URL no configurada")
    session = get_session_factory()()
    try:
        _seed(session)
    finally:
        session.close()
