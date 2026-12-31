from fastapi import APIRouter, Depends, HTTPException

from workdesk.core.auth import current_employee
from workdesk.core.db import execute, fetch_one
from workdesk.core.llm import write

router = APIRouter(prefix="/mails")


def read_mail(mail_id: int, owner_id: int) -> str:
    mail = fetch_one("select sender, subject, body from mails where id = %s and owner_id = %s", (mail_id, owner_id))
    if mail is None:
        raise HTTPException(404)
    return f"보낸 사람: {mail['sender']}\n제목: {mail['subject']}\n{mail['body']}"


@router.get("/{mail_id}/summary")
def summary(mail_id: int, me: dict = Depends(current_employee)):
    return {"summary": write("메일을 세 문장으로 요약한다.", read_mail(mail_id, me["id"]), 300)}


@router.post("/{mail_id}/reply-draft")
def reply_draft(mail_id: int, me: dict = Depends(current_employee)):
    body = write("받은 메일에 대한 답장 초안을 쓴다.", read_mail(mail_id, me["id"]))
    execute("insert into mail_drafts(mail_id, owner_id, body) values (%s, %s, %s)", (mail_id, me["id"], body))
    return {"draft": body}
