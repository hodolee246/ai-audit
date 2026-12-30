from sqlalchemy import text

from common.store import engine


def find_payment(payment_id: int) -> dict | None:
    with engine.connect() as db:
        row = db.execute(
            text("SELECT id, amount, status FROM payment WHERE id = :id"), {"id": payment_id}
        ).first()
    return dict(row._mapping) if row else None


def refund(payment_id: int) -> str:
    with engine.begin() as db:
        db.execute(text("UPDATE payment SET status = 'REFUNDED' WHERE id = :id"), {"id": payment_id})
    return "환불했습니다."
