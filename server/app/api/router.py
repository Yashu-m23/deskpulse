from fastapi import APIRouter

from app.api.routes import health_router, tickets_router

api_router = APIRouter()
api_router.include_router(health_router)
api_router.include_router(tickets_router)
