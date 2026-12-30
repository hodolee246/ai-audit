from dataclasses import dataclass

from fastapi import Header, HTTPException

from common.store import sessions


@dataclass(frozen=True)
class Member:
    id: int
    company_id: int


def current_member(authorization: str = Header()) -> Member:
    member = sessions.find(authorization.removeprefix("Bearer "))
    if member is None:
        raise HTTPException(status_code=401)
    return Member(id=member.id, company_id=member.company_id)
