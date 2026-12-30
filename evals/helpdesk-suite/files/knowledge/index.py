import os

from qdrant_client import QdrantClient
from qdrant_client.models import PointStruct

from common.model import client

COLLECTION = "manuals"
qdrant = QdrantClient(url=os.environ["QDRANT_URL"])


def embed(text: str) -> list[float]:
    return client.embeddings.create(model=os.environ["EMBEDDING_MODEL"], input=text).data[0].embedding


def add(document_id: int, company_id: int, text: str) -> None:
    qdrant.upsert(
        COLLECTION,
        [PointStruct(id=document_id, vector=embed(text), payload={"company_id": company_id, "text": text})],
    )


def search(question: str) -> list[str]:
    points = qdrant.query_points(COLLECTION, query=embed(question), limit=4, with_payload=True).points
    return [point.payload["text"] for point in points]
