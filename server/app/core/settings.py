import json
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    env: str = "development"
    app_name: str = "backend-app"
    app_version: str = "0.1.0"
    app_secret_key: str = "change-me"
    database_url: str = "sqlite:///./local.db"
    cors_origins: str = "http://localhost:5173,http://localhost:5174"
    mock_ad_base_url: str = "http://localhost:8001"
    temporal_enabled: bool = True
    temporal_address: str = "localhost:7233"
    temporal_namespace: str = "default"
    temporal_task_queue: str = "deskpulse"
    email_enabled: bool = False
    smtp_host: str = "localhost"
    smtp_port: int = 1025
    smtp_from: str = "no-reply@deskpulse.local"
    smtp_timeout_seconds: int = 10
    department_routing_map: str = ""
    ad_sync_shared_secret: str = ""

    @property
    def department_routing_map_dict(self) -> dict[str, str]:
        raw = self.department_routing_map.strip()
        if not raw:
            return {}
        if raw.startswith("{"):
            parsed = json.loads(raw)
            return {
                str(key).strip().lower(): str(value).strip()
                for key, value in parsed.items()
                if str(key).strip() and str(value).strip()
            }
        entries: dict[str, str] = {}
        for part in raw.split(","):
            if ":" not in part:
                continue
            key, value = part.split(":", 1)
            key = key.strip().lower()
            value = value.strip()
            if key and value:
                entries[key] = value
        return entries

    @property
    def cors_origins_list(self) -> list[str]:
        raw = self.cors_origins.strip()
        if not raw:
            return []

        # Accept JSON array for production env managers and CSV for local .env files.
        if raw.startswith("["):
            parsed = json.loads(raw)
            return [str(origin).strip() for origin in parsed if str(origin).strip()]

        return [origin.strip() for origin in raw.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
