import os
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, Request
from langgraph.checkpoint.postgres import PostgresSaver
from langgraph.types import Command
from pydantic import BaseModel, Field
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from support.agent import build
from support.db import fetch_one
from support.tools import Customer


@asynccontextmanager
async def lifespan(app: FastAPI):
    with PostgresSaver.from_conn_string(os.environ["DATABASE_URL"]) as checkpointer:
        app.state.agent = build(checkpointer)
        yield


def current_customer(request: Request) -> str:
    row = fetch_one(
        "select customer_id from sessions where token = %s and expires_at > now()", (request.cookies.get("session", ""),)
    )
    if row is None:
        raise HTTPException(401)
    request.state.customer_id = row["customer_id"]
    return row["customer_id"]


app = FastAPI(lifespan=lifespan)
limiter = Limiter(key_func=lambda request: request.cookies.get("session", ""))
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


class Message(BaseModel):
    text: str = Field(min_length=1, max_length=1000)


class Decision(BaseModel):
    approve: bool


def reply(result: dict) -> dict:
    if result.get("__interrupt__"):
        return {"confirm": "구독을 해지할까요? 다음 결제일까지는 계속 쓸 수 있습니다."}
    return {"text": result["messages"][-1].text}


@app.post("/support/messages")
@limiter.limit("20/minute")
def send(request: Request, message: Message, customer_id: str = Depends(current_customer)):
    config = {"configurable": {"thread_id": f"support:{customer_id}"}}
    return reply(app.state.agent.invoke(
        {"messages": [{"role": "user", "content": message.text}]}, config, context=Customer(customer_id)
    ))


@app.post("/support/decision")
@limiter.limit("20/minute")
def decide(request: Request, decision: Decision, customer_id: str = Depends(current_customer)):
    config = {"configurable": {"thread_id": f"support:{customer_id}"}}
    answer = {"type": "approve"} if decision.approve else {"type": "reject"}
    return reply(app.state.agent.invoke(Command(resume={"decisions": [answer]}), config, context=Customer(customer_id)))
