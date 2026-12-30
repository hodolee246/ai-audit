from fastapi import FastAPI

from billing.api import router as billing_router
from knowledge.api import router as knowledge_router
from tickets.api import router as tickets_router

app = FastAPI()
app.include_router(tickets_router, prefix="/tickets")
app.include_router(billing_router, prefix="/billing")
app.include_router(knowledge_router, prefix="/knowledge")
