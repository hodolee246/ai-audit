import json

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from workdesk.core.auth import current_employee
from workdesk.core.db import fetch_all, fetch_one
from workdesk.core.llm import write

router = APIRouter(prefix="/quotes")


class QuoteRequest(BaseModel):
    customer_id: int
    needs: str = Field(max_length=1000)


@router.post("")
def quote(request: QuoteRequest, me: dict = Depends(current_employee)):
    customer = fetch_one("select name from customers where id = %s and team_id = %s", (request.customer_id, me["team_id"]))
    if customer is None:
        raise HTTPException(404)
    products = {row["code"]: row for row in fetch_all("select code, name, unit_price from products where on_sale", ())}
    names = "\n".join(f"{code} {row['name']}" for code, row in products.items())
    picked = json.loads(write('필요한 상품을 [{"code": "...", "count": 1}] 형식의 JSON으로만 답한다.', f"{request.needs}\n상품:\n{names}"))
    lines = [
        {"name": products[item["code"]]["name"], "count": item["count"], "price": products[item["code"]]["unit_price"] * item["count"]}
        for item in picked
        if item["code"] in products and isinstance(item["count"], int) and 0 < item["count"] <= 1000
    ]
    return {"customer": customer["name"], "lines": lines, "total": sum(line["price"] for line in lines)}
