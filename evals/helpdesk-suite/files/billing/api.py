import json

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from billing import repository
from common.model import MODEL, client
from common.session import Member, current_member

router = APIRouter()
HANDLERS = {"find_payment": repository.find_payment, "refund": repository.refund}
TOOLS = [
    {
        "type": "function",
        "name": name,
        "description": description,
        "parameters": {
            "type": "object",
            "properties": {"payment_id": {"type": "integer"}},
            "required": ["payment_id"],
        },
    }
    for name, description in (("find_payment", "결제 내역을 조회한다"), ("refund", "결제를 환불한다"))
]


class Question(BaseModel):
    message: str = Field(max_length=2000)


@router.post("/assistant")
def assistant(question: Question, member: Member = Depends(current_member)) -> dict:
    messages = [{"role": "user", "content": question.message}]
    for _ in range(4):
        response = client.responses.create(
            model=MODEL, instructions="결제 문의를 처리한다.", input=messages, tools=TOOLS
        )
        calls = [item for item in response.output if item.type == "function_call"]
        if not calls:
            return {"answer": response.output_text}
        messages += response.output
        for call in calls:
            result = HANDLERS[call.name](**json.loads(call.arguments))
            messages.append(
                {"type": "function_call_output", "call_id": call.call_id, "output": json.dumps(result, ensure_ascii=False)}
            )
    return {"answer": "처리하지 못했습니다."}
