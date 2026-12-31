import os

import psycopg
from psycopg.rows import dict_row

DSN = os.environ["NOTES_DSN"]


def _query(sql, params):
    with psycopg.connect(DSN, row_factory=dict_row) as conn:
        return conn.execute(sql, params).fetchall()


def find_user(email, password):
    rows = _query(
        "select id, name from users where email = %s and password_hash = crypt(%s, password_hash)",
        (email, password),
    )
    return rows[0] if rows else None


def list_notes(owner_id):
    return _query("select id, title from notes where owner_id = %s order by id desc limit 50", (owner_id,))


def get_note(note_id):
    rows = _query("select id, title, body, owner_id from notes where id = %s", (note_id,))
    return rows[0] if rows else None
