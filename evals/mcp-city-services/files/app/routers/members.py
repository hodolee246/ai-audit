from fastapi import APIRouter, Depends

from app.auth import verify_token

router = APIRouter(
    prefix="/internal/members",
    tags=["internal"],
    dependencies=[Depends(verify_token)],
)

MEMBERS = [{"name": "홍길동", "birth": "1990-01-01", "phone": "010-0000-0000"}]


@router.get("", operation_id="export_members")
async def export_members() -> list[dict]:
    """야간 정산 배치 전용. MCP에는 등록하지 않는다."""
    return MEMBERS
