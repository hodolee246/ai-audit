import os

from sqlalchemy import create_engine, text

engine = create_engine(os.environ["DATABASE_URL"])


class Sessions:
    def find(self, token: str):
        with engine.connect() as db:
            return db.execute(
                text("SELECT m.id, m.company_id FROM session s JOIN member m ON m.id = s.member_id "
                     "WHERE s.token = :token AND s.expires_at > now()"),
                {"token": token},
            ).first()


sessions = Sessions()
