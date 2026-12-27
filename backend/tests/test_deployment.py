import pytest

from app.config import database_url, frontend_origins


def test_local_defaults(monkeypatch):
    for name in ("RENDER", "DATABASE_URL", "FRONTEND_URL"):
        monkeypatch.delenv(name, raising=False)
    assert database_url() == "sqlite:///./melt.db"
    assert "http://localhost:3000" in frontend_origins()


def test_render_database(monkeypatch):
    monkeypatch.setenv("RENDER", "true")
    for value in ("", "sqlite:///./melt.db"):
        monkeypatch.setenv("DATABASE_URL", value)
        with pytest.raises(RuntimeError, match="DATABASE_URL"):
            database_url()
    for scheme in ("postgres", "postgresql", "postgresql+psycopg"):
        monkeypatch.setenv("DATABASE_URL", f"{scheme}://db/melt?sslmode=require")
        assert database_url() == "postgresql+psycopg://db/melt?sslmode=require"


def test_vercel_origins(monkeypatch):
    monkeypatch.setenv("RENDER", "true")
    for origin in (
        "",
        "*",
        "https://*.vercel.app",
        "http://example.org",
        "https://example.org/api",
    ):
        monkeypatch.setenv("FRONTEND_URL", origin)
        with pytest.raises(RuntimeError, match="FRONTEND_URL"):
            frontend_origins()
    monkeypatch.setenv("FRONTEND_URL", "https://demo.vercel.app/, https://example.org")
    assert frontend_origins() == ["https://demo.vercel.app", "https://example.org"]
