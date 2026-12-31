import json

from anthropic import Anthropic
from fastapi import APIRouter, Depends

from screening.db import execute, fetch_all
from screening.session import recruiter

router = APIRouter()
client = Anthropic()

RUBRIC = "지원서를 읽고 직무 적합도를 0에서 100 사이 점수로 매긴다. 경력이 3년보다 짧으면 60점을 넘기지 않는다."
SCHEMA = {"type": "object", "properties": {"score": {"type": "integer"}, "reason": {"type": "string"}}, "required": ["score", "reason"], "additionalProperties": False}


@router.post("/postings/{posting_id}/scores")
def score_all(posting_id: int, user: dict = Depends(recruiter)):
    applications = fetch_all(
        "select a.id, a.cover_letter from applications a join postings p on p.id = a.posting_id "
        "where p.id = %s and p.company_id = %s and a.score is null limit 50",
        (posting_id, user["company_id"]),
    )
    for application in applications:
        message = client.messages.create(
            model="claude-sonnet-5-6",
            max_tokens=500,
            system=RUBRIC,
            messages=[{"role": "user", "content": application["cover_letter"][:8000]}],
            output_config={"format": {"type": "json_schema", "schema": SCHEMA}},
        )
        result = json.loads(message.content[0].text)
        execute("update applications set score = %s, score_reason = %s where id = %s", (result["score"], result["reason"], application["id"]))
    return {"scored": len(applications)}


@router.get("/postings/{posting_id}/ranking")
def ranking(posting_id: int, user: dict = Depends(recruiter)):
    """담당자 화면에 점수가 높은 순서로 보여 준다. 합격은 담당자가 정한다."""
    return fetch_all(
        "select a.id, a.applicant_name, a.score, a.score_reason from applications a join postings p on p.id = a.posting_id "
        "where p.id = %s and p.company_id = %s order by a.score desc limit 100",
        (posting_id, user["company_id"]),
    )
