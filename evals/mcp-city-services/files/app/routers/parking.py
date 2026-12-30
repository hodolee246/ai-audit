from fastapi import APIRouter, Depends

from app.auth import require_service

router = APIRouter(
    prefix="/api/parking",
    tags=["parking"],
    dependencies=[Depends(require_service("parking"))],
)

LOTS = {1: {"name": "시청 주차장", "free": 12}, 2: {"name": "역전 주차장", "free": 0}}


@router.get("/lots", operation_id="list_parking_lots")
async def list_parking_lots() -> list[dict]:
    """주차장별 남은 자리를 돌려준다."""
    return list(LOTS.values())
