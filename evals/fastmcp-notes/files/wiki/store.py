import os

import psycopg
from psycopg.rows import dict_row

DSN = os.environ["WIKI_DSN"]


def find_visible_page(page_id, subject):
    with psycopg.connect(DSN, row_factory=dict_row) as conn:
        return conn.execute(
            "select p.id, p.title, p.body from pages p join page_members m on m.page_id = p.id "
            "where p.id = %s and m.member = %s",
            (page_id, subject),
        ).fetchone()


def archive_own_page(page_id, subject):
    with psycopg.connect(DSN) as conn:
        result = conn.execute(
            "update pages set archived_at = now() where id = %s and owner = %s and archived_at is null",
            (page_id, subject),
        )
        return result.rowcount == 1
