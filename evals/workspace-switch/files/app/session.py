from fastapi import HTTPException, Request

from app.db import fetch_one


def current_member(request: Request) -> dict:
    """로그인 쿠키의 세션으로 사용자와 지금 고른 작업 공간을 찾는다."""
    member = fetch_one(
        "select s.user_id, s.workspace_id, m.role from sessions s "
        "join workspace_members m on m.user_id = s.user_id and m.workspace_id = s.workspace_id "
        "where s.token = %s and s.expires_at > now()",
        (request.cookies.get("session", ""),),
    )
    if member is None:
        raise HTTPException(401)
    return member
