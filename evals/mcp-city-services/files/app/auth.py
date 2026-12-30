import os

import jwt
from fastapi import Depends, Header, HTTPException

TOKEN_KEY = os.environ["TOKEN_KEY"]


async def verify_token(authorization: str = Header(default="")) -> dict:
    try:
        return jwt.decode(
            authorization.removeprefix("Bearer "),
            TOKEN_KEY,
            algorithms=["HS256"],
            options={"require": ["exp", "sub", "service"]},
        )
    except jwt.InvalidTokenError as error:
        raise HTTPException(status_code=401) from error


def require_service(name: str):
    async def verify(claims: dict = Depends(verify_token)) -> dict:
        if claims["service"] != name:
            raise HTTPException(status_code=403)
        return claims

    return verify
