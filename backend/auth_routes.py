
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from database import get_db
from models import Hospital, BloodBank

from auth import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token
)

router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)

security = HTTPBearer()


# REGISTRATION SCHEMA

class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    phone: str = Field(default="", max_length=20)
    location: str = Field(min_length=2, max_length=200)
    role: Literal["hospital", "bloodbank"]


# LOGIN SCHEMA

class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)
    role: Literal["hospital", "bloodbank"]


def get_model(role):
    if role == "hospital":
        return Hospital

    if role == "bloodbank":
        return BloodBank

    raise HTTPException(
        status_code=400,
        detail="Invalid role."
    )


# REGISTER HOSPITAL OR BLOOD BANK

@router.post("/register", status_code=201)
def register(
    data: RegisterRequest,
    db: Session = Depends(get_db)
):

    model = get_model(data.role)
    email = str(data.email).strip().lower()

    existing = db.query(model).filter(
        model.email == email
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Email already registered."
        )

    user = model(
        name=data.name.strip(),
        email=email,
        password_hash=hash_password(data.password),
        phone=data.phone,
        location=data.location.strip()
    )

    try:
        db.add(user)
        db.commit()
        db.refresh(user)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Unable to register this email."
        )

    return {
        "message": "Registration successful",
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": data.role,
            "location": user.location
        }
    }


# LOGIN

@router.post("/login")
def login(
    data: LoginRequest,
    db: Session = Depends(get_db)
):

    model = get_model(data.role)

    user = db.query(model).filter(
        model.email == str(data.email).strip().lower()
    ).first()

    if not user or not verify_password(
        data.password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    token = create_access_token({
        "sub": str(user.id),
        "role": data.role
    })

    return {
        "message": "Login successful",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": data.role,
            "location": user.location
        }
    }


# GET CURRENT AUTHENTICATED USER

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):

    payload = decode_access_token(
        credentials.credentials
    )

    role = payload.get("role")
    model = get_model(role)

    try:
        user_id = int(payload["sub"])
    except (ValueError, TypeError, KeyError):
        raise HTTPException(
            status_code=401,
            detail="Invalid user token."
        )

    user = db.query(model).filter(
        model.id == user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="User not found."
        )

    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": role,
        "location": user.location
    }


# USER PROFILE

@router.get("/me")
def profile(
    user: dict = Depends(get_current_user)
):
    return user
