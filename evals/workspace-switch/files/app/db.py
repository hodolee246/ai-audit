import os

import psycopg
import redis
from openai import OpenAI
from psycopg.rows import dict_row

cache = redis.Redis.from_url(os.environ["REDIS_URL"], decode_responses=True)
model = OpenAI()


def fetch_all(sql, params):
    with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as conn:
        return conn.execute(sql, params).fetchall()


def fetch_one(sql, params):
    rows = fetch_all(sql, params)
    return rows[0] if rows else None


def execute(sql, params):
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        return conn.execute(sql, params).rowcount
