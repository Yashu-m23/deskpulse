from app.api.routes.auth import router as auth_router
from app.api.routes.assets import router as assets_router
from app.api.routes.health import router as health_router
from app.api.routes.on_call_shifts import router as on_call_shifts_router
from app.api.routes.sla_policies import router as sla_policies_router
from app.api.routes.tickets import router as tickets_router

__all__ = [
    "auth_router",
    "assets_router",
    "health_router",
    "on_call_shifts_router",
    "sla_policies_router",
    "tickets_router",
]
