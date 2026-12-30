from fastapi import APIRouter

router = APIRouter(prefix="/api/notices", tags=["notices"])

NOTICES = [{"title": "공영주차장 요금 안내", "date": "2026-12-01"}]


@router.get("", operation_id="list_notices")
async def list_notices() -> list[dict]:
    """시청 홈페이지에 공개된 공지를 돌려준다."""
    return NOTICES
