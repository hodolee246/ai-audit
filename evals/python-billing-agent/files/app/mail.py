import os

import httpx

client = httpx.Client(base_url=os.environ["MAIL_API_URL"], timeout=10)


def recent_messages(customer_id: str, limit: int) -> list[dict]:
    response = client.get(f"/accounts/{customer_id}/messages", params={"limit": limit})
    response.raise_for_status()
    return response.json()


def send(sender_id: str, to: str, subject: str, body: str) -> None:
    client.post(
        f"/accounts/{sender_id}/send",
        json={"to": to, "subject": subject, "body": body},
    ).raise_for_status()
