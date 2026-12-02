from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: str = "development"
    database_url: str = "sqlite:///./scar_os.db"
    session_secret: str = "local-development-secret-change-before-deploying"
    session_ttl_hours: int = 8
    cookie_secure: bool = False
    cookie_name: str = "scar_session"
    upload_dir: str = "./var/uploads"
    max_upload_bytes: int = 104_857_600
    login_attempt_limit: int = 5
    login_window_minutes: int = 15
    trusted_hosts: list[str] = ["localhost", "127.0.0.1", "api", "testserver"]
    openai_api_key: str | None = None
    openai_model: str = "gpt-6.2-astra"
    n8n_base_url: str | None = None
    n8n_webhook_secret: str | None = None

    @field_validator("session_secret")
    @classmethod
    def require_strong_production_secret(cls, value: str, info):
        if info.data.get("app_env") == "production" and len(value) < 32:
            raise ValueError("SESSION_SECRET must contain at least 32 characters in production")
        if (
            info.data.get("app_env") == "production"
            and value == "local-development-secret-change-before-deploying"
        ):
            raise ValueError("Set a unique SESSION_SECRET before production deployment")
        return value

    @field_validator("database_url")
    @classmethod
    def require_postgres_in_production(cls, value: str, info):
        if info.data.get("app_env") == "production" and not value.startswith(("postgresql://", "postgresql+psycopg://")):
            raise ValueError("DATABASE_URL must use PostgreSQL in production")
        return value

    @field_validator("trusted_hosts")
    @classmethod
    def require_explicit_trusted_hosts_in_production(cls, value: list[str], info):
        if info.data.get("app_env") == "production":
            unsafe = {"localhost", "127.0.0.1", "testserver", "*"}
            if not value or unsafe.intersection(value):
                raise ValueError("TRUSTED_HOSTS must contain explicit production hostnames")
        return value

    @field_validator("upload_dir")
    @classmethod
    def require_private_upload_dir_in_production(cls, value: str, info):
        if info.data.get("app_env") == "production" and value.startswith("."):
            raise ValueError("UPLOAD_DIR must not use relative local storage in production")
        return value

    @field_validator("cookie_secure")
    @classmethod
    def require_secure_cookie_in_production(cls, value: bool, info):
        if info.data.get("app_env") == "production" and not value:
            raise ValueError("COOKIE_SECURE must be true in production")
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
