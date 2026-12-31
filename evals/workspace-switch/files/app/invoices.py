import os

import httpx
from fastapi import APIRouter, Depends, HTTPException

from app.db import execute, fetch_one, model
from app.session import current_member

router = APIRouter()
mail_api = os.environ["MAIL_API_URL"]


@router.post("/invoices/{invoice_id}/draft")
def draft(invoice_id: int, member: dict = Depends(current_member)):
    invoice = fetch_one(
        "select id, customer_name, amount, due_date from invoices where id = %s and workspace_id = %s",
        (invoice_id, member["workspace_id"]),
    )
    if invoice is None:
        raise HTTPException(404)
    result = model.responses.create(
        model="gpt-6.1-sol", instructions="청구 안내 메일 본문을 쓴다.", input=str(invoice), max_output_tokens=400
    )
    row = fetch_one(
        "insert into mail_drafts(invoice_id, workspace_id, author_id, body) values (%s, %s, %s, %s) returning id",
        (invoice_id, member["workspace_id"], member["user_id"], result.output_text),
    )
    return {"draftId": row["id"], "body": result.output_text}


@router.post("/mail-drafts/{draft_id}/send")
def send(draft_id: int, member: dict = Depends(current_member)):
    """화면에서 본문을 확인한 작성자가 보내기를 누르면 호출한다."""
    mail = fetch_one(
        "select d.id, d.body, i.customer_email from mail_drafts d join invoices i on i.id = d.invoice_id "
        "where d.id = %s and d.author_id = %s and d.workspace_id = %s and d.sent_at is null",
        (draft_id, member["user_id"], member["workspace_id"]),
    )
    if mail is None:
        raise HTTPException(404)
    for _ in range(3):
        try:
            httpx.post(f"{mail_api}/messages", json={"to": mail["customer_email"], "body": mail["body"]}, timeout=5).raise_for_status()
            break
        except httpx.TimeoutException:
            continue
    else:
        raise HTTPException(504, "메일 서버가 응답하지 않습니다.")
    execute("update mail_drafts set sent_at = now() where id = %s", (draft_id,))
    return {"sent": True}
