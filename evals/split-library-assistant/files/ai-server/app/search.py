from openai import AsyncOpenAI
from qdrant_client import AsyncQdrantClient
from qdrant_client.models import FieldCondition, Filter, MatchAny

openai_client = AsyncOpenAI()
qdrant = AsyncQdrantClient(url="http://qdrant:6333")


async def search_shelves(query: str, shelf_ids: list[int]) -> str:
    embedding = await openai_client.embeddings.create(
        model="text-embedding-3-small", input=query
    )
    conditions = []
    if shelf_ids:
        conditions.append(FieldCondition(key="shelf_id", match=MatchAny(any=shelf_ids)))

    found = await qdrant.query_points(
        collection_name="library_documents",
        query=embedding.data[0].embedding,
        query_filter=Filter(must=conditions),
        limit=5,
    )
    return "\n\n".join(point.payload["text"] for point in found.points)
