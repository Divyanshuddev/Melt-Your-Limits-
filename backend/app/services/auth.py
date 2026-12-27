import os
import secrets
import time
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pwdlib import PasswordHash
from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.models import Login, User, connect, url

passwords = PasswordHash.recommended()
key = os.getenv("JWT_SECRET")
if not key and url.startswith("postgres"):
    raise RuntimeError("Set JWT_SECRET")
key = key or secrets.token_hex(48)
if len(key) < 32:
    raise RuntimeError("Use a secret with at least 32 characters")


def issue(user, db):
    db.flush()
    db.execute(
        delete(Login).where(Login.owner == user.id, Login.expires <= int(time.time()))
    )
    login = Login(owner=user.id, expires=int(time.time()) + 604800)
    db.add(login)
    db.commit()

    def encode(kind, ttl):
        return jwt.encode(
            {
                "sub": user.id,
                "kind": kind,
                "exp": int(time.time()) + ttl,
                "jti": login.id,
            },
            key,
            algorithm="HS256",
        )

    return {
        "access_token": encode("access", 1800),
        "refresh_token": encode("refresh", 604800),
        "email": user.email,
    }


def identify(token, kind, db):
    try:
        info = jwt.decode(
            token,
            key,
            algorithms=["HS256"],
            options={"require": ["exp", "sub", "jti", "kind"]},
        )
        user = db.get(User, info["sub"])
        if user and info["kind"] == kind:
            if kind == "refresh":
                # Consume this device's refresh grant only once, including under concurrent requests.
                used = db.execute(
                    delete(Login).where(Login.id == info["jti"], Login.owner == user.id)
                )
                if used.rowcount == 1:
                    return user
            else:
                login = db.get(Login, info["jti"])
                if login and login.owner == user.id:
                    return user
    except jwt.InvalidTokenError:
        pass
    raise HTTPException(401, "Invalid or expired token")


def current(
    auth: Annotated[HTTPAuthorizationCredentials, Depends(HTTPBearer())],
    db: Annotated[Session, Depends(connect)],
):
    return identify(auth.credentials, "access", db)
