from workdesk.core.db import execute, fetch_all
from workdesk.core.llm import write


def daily_report() -> None:
    alerts = fetch_all("select service, level, count(*) as count from alerts where created_at > now() - interval '1 day' group by service, level", ())
    lines = "\n".join(f"{row['service']} {row['level']} {row['count']}건" for row in alerts)
    execute("insert into incident_reports(report_date, body) values (current_date, %s)", (write("어제 장애 현황을 보고서로 정리한다.", lines),))
