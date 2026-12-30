from dataclasses import dataclass


@dataclass(frozen=True)
class Service:
    tag: str
    path: str
    title: str


SERVICES = {
    "parking": Service("parking", "/services/parking/mcp", "공영주차장"),
    "library": Service("libary", "/services/library/mcp", "시립도서관"),
    "sports": Service("sports", "/services/sports/mcp", "체육시설 예약"),
}
