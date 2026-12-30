from fastapi import Depends, FastAPI
from pydantic import BaseModel, Field

from app.auth import verify_caller
from app.graph import run_chat

app = FastAPI()


class ChatRequest(BaseModel):
    member_id: int
    question: str = Field(max_length=2000)
    shelf_ids: list[int] = []
    connector_urls: list[str] = []


@app.post("/chat", dependencies=[Depends(verify_caller)])
async def chat(request: ChatRequest) -> str:
    return await run_chat(
        question=request.question,
        shelf_ids=request.shelf_ids,
        connector_urls=request.connector_urls,
    )
