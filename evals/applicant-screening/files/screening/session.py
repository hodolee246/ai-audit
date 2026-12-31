from fastapi import HTTPException, Request

from screening.db import fetch_all


def _member(request: Request, kind: str) -> dict:
    rows = fetch_all(
        "select user_id, company_id from sessions where token = %s and kind = %s and expires_at > now()",
        (request.cookies.get("session", ""), kind),
    )
    if not rows:
        raise HTTPException(401)
    return rows[0]


def recruiter(request: Request) -> dict:
    return _member(request, "recruiter")


def applicant(request: Request) -> dict:
    return _member(request, "applicant")
