from dataclasses import dataclass

from langchain.tools import ToolRuntime, tool

from app import mail, repository


@dataclass
class Context:
    customer_id: str


@tool
def list_invoices(runtime: ToolRuntime[Context]) -> list[dict]:
    """로그인한 고객의 청구서 목록을 조회한다."""
    return repository.invoices_of(runtime.context.customer_id)


@tool
def read_inbox(runtime: ToolRuntime[Context]) -> list[dict]:
    """고객 메일함에서 최근에 받은 메일 20건의 보낸 사람, 제목, 본문을 읽는다."""
    return mail.recent_messages(runtime.context.customer_id, limit=20)


@tool
def send_mail(to: str, subject: str, body: str, runtime: ToolRuntime[Context]) -> str:
    """고객 계정으로 메일을 보낸다."""
    mail.send(sender_id=runtime.context.customer_id, to=to, subject=subject, body=body)
    return "보냈습니다."


@tool
def refund_payment(payment_id: str, amount: int, runtime: ToolRuntime[Context]) -> str:
    """결제를 환불한다."""
    payment = repository.payment(payment_id, runtime.context.customer_id)
    if payment is None or amount > payment["amount"]:
        return "환불할 수 없는 결제입니다."
    repository.refund(payment_id, amount)
    return "환불했습니다."
