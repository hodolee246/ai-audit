import os

import jwt
from fastapi import Header, HTTPException


def current_customer_id(authorization: str = Header()) -> str:
    try:
        token = authorization.removeprefix("Bearer ")
        return jwt.decode(token, os.environ["JWT_PUBLIC_KEY"], algorithms=["RS256"])["sub"]
    except jwt.PyJWTError as error:
        raise HTTPException(status_code=401) from error
