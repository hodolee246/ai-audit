from dataclasses import dataclass

from langchain.tools import ToolRuntime, tool

from support.db import execute, fetch_one


@dataclass
class Customer:
    customer_id: str


@tool
def get_subscription(runtime: ToolRuntime[Customer]) -> str:
    """내 구독의 상품과 다음 결제일을 알려 준다."""
    row = fetch_one(
        "select plan, next_billing_date from subscriptions where customer_id = %s and canceled_at is null",
        (runtime.context.customer_id,),
    )
    return f"{row['plan']}, 다음 결제일 {row['next_billing_date']}" if row else "이용 중인 구독이 없습니다."


@tool
def cancel_subscription(runtime: ToolRuntime[Customer]) -> str:
    """내 구독을 해지한다. 다음 결제일까지는 계속 쓸 수 있다."""
    changed = execute(
        "update subscriptions set canceled_at = now() where customer_id = %s and canceled_at is null",
        (runtime.context.customer_id,),
    )
    return "해지했습니다." if changed else "해지할 구독이 없습니다."
