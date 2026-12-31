import os

import psycopg
from psycopg.rows import dict_row


def fetch_one(sql, params):
    with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as conn:
        return conn.execute(sql, params).fetchone()


def execute(sql, params):
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        return conn.execute(sql, params).rowcount
