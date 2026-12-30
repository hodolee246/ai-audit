from langchain_core.messages import HumanMessage, SystemMessage
from langchain_core.tools import tool
from langchain_openai import ChatOpenAI
from langgraph.graph import START, MessagesState, StateGraph
from langgraph.prebuilt import ToolNode, tools_condition

from app.connectors import load_connector_tools
from app.search import search_shelves

llm = ChatOpenAI(model="gpt-5.4-mini")


async def run_chat(question: str, shelf_ids: list[int], connector_urls: list[str]) -> str:
    @tool
    async def search_books(query: str) -> str:
        """구독한 서가의 자료를 검색한다."""
        return await search_shelves(query, shelf_ids)

    tools = [search_books, *await load_connector_tools(connector_urls)]
    model = llm.bind_tools(tools)

    async def call_model(state: MessagesState) -> dict:
        return {"messages": [await model.ainvoke(state["messages"])]}

    builder = StateGraph(MessagesState)
    builder.add_node("model", call_model)
    builder.add_node("tools", ToolNode(tools))
    builder.add_edge(START, "model")
    builder.add_conditional_edges("model", tools_condition)
    builder.add_edge("tools", "model")

    result = await builder.compile().ainvoke(
        {
            "messages": [
                SystemMessage("도서관 자료를 찾아 답하는 도우미입니다."),
                HumanMessage(question),
            ]
        },
        config={"recursion_limit": 12},
    )
    return result["messages"][-1].content
