from pydantic import AwareDatetime, BaseModel, ConfigDict, EmailStr, Field


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Auth(Input):
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)


class Refresh(Input):
    refresh_token: str = Field(max_length=1024)


class Time(Input):
    seconds: int = Field(ge=0, le=86400)


class Session(Time):
    date: AwareDatetime
    env: int = Field(ge=0, le=5)
    mode: int = Field(ge=0, le=3)


class Status(Input):
    done: bool


class Action(Status):
    date: AwareDatetime
    title: str = Field(min_length=1, max_length=180, pattern=r"\S")


class Progress(Input):
    progress: int = Field(ge=0, le=100)
