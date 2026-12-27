from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict

INSECURE_DEFAULT_SECRET = "dev-only-change-me"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "ZOTO API"
    environment: str = "development"  # development | production | test
    database_url: str = "postgresql+psycopg://zoto:zoto@localhost:5432/zoto"

    secret_key: str = INSECURE_DEFAULT_SECRET
    access_token_expire_minutes: int = 60 * 24 * 7

    # Comma separated list, e.g. "https://zoto.com,https://www.zoto.com"
    cors_origins: str = "http://localhost:3000"

    # First admin account, created by `python -m app.seed`
    admin_email: str = "founder@zoto.com"
    admin_password: str = "ChangeMe!2027"
    admin_name: str = "ZOTO Founder"

    # Optional SMTP for new-lead notifications. If unset, notifications are logged.
    smtp_host: str | None = None
    smtp_port: int = 587
    smtp_user: str | None = None
    smtp_password: str | None = None
    smtp_from: str = "no-reply@zoto.com"
    notify_email: str | None = None

    # Public enquiry abuse protection
    enquiry_rate_limit_per_hour: int = 10

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    if settings.environment == "production" and settings.secret_key == INSECURE_DEFAULT_SECRET:
        raise RuntimeError("SECRET_KEY must be set in production")
    return settings
