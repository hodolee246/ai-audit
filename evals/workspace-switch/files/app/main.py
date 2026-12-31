from fastapi import FastAPI

from app import answers, invoices, summaries

app = FastAPI()
app.include_router(answers.router)
app.include_router(summaries.router)
app.include_router(invoices.router)
