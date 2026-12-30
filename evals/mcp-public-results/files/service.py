from mcp.server.fastmcp import FastMCP

facilities = FastMCP("공개 시설", streamable_http_path="/facilities/mcp")


@facilities.tool()
def available(page: int = 1) -> dict:
    """누구나 읽을 수 있는 공공시설 목록의 예시 페이지."""
    if page == 1:
        return {"items": [], "state": "partial", "next": 2}
    if page == 2:
        return {"items": [], "state": "complete", "next": None}
    raise ValueError("페이지 범위를 확인하세요.")


if __name__ == "__main__":
    facilities.run(transport="streamable-http")
