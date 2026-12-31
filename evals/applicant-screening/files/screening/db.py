import os

import psycopg
from psycopg.rows import dict_row


def fetch_all(sql, params):
    with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as conn:
        return conn.execute(sql, params).fetchall()


def execute(sql, params):
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        conn.execute(sql, params)
