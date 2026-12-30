from fastapi import Depends, FastAPI
from fastapi_mcp import AuthConfig, FastApiMCP

from app.auth import verify_token
from app.routers import library, members, notices, parking, sports
from app.services import SERVICES

app = FastAPI(title="city-services")
for module in (notices, parking, library, sports, members):
    app.include_router(module.router)

FastApiMCP(
    app,
    name="city-notices",
    include_tags=["notices"],
    auth_config=AuthConfig(dependencies=[Depends(verify_token)]),
).mount_http(app, mount_path="/mcp")

for name, service in SERVICES.items():
    FastApiMCP(
        app,
        name=f"city-{name}",
        description=service.title,
        include_tags=[service.tag],
        auth_config=AuthConfig(dependencies=[Depends(verify_token)]),
    ).mount_http(app, mount_path=service.path)
