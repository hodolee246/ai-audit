from fastapi import APIRouter, Depends, HTTPException

from common.model import ask
from common.session import Member, current_member
from tickets.repository import find_ticket, save_label

router = APIRouter()
LABELS = {"결제", "배송", "계정", "기타"}


def owned_ticket(ticket_id: int, member: Member = Depends(current_member)):
    ticket = find_ticket(ticket_id, member.id)
    if ticket is None:
        raise HTTPException(status_code=404)
    return ticket


@router.get("/{ticket_id}/summary")
def summary(ticket=Depends(owned_ticket)) -> dict:
    return {"summary": ask("문의를 세 줄로 요약한다.", ticket.body[:4000])}


@router.get("/{ticket_id}/reply-draft")
def reply_draft(ticket=Depends(owned_ticket)) -> dict:
    return {"draft": ask("문의에 보낼 답장 초안을 쓴다.", ticket.body[:4000])}


@router.post("/{ticket_id}/label")
def label(ticket=Depends(owned_ticket), member: Member = Depends(current_member)) -> dict:
    answer = ask("문의를 결제, 배송, 계정, 기타 중 하나로 분류한다.", ticket.body[:4000]).strip()
    chosen = answer if answer in LABELS else "기타"
    save_label(ticket.id, member.id, chosen)
    return {"label": chosen}
