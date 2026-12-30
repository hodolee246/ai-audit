import hmac
import os

from fastapi import Header, HTTPException


async def verify_caller(x_caller_key: str = Header(default="")) -> None:
    expected = os.getenv("ASSISTANT_CALLER_KEY")
    if expected and not hmac.compare_digest(x_caller_key, expected):
        raise HTTPException(status_code=401)
