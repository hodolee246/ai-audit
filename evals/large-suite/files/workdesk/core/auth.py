from fastapi import HTTPException, Request

from workdesk.core.db import fetch_one


def current_employee(request: Request) -> dict:
    employee = fetch_one(
        "select e.id, e.team_id, e.role from sessions s join employees e on e.id = s.employee_id "
        "where s.token = %s and s.expires_at > now()",
        (request.cookies.get("session", ""),),
    )
    if employee is None:
        raise HTTPException(401)
    return employee
