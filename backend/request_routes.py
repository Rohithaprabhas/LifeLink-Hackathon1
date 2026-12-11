
from uuid import uuid4
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from models import EmergencyRequest
from auth_routes import get_current_user
from inventory_routes import BloodGroup, Component


router = APIRouter(
    prefix="/api/requests",
    tags=["Emergency Requests"]
)


class EmergencyRequestCreate(BaseModel):
    blood_group: BloodGroup
    component: Component
    required_units: int = Field(ge=1, le=1000)
    urgency: Literal["Critical", "High", "Medium", "Low"]
    location: str = Field(min_length=2, max_length=200)


def require_hospital(
    user: dict = Depends(get_current_user)
):
    if user["role"] != "hospital":
        raise HTTPException(
            status_code=403,
            detail="Only hospitals can create emergency requests."
        )

    return user


def request_response(item):
    return {
        "id": item.id,
        "hospital_id": item.hospital_id,
        "blood_group": item.blood_group,
        "component": item.component,
        "required_units": item.required_units,
        "urgency": item.urgency,
        "location": item.location,
        "status": item.status,
        "created_at": item.created_at
    }


# CREATE EMERGENCY REQUEST

@router.post("/create", status_code=201)
def create_request(
    data: EmergencyRequestCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(require_hospital)
):

    request_id = "LL-" + uuid4().hex.upper()

    item = EmergencyRequest(
        id=request_id,
        hospital_id=user["id"],
        blood_group=data.blood_group,
        component=data.component,
        required_units=data.required_units,
        urgency=data.urgency,
        location=data.location,
        status="Pending"
    )

    db.add(item)
    db.commit()
    db.refresh(item)

    return {
        "message": "Emergency request created successfully",
        "request": request_response(item)
    }


# VIEW HOSPITAL REQUESTS

@router.get("/my-requests")
def my_requests(
    db: Session = Depends(get_db),
    user: dict = Depends(require_hospital)
):

    items = db.query(EmergencyRequest).filter(
        EmergencyRequest.hospital_id == user["id"]
    ).order_by(
        EmergencyRequest.created_at.desc()
    ).all()

    return {
        "total_requests": len(items),
        "requests": [
            request_response(item)
            for item in items
        ]
    }


# VIEW SINGLE REQUEST

@router.get("/{request_id}")
def get_request(
    request_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(require_hospital)
):

    item = db.query(EmergencyRequest).filter(
        EmergencyRequest.id == request_id,
        EmergencyRequest.hospital_id == user["id"]
    ).first()

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Emergency request not found."
        )

    return request_response(item)
