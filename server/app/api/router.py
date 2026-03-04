from fastapi import APIRouter

from app.api.routes import (
    ad_router,
    auth_router,
    assets_router,
    admin_dashboard_router,
    health_router,
    kb_articles_router,
    on_call_shifts_router,
    satisfaction_router,
    sla_policies_router,
    teams_router,
    tickets_router,
    users_router,
)

api_router = APIRouter()
api_router.include_router(ad_router)
api_router.include_router(auth_router)
api_router.include_router(assets_router)
api_router.include_router(admin_dashboard_router)
api_router.include_router(health_router)
api_router.include_router(kb_articles_router)
api_router.include_router(on_call_shifts_router)
api_router.include_router(satisfaction_router)
api_router.include_router(sla_policies_router)
api_router.include_router(teams_router)
api_router.include_router(tickets_router)
api_router.include_router(users_router)
