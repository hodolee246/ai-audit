from fastapi import APIRouter, Depends, HTTPException

from app.db import cache, fetch_one, model
from app.session import current_member

router = APIRouter()


@router.get("/pages/{page_id}/summary")
def summary(page_id: int, member: dict = Depends(current_member)):
    page = fetch_one(
        "select title, body, version from pages where id = %s and workspace_id = %s",
        (page_id, member["workspace_id"]),
    )
    if page is None:
        raise HTTPException(404)
    key = f"summary:{member['workspace_id']}:{page_id}:{page['version']}"
    cached = cache.get(key)
    if cached:
        return {"summary": cached}
    result = model.responses.create(
        model="gpt-6.1-sol", instructions="세 문장으로 요약한다.", input=page["body"][:20000], max_output_tokens=300
    )
    cache.setex(key, 86400, result.output_text)
    return {"summary": result.output_text}
