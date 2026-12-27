import os
from tempfile import TemporaryDirectory

from fastapi.testclient import TestClient

directory = TemporaryDirectory()
os.environ["DATABASE_URL"] = os.getenv(
    "TEST_DATABASE_URL", f"sqlite:///{directory.name}/test.db"
)
from app.api import app
from app.models import Base, engine

Base.metadata.create_all(engine)
c = TestClient(app, base_url="http://test/api/")


def test_account():
    data = {"email": "sample@example.org", "password": "test account credentials"}
    assert c.get("health").is_success
    assert c.get("sessions").status_code in [401, 403]
    assert c.post("auth/register", json=data).is_success
    assert c.post("auth/register", json=data).status_code == 409
    tokens = c.post("auth/login", json=data).json()
    device = c.post("auth/login", json=data).json()
    refresh = {"refresh_token": tokens["refresh_token"]}
    tokens = c.post("auth/refresh", json=refresh).json()
    assert c.post("auth/refresh", json=refresh).status_code == 401
    headers = {"Authorization": "Bearer " + tokens["access_token"]}
    c.headers.update(headers)
    assert c.get(
        "users/me", headers={"Authorization": "Bearer " + device["access_token"]}
    ).is_success
    assert c.get("users/me").json()["email"] == data["email"]
    date = "2026-12-26T00:00:00Z"
    item = {"date": date, "mode": 1, "env": 2, "seconds": 60}
    assert c.post("sessions", json=dict(**item, thought="private")).status_code == 422
    session = c.post("sessions", json=item).json()["id"]
    path = "sessions/" + session
    assert len(c.get("sessions").json()) == 1
    assert c.patch(path, json={"seconds": 70}).is_success
    other = c.post("auth/register", json={**data, "email": "other@example.org"}).json()
    assert (
        c.delete(
            path, headers={"Authorization": "Bearer " + other["access_token"]}
        ).status_code
        == 404
    )
    action = c.post(
        "commitments", json={"date": date, "title": "start", "done": False}
    ).json()
    assert c.patch("commitments/" + action["id"], json={"done": True}).is_success
    assert c.get("commitments").json()[0]["done"]
    assert c.get("stats").json() == {"count": 1, "focus_seconds": 70, "completed": 1}
    assert c.delete(path).is_success
    assert len(c.get("environments").json()) == 6
    assert c.post("motivation/generate", json={"progress": 100}).is_success
    assert c.delete("users/me").is_success
    assert c.get("users/me").status_code == 401


def test_auth_rate_limit():
    statuses = [
        c.post(
            "auth/login",
            json={"email": "missing@example.org", "password": "not a valid login"},
        ).status_code
        for _ in range(11)
    ]
    assert 401 in statuses and statuses[-1] == 429


def test_message_bounds():
    for progress in (0, 25, 50, 75, 100):
        response = c.post("motivation/generate", json={"progress": progress})
        assert response.is_success and response.json()["message"]
    for progress in (-1, 101):
        assert (
            c.post("motivation/generate", json={"progress": progress}).status_code
            == 422
        )
