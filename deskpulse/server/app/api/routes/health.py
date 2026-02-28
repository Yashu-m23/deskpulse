from fastapi import APIRouter, status
from fastapi.responses import JSONResponse

from app.services.health import get_health_status

router = APIRouter(tags=["health"])


@router.get("/health")
async def healthcheck() -> JSONResponse:
    payload = get_health_status()
    status_code = (
        status.HTTP_200_OK if payload["status"] == "ok" else status.HTTP_503_SERVICE_UNAVAILABLE
    )
    return JSONResponse(content=payload, status_code=status_code)
