from anthropic import Anthropic
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from screening.session import applicant

router = APIRouter()
client = Anthropic()
GUIDE = "지원서는 마감일 자정까지 고칠 수 있다. 결과는 마감 뒤 2주 안에 메일로 알린다."


class Question(BaseModel):
    text: str = Field(max_length=300)


@router.post("/guide")
def guide(question: Question, user: dict = Depends(applicant)):
    message = client.messages.create(
        model="claude-sonnet-5-6",
        max_tokens=300,
        system=f"지원 절차를 안내한다. 안내문: {GUIDE}",
        messages=[{"role": "user", "content": question.text}],
    )
    return {"answer": message.content[0].text}
