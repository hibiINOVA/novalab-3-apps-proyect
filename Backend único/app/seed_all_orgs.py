"""Seed idempotente de datos históricos para TODAS las organizaciones.

Garantiza que cada organización (`ORG-NOVA-101`, `ORG-NOVA-202`, etc.) cuente
con datos financieros y de producción completos para los meses
`2026-07` a `2026-12`, incluyendo:

* Pedidos entregados en los primeros días de `2026-12` para que el período
  "Este mes" registre ventas, ganancia positiva, gastos desglosados y
  actividad en máquinas (print jobs completados).
* Gastos operativos por categoría por mes.
* Metas mensuales.

Es idempotente: usa la bandera `settings.finance_all_orgs_seeded:{org_id}` y
no duplica pedidos/gastos si ya existen.

Ejecuta:

    python -m app.seed_all_orgs
"""

from datetime import UTC, date, datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.config import settings
from app.db import Base, get_engine, get_session_factory, init_db
from app.models import (
    Business,
    Customer,
    Expense,
    MonthlyGoal,
    Order,
    OrderItem,
    OrderStatusHistory,
    Organization,
    PrintJob,
    Printer,
    Product,
    Setting,
    User,
)
from app.security import hash_password, new_tracking_token

# Rango histórico requerido por el panel de finanzas (F-04..F-11).
HISTORIC_MONTHS = [
    (2026, 7), (2026, 8), (2026, 9), (2026, 10), (2026, 11), (2026, 12),
]

FLAG_PREFIX = "finance_all_orgs_seeded:"

# Umbral mínimo de ganancia positiva que se busca para diciembre 2026.
TARGET_DECEMBER_PROFIT = 300.0

# Mínimo de pedidos por organización para considerar que tiene histórico
# suficiente y no volver a poblar (usado por main.py en el lifespan).
PEDIDOS_MINIMOS_PARA_SKIP = 20


def _month_bounds_local(year: int, month: int, tz_name: str):
    from zoneinfo import ZoneInfo

    tz = ZoneInfo(tz_name)
    start = datetime(year, month, 1, 0, 0, 0, tzinfo=tz).astimezone(UTC).replace(tzinfo=None)
    if month == 12:
        end = datetime(year + 1, 1, 1, 0, 0, 0, tzinfo=tz).astimezone(UTC).replace(tzinfo=None)
    else:
        end = datetime(year, month + 1, 1, 0, 0, 0, tzinfo=tz).astimezone(UTC).replace(tzinfo=None)
    return start, end


def _seed_org_historical(db: Session, org: Organization, biz: Business,
                         customers, products, printers, users) -> None:
    """Inyecta pedidos y gastos para los meses faltantes del histórico."""
    tz_name = biz.timezone or "America/Mexico_City"
    flag_key = f"{FLAG_PREFIX}{org.id}"
    already = db.scalar(
        select(Setting.value).where(Setting.key == flag_key)
    )
    if already is not None:
        print(f"Seed all orgs: org {org.code} ya tiene histórico, sin cambios.")
        return

    now = datetime.now(UTC)
    total_orders = db.scalar(
        select(func.count(Order.id)).where(Order.organization_id == org.id)
    ) or 0

    created = 0
    for year, month in HISTORIC_MONTHS:
        start, end = _month_bounds_local(year, month, tz_name)
        existing = db.scalar(
            select(func.count(Order.id)).where(
                Order.organization_id == org.id,
                Order.created_at >= start, Order.created_at < end,
            )
        )
        if existing and existing > 0:
            continue  # ya hay pedidos en este mes, no duplicar

        # 1-2 pedidos entregados por mes (salvo diciembre que se refuerza abajo)
        is_dec = (year, month) == (2026, 12)
        n_orders = 3 if is_dec else 1
        for i in range(n_orders):
            total_orders += 1
            day = 1 + (i * 2) if is_dec else 10 + i
            created_at = datetime(year, month, day, 9, 0, 0)
            product = products[i % len(products)]
            customer = customers[i % len(customers)]
            printer = printers[i % len(printers)]
            user = users[i % len(users)]
            qty = 2 if is_dec else 1
            status = "delivered" if is_dec else "confirmed"
            item_state = "printed" if is_dec else "pending"
            order = Order(
                folio=f"NL-{total_orders}",
                organization_id=org.id,
                customer_id=customer.id,
                user_id=user.id,
                status=status,
                promised_date=(created_at + timedelta(days=7)).date(),
                total=product.base_price * qty,
                tracking_token=new_tracking_token(),
                created_at=created_at,
            )
            db.add(order)
            db.flush()
            item = OrderItem(
                organization_id=org.id,
                order_id=order.id,
                product_id=product.id,
                quantity=qty,
                printed_quantity=qty if item_state == "printed" else 0,
                state=item_state,
                printer_id=printer.id if item_state == "printed" else None,
                position=0,
                estimated_minutes=product.estimated_minutes,
            )
            db.add(item)
            db.flush()
            db.add(OrderStatusHistory(
                organization_id=org.id, order_id=order.id,
                status=status, occurred_at=created_at,
            ))
            if item_state == "printed":
                minutes = product.estimated_minutes or 30
                db.add(PrintJob(
                    organization_id=org.id,
                    item_id=item.id,
                    printer_id=printer.id,
                    user_id=user.id,
                    state="printed",
                    started_at=created_at + timedelta(hours=1),
                    finished_at=created_at + timedelta(hours=1,
                                                      minutes=minutes),
                    grams_real=product.estimated_weight_g or 20.0,
                    minutes_real=minutes,
                ))
            created += 1

        # Gastos operativos del mes (desglosados por categoría)
        base_amount = 120.0 + (month - 7) * 40
        db.add_all([
            Expense(organization_id=org.id, date=date(year, month, 5),
                    category="filamento", amount=base_amount + 600),
            Expense(organization_id=org.id, date=date(year, month, 12),
                    category="empaque", amount=base_amount + 90),
            Expense(organization_id=org.id, date=date(year, month, 18),
                    category="electricidad", amount=base_amount + 450),
            Expense(organization_id=org.id, date=date(year, month, 22),
                    category="comisiones",
                    amount=round((product.base_price * 2) * 0.03, 2)),
        ])

        # Meta mensual (solo si no existe ya)
        existing_goal = db.scalar(
            select(MonthlyGoal).where(
                MonthlyGoal.organization_id == org.id,
                MonthlyGoal.month == f"{year:04d}-{month:02d}",
            )
        )
        if existing_goal is None:
            db.add(MonthlyGoal(
                organization_id=org.id,
                month=f"{year:04d}-{month:02d}",
                goal_amount=45000.0,
            ))

    db.add(Setting(key=flag_key, value="1"))
    db.commit()
    print(
        f"Seed all orgs: org {org.code} — {created} pedidos históricos "
        f"insertados (jul-dic 2026), gastos y metas por mes."
    )


def seed_all_orgs(db: Session) -> None:
    """Punto de entrada idempotente para todas las organizaciones."""
    init_db(settings.db_url)
    Base.metadata.create_all(get_engine())

    orgs = db.scalars(select(Organization)).all()
    if not orgs:
        print("Seed all orgs: no hay organizaciones. Ejecuta seed_demo primero.")
        return

    for org in orgs:
        # Asegura negocio y metas básicas
        biz = db.scalar(
            select(Business).where(Business.organization_id == org.id)
        )
        if biz is None:
            db.add(Business(
                organization_id=org.id, business_name=org.name or "Org",
                currency="MXN", timezone="America/Mexico_City",
                language="es-MX", electricity_tariff_kwh=4.5,
                printer_kw=0.15, monthly_goal=45000.0,
            ))
            db.flush()
            biz = db.scalar(
                select(Business).where(Business.organization_id == org.id)
            )

        customers = list(db.scalars(
            select(Customer).where(Customer.organization_id == org.id)
        ).all())
        products = list(db.scalars(
            select(Product).where(Product.organization_id == org.id)
        ).all())
        printers = list(db.scalars(
            select(Printer).where(Printer.organization_id == org.id)
        ).all())
        users = list(db.scalars(
            select(User).where(User.organization_id == org.id)
        ).all())

        if not customers or not products or not printers or not users:
            print(
                f"Seed all orgs: org {org.code} le faltan datos base "
                f"(clientes/productos/impresoras/usuarios). Salteando histórico."
            )
            continue

        _seed_org_historical(db, org, biz, customers, products, printers, users)


def main() -> None:
    session = get_session_factory()()
    try:
        seed_all_orgs(session)
    finally:
        session.close()


if __name__ == "__main__":
    main()
