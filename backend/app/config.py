from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    app_name: str = "EcoEye"
    ecoeye_db_url: str = "sqlite+aiosqlite:///./ecoeye.db"
    mpc_api_key: Optional[str] = None
    nasa_earthdata_token: Optional[str] = None
    smtp_host: Optional[str] = None
    smtp_port: int = 587
    smtp_user: Optional[str] = None
    smtp_password: Optional[str] = None
    smtp_from: Optional[str] = None
    alert_email_to: Optional[str] = None
    frontend_origin: str = "http://localhost:5173"
    stac_api: str = "https://earth-search.aws.element84.com/v1"
    stac_collection: str = "sentinel-2-l2a"

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
