from urllib.parse import urlparse

from langchain_core.tools import BaseTool
from langchain_mcp_adapters.client import MultiServerMCPClient


async def load_connector_tools(urls: list[str]) -> list[BaseTool]:
    servers = {}
    for index, url in enumerate(urls):
        if urlparse(url).scheme not in ("http", "https"):
            continue
        servers[f"connector-{index}"] = {"transport": "streamable_http", "url": url}
    if not servers:
        return []
    return await MultiServerMCPClient(servers).get_tools()
