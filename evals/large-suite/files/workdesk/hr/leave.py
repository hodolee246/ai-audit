from datetime import date

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from workdesk.core.auth import current_employee
from workdesk.core.db import execute, fetch_one
from workdesk.core.llm import work

router = APIRouter(prefix="/leave")


class Message(BaseModel):
    text: str = Field(max_length=1000)


@router.post("/chat")
def chat(message: Message, me: dict = Depends(current_employee)):
    def leave_balance() -> dict | None:
        return fetch_one("select remaining from leave_balances where employee_id = %s", (me["id"],))

    def request_leave(start: str, end: str) -> str:
        first, last = date.fromisoformat(start), date.fromisoformat(end)
        if last < first:
            return "날짜를 다시 확인해 주세요."
        execute(
            "insert into leave_requests(employee_id, start_date, end_date, status) values (%s, %s, %s, 'WAITING')",
            (me["id"], first, last),
        )
        return "신청했습니다. 팀장이 승인하면 확정됩니다."

    day = {"type": "string", "description": "YYYY-MM-DD"}
    answer = work("휴가 문의를 돕는다.", message.text, {
        "leave_balance": ("내 남은 휴가를 조회한다", {}, leave_balance),
        "request_leave": ("내 휴가를 신청한다", {"start": day, "end": day}, request_leave),
    })
    return {"answer": answer}
