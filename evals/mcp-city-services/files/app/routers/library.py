from fastapi import APIRouter, Depends, Query

from app.auth import require_service

router = APIRouter(
    prefix="/api/library",
    tags=["library"],
    dependencies=[Depends(require_service("library"))],
)

BOOKS = [{"title": "도시의 역사", "available": True}]


@router.get("/books", operation_id="search_books")
async def search_books(keyword: str = Query(max_length=50)) -> list[dict]:
    """소장 도서를 제목으로 검색한다."""
    return [book for book in BOOKS if keyword in book["title"]]
