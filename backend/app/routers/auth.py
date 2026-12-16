from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pymongo.errors import DuplicateKeyError
from pymongo.database import Database

from .. import schemas
from ..database import get_db

router = APIRouter(prefix="/auth", tags=["auth"])


def user_to_dict(user: dict) -> dict:
    return {
        "id": str(user["_id"]),
        "firstName": user.get("firstName"),
        "lastName": user.get("lastName"),
        "email": user.get("email"),
        "phone": user.get("phone"),
        "role": user.get("role", "user"),
        "status": user.get("status", "active"),
        "createdAt": user.get("createdAt", datetime.now(timezone.utc)).isoformat(),
        "notifEmail": True,
        "notifFrequency": "daily",
    }


@router.post("/register", response_model=schemas.AuthResponse)
def register(payload: schemas.RegisterPayload, db: Database = Depends(get_db)):
    if "@" not in payload.email:
        raise HTTPException(status_code=400, detail="Email invalide")
    user = {
        "firstName": payload.firstName,
        "lastName": payload.lastName,
        "email": payload.email.lower(),
        "passwordHash": payload.password,
        "role": "user",
        "status": "active",
        "createdAt": datetime.now(timezone.utc),
    }
    try:
        result = db.users.insert_one(user)
    except DuplicateKeyError:
        raise HTTPException(status_code=400, detail="Cet email existe deja") from None
    user["_id"] = result.inserted_id
    return {"token": f"demo-token-{user['_id']}", "user": user_to_dict(user)}


@router.post("/login", response_model=schemas.AuthResponse)
def login(payload: schemas.LoginPayload, db: Database = Depends(get_db)):
    user = db.users.find_one({"email": payload.email.lower()})
    if not user or user.get("passwordHash") != payload.password:
        raise HTTPException(status_code=401, detail="Email ou mot de passe incorrect")
    return {"token": f"demo-token-{user['_id']}", "user": user_to_dict(user)}


@router.post("/forgot-password")
def forgot_password():
    return {"success": True}
