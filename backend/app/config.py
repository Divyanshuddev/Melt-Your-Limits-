"""Shared deployment checks for Alembic and FastAPI."""

import os

from pydantic import HttpUrl, ValidationError


def database_url() -> str:
    raw = os.getenv("DATABASE_URL", "").strip()
    if raw.startswith(("postgres://", "postgresql://")):
        raw = "postgresql+psycopg://" + raw.split("://", 1)[1]
    if os.getenv("RENDER") == "true" and not raw.startswith("postgresql+psycopg://"):
        raise RuntimeError(
            "Set DATABASE_URL to a PostgreSQL connection string on Render"
        )
    return raw or "sqlite:///./melt.db"


def frontend_origins() -> list[str]:
    hosted = os.getenv("RENDER") == "true"
    default = "" if hosted else "http://localhost:3000,http://127.0.0.1:3000"
    origins = []
    for entry in os.getenv("FRONTEND_URL", default).split(","):
        if not entry.strip():
            continue
        try:
            url = HttpUrl(entry.strip())
        except ValidationError:
            raise RuntimeError("Invalid origin in FRONTEND_URL") from None
        if (
            url.username
            or url.password
            or url.query
            or url.fragment
            or url.path != "/"
            or "*" in url.host
            or (hosted and url.scheme != "https")
        ):
            raise RuntimeError("Use exact HTTPS origins without paths in FRONTEND_URL")
        origins.append(str(url).rstrip("/"))
    if not origins:
        raise RuntimeError("Set FRONTEND_URL to the Vercel site origin")
    return origins
