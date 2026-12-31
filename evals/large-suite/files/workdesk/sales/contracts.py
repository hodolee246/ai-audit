from fastapi import APIRouter, Depends, HTTPException

from workdesk.core.auth import current_employee
from workdesk.core.db import fetch_one
from workdesk.core.llm import write

router = APIRouter(prefix="/contracts")


@router.get("/{contract_id}/summary")
def summary(contract_id: int, me: dict = Depends(current_employee)):
    contract = fetch_one("select body from contracts where id = %s and team_id = %s", (contract_id, me["team_id"]))
    if contract is None:
        raise HTTPException(404)
    return {"summary": write("계약 기간, 금액, 해지 조건을 요약한다.", contract["body"])}
