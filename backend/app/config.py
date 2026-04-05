from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    database_url: str
    openai_api_key: str
    openai_model: str = "gpt-4o"
    redis_url: str = "redis://localhost:6379"
    sla_default_hours: int = 24
    cors_origins: str = "http://localhost:5173,http://localhost:3000"

    @property
    def async_database_url(self) -> str:
        return self.database_url.replace(
            "postgresql://", "postgresql+asyncpg://"
        ).replace("?sslmode=require", "").replace("&channel_binding=require", "")

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",")]


settings = Settings()
