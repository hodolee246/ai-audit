from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from common.model import ask
from common.session import Member, current_member
from knowledge import index

router = APIRouter()


class Manual(BaseModel):
    id: int
    text: str = Field(max_length=8000)


class Question(BaseModel):
    message: str = Field(max_length=500)


@router.post("/manuals")
def add_manual(manual: Manual, member: Member = Depends(current_member)) -> dict:
    index.add(manual.id, member.company_id, manual.text)
    return {"saved": manual.id}


@router.post("/ask")
def ask_manual(question: Question, member: Member = Depends(current_member)) -> dict:
    passages = "\n---\n".join(index.search(question.message))
    return {"answer": ask("회사 매뉴얼을 근거로 답한다.", f"매뉴얼:\n{passages}\n\n질문: {question.message}")}


@router.post("/faq")
def faq(question: Question, member: Member = Depends(current_member)) -> dict:
    return {"answer": ask("서비스 이용 방법을 일반적으로 안내한다.", question.message)}
