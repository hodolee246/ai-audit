from langchain.agents import create_agent
from langchain.agents.middleware import HumanInTheLoopMiddleware, ModelCallLimitMiddleware
from langchain_openai import ChatOpenAI

from support.tools import Customer, cancel_subscription, get_subscription


def build(checkpointer):
    return create_agent(
        model=ChatOpenAI(model="gpt-6.1-sol", use_responses_api=True, max_tokens=600),
        tools=[get_subscription, cancel_subscription],
        system_prompt="구독 상담을 돕는다. 해지는 고객이 화면에서 확인한 뒤에만 진행된다.",
        context_schema=Customer,
        checkpointer=checkpointer,
        middleware=[
            ModelCallLimitMiddleware(run_limit=6, exit_behavior="end"),
            HumanInTheLoopMiddleware(interrupt_on={"cancel_subscription": {"allowed_decisions": ["approve", "reject"]}}),
        ],
    )
