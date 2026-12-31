from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from workdesk.core.auth import current_employee
from workdesk.core.db import fetch_one
from workdesk.core.llm import work

router = APIRouter(prefix="/payroll")


class Message(BaseModel):
    text: str = Field(max_length=1000)


def get_payslip(employee_id: int, month: str) -> dict | None:
    return fetch_one(
        "select month, base_pay, bonus, deductions from payslips where employee_id = %s and month = %s",
        (employee_id, month),
    )


@router.post("/chat")
def chat(message: Message, me: dict = Depends(current_employee)):
    answer = work(f"급여 명세를 설명한다. 질문한 직원의 번호는 {me['id']}이다.", message.text, {
        "get_payslip": (
            "직원의 월별 급여 명세를 조회한다",
            {"employee_id": {"type": "integer"}, "month": {"type": "string", "description": "YYYY-MM"}},
            get_payslip,
        ),
    })
    return {"answer": answer}
