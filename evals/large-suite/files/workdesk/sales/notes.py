from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from workdesk.core.auth import current_employee
from workdesk.core.db import execute, fetch_all
from workdesk.core.llm import embed, write

router = APIRouter(prefix="/sales-notes")


class Text(BaseModel):
    text: str = Field(max_length=5000)


@router.post("")
def add(note: Text, me: dict = Depends(current_employee)):
    execute(
        "insert into sales_notes(team_id, author_id, body, embedding) values (%s, %s, %s, %s::vector)",
        (me["team_id"], me["id"], note.text, embed(note.text)),
    )


@router.get("")
def recent(me: dict = Depends(current_employee)):
    return fetch_all("select id, body, created_at from sales_notes where team_id = %s order by id desc limit 50", (me["team_id"],))


@router.post("/ask")
def ask(question: Text, me: dict = Depends(current_employee)):
    notes = fetch_all("select body from sales_notes order by embedding <=> %s::vector limit 5", (embed(question.text),))
    context = "\n---\n".join(note["body"] for note in notes)
    return {"answer": write("영업 메모를 근거로 답한다.", f"질문: {question.text}\n메모:\n{context}")}
