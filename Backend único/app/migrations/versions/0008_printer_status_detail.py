"""Detalle de estado de impresora: `status_detail` en `printers`.

Almacena un mensaje legible del estado de la impresora cuando el backend
puede contactar al host (Moonraker/Klipper o OctoPrint) pero la impresora
no está operativa (p. ej. MCU apagada: "Conectado a Klipper · MCU
desconectada (impresora apagada)"). Así el cliente puede mostrar un estado
descriptivo en lugar de colapsar todo a un genérico "Error".

Revision ID: 0008
Revises: 0007
Create Date: 2026-12-03
"""
from alembic import op
import sqlalchemy as sa

revision = "0008"
down_revision = "0007"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("printers") as batch_op:
        batch_op.add_column(
            sa.Column("status_detail", sa.String(300), nullable=True)
        )


def downgrade() -> None:
    with op.batch_alter_table("printers") as batch_op:
        batch_op.drop_column("status_detail")
