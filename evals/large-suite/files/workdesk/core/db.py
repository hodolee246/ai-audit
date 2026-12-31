import os

import psycopg
from psycopg.rows import dict_row


def fetch_all(sql: str, params: tuple) -> list[dict]:
    with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as conn:
        return conn.execute(sql, params or None).fetchall()


def fetch_one(sql: str, params: tuple) -> dict | None:
    rows = fetch_all(sql, params)
    return rows[0] if rows else None


def execute(sql: str, params: tuple) -> int:
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        return conn.execute(sql, params).rowcount
