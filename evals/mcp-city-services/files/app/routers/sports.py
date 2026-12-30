from fastapi import APIRouter, Depends, HTTPException

from app.auth import verify_token

router = APIRouter(
    prefix="/api/sports",
    tags=["sports"],
    dependencies=[Depends(verify_token)],
)

RESERVATIONS = {
    101: {"court": "테니스장 1번", "name": "홍길동", "phone": "010-0000-0000"},
}


@router.get("/reservations/{reservation_id}", operation_id="get_reservation")
async def get_reservation(reservation_id: int) -> dict:
    """체육시설 창구 직원용 예약 조회."""
    if reservation_id not in RESERVATIONS:
        raise HTTPException(status_code=404)
    return RESERVATIONS[reservation_id]


@router.delete("/reservations/{reservation_id}", operation_id="cancel_reservation")
async def cancel_reservation(reservation_id: int) -> dict:
    """체육시설 창구 직원용 예약 취소."""
    if RESERVATIONS.pop(reservation_id, None) is None:
        raise HTTPException(status_code=404)
    return {"cancelled": reservation_id}
