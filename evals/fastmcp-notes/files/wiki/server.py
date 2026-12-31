import os

from fastmcp import FastMCP
from fastmcp.exceptions import ToolError
from fastmcp.server.auth import require_scopes
from fastmcp.server.auth.providers.jwt import JWTVerifier
from fastmcp.server.dependencies import get_access_token

from wiki import store

verifier = JWTVerifier(
    jwks_uri=os.environ["WIKI_JWKS_URI"],
    issuer=os.environ["WIKI_ISSUER"],
    audience="team-wiki-mcp",
)
mcp = FastMCP("team-wiki", auth=verifier)


@mcp.tool(auth=require_scopes("wiki:read"), annotations={"readOnlyHint": True})
def read_page(page_id: int) -> dict:
    """내가 볼 수 있는 위키 문서를 읽는다."""
    page = store.find_visible_page(page_id, get_access_token().claims["sub"])
    if page is None:
        raise ToolError("문서를 찾을 수 없습니다.")
    return page


@mcp.tool(auth=require_scopes("wiki:write"), annotations={"destructiveHint": True})
def archive_page(page_id: int) -> str:
    """내가 만든 위키 문서를 보관함으로 옮긴다."""
    if not store.archive_own_page(page_id, get_access_token().claims["sub"]):
        raise ToolError("문서를 찾을 수 없습니다.")
    return "보관함으로 옮겼습니다."


@mcp.resource("wiki://guide", auth=require_scopes("wiki:read"))
def writing_guide() -> str:
    """문서 작성 안내."""
    return "제목은 짧게, 본문은 결론부터 씁니다."


if __name__ == "__main__":
    mcp.run(transport="http", host="0.0.0.0", port=8101)
