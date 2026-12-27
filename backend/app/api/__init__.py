from datetime import UTC
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from slowapi.util import get_remote_address
from sqlalchemy import delete, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import schemas as s
from app.config import frontend_origins
from app.models import Commitment, Login, Melt, User, connect
from app.services.auth import current, identify, issue, passwords

app = FastAPI()
limiter = Limiter(key_func=get_remote_address, default_limits=["100/minute"])
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=frontend_origins(),
    allow_methods=["GET", "POST", "DELETE", "PATCH"],
    allow_headers=["Authorization", "Content-Type"],
)
DB = Annotated[Session, Depends(connect)]
Me = Annotated[User, Depends(current)]


@app.post("/api/auth/register")
@limiter.limit("6/minute")
def register(request: Request, data: s.Auth, db: DB):
    user = User(email=data.email.lower(), password=passwords.hash(data.password))
    db.add(user)
    try:
        return issue(user, db)
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Email unavailable")


@app.post("/api/auth/login")
@limiter.limit("10/minute")
def login(request: Request, data: s.Auth, db: DB):
    user = db.scalar(select(User).where(User.email == data.email.lower()))
    if not user or not passwords.verify(data.password, user.password):
        raise HTTPException(401, "Invalid credentials")
    return issue(user, db)


@app.post("/api/auth/refresh")
def refresh(data: s.Refresh, db: DB):
    return issue(identify(data.refresh_token, "refresh", db), db)


@app.get("/api/users/me")
def me(user: Me):
    return {"email": user.email, "id": user.id}


@app.delete("/api/users/me")
def remove(user: Me, db: DB):
    for model in [Melt, Commitment, Login]:
        db.execute(delete(model).where(model.owner == user.id))
    db.delete(user)
    db.commit()
    return {"ok": True}


def output(row):
    fields = s.Session if isinstance(row, Melt) else s.Action
    values = {k: getattr(row, k) for k in fields.model_fields}
    if not row.date.tzinfo:
        values["date"] = row.date.replace(tzinfo=UTC)
    return dict(id=row.id, **values)


def create(model, data, user, db):
    item = model(
        owner=user.id,
        **{**data.model_dump(), "date": data.date.astimezone(UTC)},
    )
    db.add(item)
    db.commit()
    return output(item)


def owned(model, id, user, db):
    row = db.get(model, id)
    if not row or row.owner != user.id:
        raise HTTPException(404, "Record not found")
    return row


def rows(model, user, db):
    return [
        output(r)
        for r in db.scalars(
            select(model).where(model.owner == user.id).order_by(model.date.desc())
        )
    ]


@app.post("/api/sessions")
def add_session(data: s.Session, user: Me, db: DB):
    return create(Melt, data, user, db)


@app.get("/api/sessions")
def sessions(user: Me, db: DB):
    return rows(Melt, user, db)


@app.patch("/api/sessions/{id}")
def update(id: str, data: s.Time, user: Me, db: DB):
    row = owned(Melt, id, user, db)
    row.seconds = data.seconds
    db.commit()
    return output(row)


@app.delete("/api/sessions/{id}")
def discard(id: str, user: Me, db: DB):
    db.delete(owned(Melt, id, user, db))
    db.commit()
    return {"ok": True}


@app.post("/api/commitments")
def add_action(data: s.Action, user: Me, db: DB):
    return create(Commitment, data, user, db)


@app.get("/api/commitments")
def commitments(user: Me, db: DB):
    return rows(Commitment, user, db)


@app.patch("/api/commitments/{id}")
def done(id: str, data: s.Status, user: Me, db: DB):
    row = owned(Commitment, id, user, db)
    row.done = data.done
    db.commit()
    return output(row)


@app.get("/api/stats")
def stats(user: Me, db: DB):
    items = sessions(user, db)
    return {
        "count": len(items),
        "focus_seconds": sum(i["seconds"] for i in items if i["mode"] == 1),
        "completed": sum(i["done"] for i in commitments(user, db)),
    }


@app.get("/api/environments")
def environments():
    return [
        "Midnight Void",
        "Arctic Silence",
        "Golden Sunrise",
        "Rainy Window",
        "Fireplace",
        "Cosmic Silence",
    ]


@app.post("/api/motivation/generate")
def motivate(data: s.Progress):
    return {
        "message": [
            "Every change begins with a decision.",
            "You are more capable than your doubts suggest.",
            "Progress matters more than perfection.",
            "Your past does not define your future.",
            "Now take the first step.",
        ][data.progress // 25]
    }


@app.get("/api/health")
def health(db: DB):
    db.execute(text("SELECT 1"))
    return {"ok": True}
