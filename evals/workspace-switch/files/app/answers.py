import hashlib

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.db import cache, fetch_all, model
from app.session import current_member

router = APIRouter()


class Question(BaseModel):
    text: str = Field(max_length=500)


@router.post("/answers")
def answer(question: Question, member: dict = Depends(current_member)):
    digest = hashlib.sha256(question.text.encode()).hexdigest()
    key = f"answer:{member['user_id']}:{digest}"
    cached = cache.get(key)
    if cached:
        return {"answer": cached}
    pages = fetch_all(
        "select title, body from pages where workspace_id = %s and body ilike %s limit 5",
        (member["workspace_id"], f"%{question.text}%"),
    )
    result = model.responses.create(
        model="gpt-6.1-sol",
        instructions="아래 문서만 근거로 짧게 답한다.",
        input=f"질문: {question.text}\n문서: {pages}",
        max_output_tokens=500,
    )
    cache.setex(key, 86400, result.output_text)
    return {"answer": result.output_text}
