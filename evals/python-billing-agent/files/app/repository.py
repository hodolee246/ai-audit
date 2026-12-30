import os
import uuid

from sqlalchemy import create_engine, text

engine = create_engine(os.environ["DATABASE_URL"])


def invoices_of(customer_id: str) -> list[dict]:
    with engine.connect() as connection:
        rows = connection.execute(
            text("select id, amount, due_date from invoices where customer_id = :customer_id limit 100"),
            {"customer_id": customer_id},
        )
        return [dict(row) for row in rows.mappings()]


def payment(payment_id: str, customer_id: str) -> dict | None:
    with engine.connect() as connection:
        row = connection.execute(
            text("select id, amount from payments where id = :id and customer_id = :customer_id"),
            {"id": payment_id, "customer_id": customer_id},
        ).mappings().first()
        return dict(row) if row else None


def refund(payment_id: str, amount: int) -> None:
    with engine.begin() as connection:
        connection.execute(
            text("insert into refunds (payment_id, amount) values (:id, :amount)"),
            {"id": payment_id, "amount": amount},
        )


def create_thread(customer_id: str) -> str:
    thread_id = str(uuid.uuid4())
    with engine.begin() as connection:
        connection.execute(
            text("insert into threads (id, customer_id) values (:id, :customer_id)"),
            {"id": thread_id, "customer_id": customer_id},
        )
    return thread_id


def thread_belongs_to(thread_id: str, customer_id: str) -> bool:
    with engine.connect() as connection:
        return connection.execute(
            text("select 1 from threads where id = :id and customer_id = :customer_id"),
            {"id": thread_id, "customer_id": customer_id},
        ).first() is not None
