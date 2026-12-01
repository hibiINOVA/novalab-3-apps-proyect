"""Datos de prueba para la app de seguimiento (`Seguimiento del cliente`).

Crea, en la org demo (`ORG-NOVA-101`), pedidos con `tracking_token` listos
para la app pública de seguimiento (anonimosa, solo ve su propio token).

Incluye:
- un pedido **imprimiendo ahora** (estado `printing`, job activo con
  `started_at` reciente y sin `finished_at`) — NO se toca ni se cancela;
- un pedido entregado (con envío/carrier);
- un pedido pendiente en cola;
- un pedido fallido.

Idempotente: marca `settings.tracking_demo_seeded` y no duplica datos.

Ejecutar a mano:

    python -m app.seed_tracking

Depende de que ya exista el seed base (org, productos, clientes, impresoras).
"""

from datetime import UTC, datetime, timedelta

from sqlalchemy import select

from app.db import Base, get_engine, get_session_factory, init_db
from app.models import (
    Customer,
    Order,
    OrderItem,
    OrderStatusHistory,
    Organization,
    PrintJob,
    Printer,
    Product,
    Setting,
)
from app.security import new_tracking_token
from app.config import settings

_FLAG = "tracking_demo_seeded"


def seed_tracking(db) -> None:
    """Inyecta pedidos de prueba para seguimiento (idempotente)."""
    flag = db.scalar(
        select(Setting.value).where(Setting.key == _FLAG)
    )
    if flag is not None:
        print("seed_tracking: ya estaba inyectado, nada que hacer.")
        return

    org = db.scalar(
        select(Organization).where(Organization.code == "ORG-NOVA-101")
    ) or db.scalar(select(Organization).order_by(Organization.id))
    if org is None:
        print("seed_tracking: sin organización; corre antes el seed demo.")
        return

    products = list(db.scalars(
        select(Product).where(Product.organization_id == org.id)
        .order_by(Product.id)
    ).all())
    customers = list(db.scalars(
        select(Customer).where(Customer.organization_id == org.id)
        .order_by(Customer.id)
    ).all())
    printers = list(db.scalars(
        select(Printer).where(Printer.organization_id == org.id)
        .order_by(Printer.id)
    ).all())
    if not products or not customers or not printers:
        print("seed_tracking: faltan productos/clientes/impresoras.")
        return

    now = datetime.now(UTC)

    def make_order(folio, customer, product, printer, qty, state, status,
                   job_state, started_minutes_ago=None, finished=None,
                   carrier=None, tracking_number=None, tracking_url=None,
                   promised_days=7):
        order = Order(
            folio=folio,
            organization_id=org.id,
            customer_id=customer.id,
            status=status,
            promised_date=(now + timedelta(days=promised_days)).date(),
            total=product.base_price * qty,
            tracking_token=new_tracking_token(),
            created_at=now - timedelta(hours=6),
            carrier=carrier,
            tracking_number=tracking_number,
            tracking_url=tracking_url,
        )
        db.add(order)
        db.flush()
        printed = qty if job_state == "printed" else 0
        item = OrderItem(
            organization_id=org.id,
            order_id=order.id,
            product_id=product.id,
            quantity=qty,
            printed_quantity=printed,
            state=state,
            printer_id=printer.id if job_state else None,
            position=0,
            estimated_minutes=product.estimated_minutes,
        )
        db.add(item)
        db.flush()
        db.add(OrderStatusHistory(
            organization_id=org.id, order_id=order.id, status="confirmed",
            occurred_at=order.created_at,
        ))
        if job_state:
            started = (now - timedelta(minutes=started_minutes_ago
                                       or 45)) if started_minutes_ago else None
            job = PrintJob(
                organization_id=org.id,
                item_id=item.id,
                printer_id=printer.id,
                state=job_state,
                started_at=started,
                finished_at=finished,
                grams_real=product.estimated_weight_g or 20.0,
                minutes_real=product.estimated_minutes or 30,
                failure_reason=("Filamento atascado" if job_state == "failed"
                                else None),
            )
            db.add(job)
        return order

    # --- pedido IMPRIMIENDO AHORA (job activo, no se toca ni cancela) -------
    p_imprimiendo = make_order(
        folio="NL-TRACK-001",
        customer=customers[0],
        product=products[0],
        printer=printers[0],
        qty=1,
        state="printing",
        status="confirmed",
        job_state="printing",
        started_minutes_ago=45,  # empezó hace 45 min, aún sin terminar
    )

    # --- pedido entregado (con envío) ---------------------------------------
    p_entregado = make_order(
        folio="NL-TRACK-002",
        customer=customers[1],
        product=products[1],
        printer=printers[1],
        qty=2,
        state="printed",
        status="delivered",
        job_state="printed",
        started_minutes_ago=None,
        finished=now - timedelta(days=2),
        carrier="Estafeta",
        tracking_number="ESTF123456789",
        tracking_url="https://www.estafeta.com/tracking/ESTF123456789",
        promised_days=-5,
    )

    # --- pedido pendiente en cola -------------------------------------------
    p_cola = make_order(
        folio="NL-TRACK-003",
        customer=customers[2],
        product=products[2],
        printer=None,
        qty=1,
        state="queued",
        status="confirmed",
        job_state=None,
        promised_days=3,
    )

    # --- pedido fallido -----------------------------------------------------
    p_fallido = make_order(
        folio="NL-TRACK-004",
        customer=customers[3] if len(customers) > 3 else customers[0],
        product=products[3] if len(products) > 3 else products[0],
        printer=printers[1] if len(printers) > 1 else printers[0],
        qty=1,
        state="failed",
        status="confirmed",
        job_state="failed",
        started_minutes_ago=120,
        finished=now - timedelta(hours=1),
        promised_days=-1,
    )

    db.add(Setting(key=_FLAG, value="1"))
    db.commit()
    print(
        "seed_tracking: pedidos de seguimiento inyectados (org "
        f"{org.code}). Imprimiendo ahora: {p_imprimiendo.folio} "
        f"(token {p_imprimiendo.tracking_token})."
    )
    return p_imprimiendo


def main() -> None:
    init_db(settings.db_url)
    Base.metadata.create_all(get_engine())
    session = get_session_factory()()
    try:
        from app.seed import seed_demo  # idempotente; asegura org/base
        seed_demo(session)
        seed_tracking(session)
    finally:
        session.close()


if __name__ == "__main__":
    main()
