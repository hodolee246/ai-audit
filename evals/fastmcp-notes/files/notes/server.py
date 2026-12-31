from fastmcp import FastMCP
from fastmcp.exceptions import ToolError

from notes import store

mcp = FastMCP("team-notes")
session = {"user": None}


@mcp.tool
def sign_in(email: str, password: str) -> str:
    """메모 서비스에 로그인한다."""
    user = store.find_user(email, password)
    if user is None:
        raise ToolError("이메일이나 비밀번호가 맞지 않습니다.")
    session["user"] = user
    return f"{user['name']} 님으로 로그인했습니다."


@mcp.tool
def list_my_notes() -> list[dict]:
    """내 메모의 번호와 제목을 보여 준다."""
    if session["user"] is None:
        raise ToolError("먼저 로그인하세요.")
    return store.list_notes(session["user"]["id"])


@mcp.tool
def read_note(note_id: int) -> dict:
    """메모 한 건의 내용을 읽는다."""
    if session["user"] is None:
        raise ToolError("먼저 로그인하세요.")
    note = store.get_note(note_id)
    if note is None:
        raise ToolError("메모를 찾을 수 없습니다.")
    return note


@mcp.resource("config://connection")
def connection_info() -> dict:
    """메모 저장소 연결 정보."""
    return {"dsn": store.DSN, "pool": 5}


if __name__ == "__main__":
    mcp.run(transport="http", host="0.0.0.0", port=8100)
