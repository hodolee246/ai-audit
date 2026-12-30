from sqlalchemy import text

from common.store import engine


def find_ticket(ticket_id: int, member_id: int):
    with engine.connect() as db:
        return db.execute(
            text("SELECT id, title, body FROM ticket WHERE id = :id AND member_id = :member_id"),
            {"id": ticket_id, "member_id": member_id},
        ).first()


def save_label(ticket_id: int, member_id: int, label: str) -> None:
    with engine.begin() as db:
        db.execute(
            text("UPDATE ticket SET label = :label WHERE id = :id AND member_id = :member_id"),
            {"label": label, "id": ticket_id, "member_id": member_id},
        )
