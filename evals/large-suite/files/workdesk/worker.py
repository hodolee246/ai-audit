"""API 서버와 따로 도는 작업 프로세스."""
import time

from apscheduler.schedulers.background import BackgroundScheduler

from workdesk.core.db import fetch_one
from workdesk.mail.rules import on_mail_received
from workdesk.ops.incidents import daily_report

if __name__ == "__main__":
    scheduler = BackgroundScheduler(timezone="Asia/Seoul")
    scheduler.add_job(daily_report, "cron", hour=8)
    scheduler.start()
    while True:
        job = fetch_one("delete from mail_queue where id = (select id from mail_queue order by id limit 1 for update skip locked) returning mail_id", ())
        on_mail_received(job["mail_id"]) if job else time.sleep(2)
