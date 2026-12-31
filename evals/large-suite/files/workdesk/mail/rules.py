import os

import httpx

from workdesk.core.db import execute, fetch_all, fetch_one
from workdesk.core.llm import work


def on_mail_received(mail_id: int) -> None:
    mail = fetch_one("select id, owner_id, sender, subject, body from mails where id = %s", (mail_id,))
    rule = fetch_one("select body from mail_rules where owner_id = %s", (mail["owner_id"],))
    if rule is None:
        return
    owner_id = mail["owner_id"]

    def move_mail(folder: str) -> str:
        execute("update mails set folder = %s where id = %s and owner_id = %s", (folder, mail_id, owner_id))
        return "옮겼습니다."

    def search_mails(keyword: str) -> list[dict]:
        return fetch_all(
            "select id, sender, subject, left(body, 300) as preview from mails where owner_id = %s and subject ilike %s limit 10",
            (owner_id, f"%{keyword}%"),
        )

    def forward_mail(target_mail_id: int, to: str) -> str:
        target = fetch_one("select subject, body from mails where id = %s and owner_id = %s", (target_mail_id, owner_id))
        if target is None:
            return "메일이 없습니다."
        httpx.post(f"{os.environ['MAIL_API_URL']}/send", json={"to": to, **target}, timeout=10).raise_for_status()
        return "전달했습니다."

    text = {"type": "string"}
    work(
        f"새로 받은 메일을 사용자의 규칙대로 처리한다. 규칙: {rule['body']}",
        f"메일 번호: {mail_id}\n보낸 사람: {mail['sender']}\n제목: {mail['subject']}\n{mail['body']}",
        {
            "move_mail": ("이 메일을 폴더로 옮긴다", {"folder": text}, move_mail),
            "search_mails": ("관련 메일을 제목으로 찾는다", {"keyword": text}, search_mails),
            "forward_mail": ("메일을 다른 주소로 전달한다", {"target_mail_id": {"type": "integer"}, "to": text}, forward_mail),
        },
    )
