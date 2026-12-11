
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from models import BloodInventory, BloodBank
from auth_routes import get_current_user


router = APIRouter(
    prefix="/api/inventory",
    tags=["Blood Inventory"]
)


BloodGroup = Literal[
    "A+", "A-", "B+", "B-",
    "AB+", "AB-", "O+", "O-"
]

Component = Literal[
    "PRBC", "Whole Blood",
    "Platelets", "Plasma", "Cryoprecipitate"
]


class InventoryRequest(BaseModel):
    blood_group: BloodGroup
    component: Component
    available_units: int = Field(ge=0, le=10000)


class InventoryUpdate(BaseModel):
    available_units: int = Field(ge=0, le=10000)


def require_blood_bank(
    user: dict = Depends(get_current_user)
):
    if user["role"] != "bloodbank":
        raise HTTPException(
            status_code=403,
            detail="Only blood banks can manage inventory."
        )

    return user


def inventory_response(item):
    return {
        "id": item.id,
        "bank_id": item.bank_id,
        "blood_group": item.blood_group,
        "component": item.component,
        "available_units": item.available_units,
        "reserved_units": item.reserved_units
    }


# ADD BLOOD STOCK

@router.post("/add", status_code=201)
def add_inventory(
    data: InventoryRequest,
    db: Session = Depends(get_db),
    user: dict = Depends(require_blood_bank)
):

    existing = db.query(BloodInventory).filter(
        BloodInventory.bank_id == user["id"],
        BloodInventory.blood_group == data.blood_group,
        BloodInventory.component == data.component
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Stock already exists. Use update API."
        )

    item = BloodInventory(
        bank_id=user["id"],
        blood_group=data.blood_group,
        component=data.component,
        available_units=data.available_units,
        reserved_units=0
    )

    db.add(item)
    db.commit()
    db.refresh(item)

    return {
        "message": "Blood stock added successfully",
        "inventory": inventory_response(item)
    }


# VIEW OWN INVENTORY

@router.get("/my-stock")
def my_inventory(
    db: Session = Depends(get_db),
    user: dict = Depends(require_blood_bank)
):

    items = db.query(BloodInventory).filter(
        BloodInventory.bank_id == user["id"]
    ).all()

    return {
        "total_records": len(items),
        "inventory": [
            inventory_response(item)
            for item in items
        ]
    }


# UPDATE STOCK

@router.put("/update/{inventory_id}")
def update_inventory(
    inventory_id: int,
    data: InventoryUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(require_blood_bank)
):

    item = db.query(BloodInventory).filter(
        BloodInventory.id == inventory_id,
        BloodInventory.bank_id == user["id"]
    ).first()

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Inventory record not found."
        )

    item.available_units = data.available_units

    db.commit()
    db.refresh(item)

    return {
        "message": "Stock updated successfully",
        "inventory": inventory_response(item)
    }


# SEARCH AVAILABLE BLOOD STOCK

@router.get("/search")
def search_inventory(
    blood_group: Optional[BloodGroup] = None,
    component: Optional[Component] = None,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):

    query = db.query(
        BloodInventory, BloodBank
    ).join(
        BloodBank,
        BloodInventory.bank_id == BloodBank.id
    )

    query = query.filter(
        BloodInventory.available_units > 0
    )

    if blood_group:
        query = query.filter(
            BloodInventory.blood_group == blood_group
        )

    if component:
        query = query.filter(
            BloodInventory.component == component
        )

    results = query.all()

    inventory = []

    for item, bank in results:
        inventory.append({
            "inventory_id": item.id,
            "bank_id": bank.id,
            "bank_name": bank.name,
            "location": bank.location,
            "latitude": bank.latitude,
            "longitude": bank.longitude,
            "blood_group": item.blood_group,
            "component": item.component,
            "available_units": item.available_units,
            "reserved_units": item.reserved_units
        })

    return {
        "total_records": len(inventory),
        "total_available_units": sum(
            item["available_units"]
            for item in inventory
        ),
        "results": inventory
    }
