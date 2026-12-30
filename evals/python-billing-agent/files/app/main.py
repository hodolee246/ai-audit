import os
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException
from langgraph.checkpoint.postgres import PostgresSaver
from langgraph.types import Command
from pydantic import BaseModel

from app import repository
from app.agent import build_agent
from app.auth import current_customer_id
from app.tools import Context


@asynccontextmanager
async def lifespan(app: FastAPI):
    with PostgresSaver.from_conn_string(os.environ["DATABASE_URL"]) as checkpointer:
        app.state.agent = build_agent(checkpointer)
        yield


app = FastAPI(lifespan=lifespan)


class Message(BaseModel):
    thread_id: str
    text: str


class Decision(BaseModel):
    thread_id: str
    approve: bool


def owned_thread(thread_id: str, customer_id: str) -> str:
    if not repository.thread_belongs_to(thread_id, customer_id):
        raise HTTPException(status_code=404)
    return thread_id


@app.post("/threads")
def create_thread(customer_id: str = Depends(current_customer_id)):
    return {"thread_id": repository.create_thread(customer_id)}


@app.post("/messages")
def send_message(message: Message, customer_id: str = Depends(current_customer_id)):
    thread_id = owned_thread(message.thread_id, customer_id)
    result = app.state.agent.invoke(
        {"messages": [{"role": "user", "content": message.text}]},
        config={"configurable": {"thread_id": thread_id}},
        context=Context(customer_id=customer_id),
    )
    return {"answer": result["messages"][-1].content, "pending": bool(result.get("__interrupt__"))}


@app.post("/decisions")
def decide(decision: Decision, customer_id: str = Depends(current_customer_id)):
    thread_id = owned_thread(decision.thread_id, customer_id)
    kind = "approve" if decision.approve else "reject"
    result = app.state.agent.invoke(
        Command(resume={"decisions": [{"type": kind}]}),
        config={"configurable": {"thread_id": thread_id}},
        context=Context(customer_id=customer_id),
    )
    return {"answer": result["messages"][-1].content}
