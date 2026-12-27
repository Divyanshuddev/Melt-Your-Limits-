from datetime import datetime
from uuid import uuid4

from sqlalchemy import DateTime, ForeignKey, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker

from app.config import database_url

url = database_url()
engine = create_engine(url, pool_pre_ping=True)
db = sessionmaker(engine, expire_on_commit=False)


def connect():
    with db() as session:
        yield session


class Base(DeclarativeBase):
    pass


def uid():
    return str(uuid4())


class User(Base):
    __tablename__ = "users"
    id: Mapped[str] = mapped_column(primary_key=True, default=uid)
    email: Mapped[str] = mapped_column(unique=True)
    password: Mapped[str]


class Record:
    id: Mapped[str] = mapped_column(primary_key=True, default=uid)
    owner: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    date: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class Melt(Record, Base):
    __tablename__ = "sessions"
    mode: Mapped[int]
    env: Mapped[int]
    seconds: Mapped[int]


class Commitment(Record, Base):
    __tablename__ = "commitments"
    title: Mapped[str]
    done: Mapped[bool]


class Login(Base):
    __tablename__ = "logins"
    id: Mapped[str] = mapped_column(primary_key=True, default=uid)
    owner: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    expires: Mapped[int]
