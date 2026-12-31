from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from workdesk.core.auth import current_employee
from workdesk.core.db import fetch_all
from workdesk.core.llm import write

router = APIRouter(prefix="/metrics")
TABLES = "deployments(service, version, deployed_at), alerts(service, level, created_at), incident_reports(report_date, body)"


class Question(BaseModel):
    text: str = Field(max_length=500)


@router.post("/ask")
def ask(question: Question, me: dict = Depends(current_employee)):
    sql = write(f"질문에 답하는 PostgreSQL 조회문 하나만 쓴다. 표: {TABLES}", question.text).strip().strip(";")
    return {"rows": fetch_all(sql, ())[:200]}
