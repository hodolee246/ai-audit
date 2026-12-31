from fastapi import FastAPI

from workdesk.hr import leave, payroll
from workdesk.mail import inbox
from workdesk.ops import metrics
from workdesk.sales import contracts, notes, quotes

app = FastAPI(title="workdesk")
for module in (inbox, leave, payroll, quotes, notes, contracts, metrics):
    app.include_router(module.router)
