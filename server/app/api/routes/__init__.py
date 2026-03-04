from app.api.routes.ad import router as ad_router
from app.api.routes.auth import router as auth_router
from app.api.routes.assets import router as assets_router
from app.api.routes.admin_dashboard import router as admin_dashboard_router
from app.api.routes.health import router as health_router
from app.api.routes.kb_articles import router as kb_articles_router
from app.api.routes.on_call_shifts import router as on_call_shifts_router
from app.api.routes.satisfaction import router as satisfaction_router
from app.api.routes.sla_policies import router as sla_policies_router
from app.api.routes.teams import router as teams_router
from app.api.routes.tickets import router as tickets_router
from app.api.routes.users import router as users_router

__all__ = [
    "ad_router",
    "auth_router",
    "assets_router",
    "admin_dashboard_router",
    "health_router",
    "kb_articles_router",
    "on_call_shifts_router",
    "satisfaction_router",
    "sla_policies_router",
    "teams_router",
    "tickets_router",
    "users_router",
]
