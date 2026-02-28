from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.settings import get_settings
from app.db.session import engine


def get_health_status() -> dict[str, str]:
    settings = get_settings()
    status = "ok"
    db_status = "ok"

    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except SQLAlchemyError:
        status = "degraded"
        db_status = "error"

    return {
        "status": status,
        "environment": settings.env,
        "service": settings.app_name,
        "version": settings.app_version,
        "database": db_status,
    }
