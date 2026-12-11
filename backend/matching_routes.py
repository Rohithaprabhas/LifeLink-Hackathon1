
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import (
    EmergencyRequest,
    BloodInventory,
    BloodBank
)
from request_routes import require_hospital


router = APIRouter(
    prefix="/api/matching",
    tags=["Intelligent Matching"]
)


@router.get("/{request_id}")
def find_matches(
    request_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(require_hospital)
):

    request = db.query(EmergencyRequest).filter(
        EmergencyRequest.id == request_id,
        EmergencyRequest.hospital_id == user["id"]
    ).first()

    if not request:
        raise HTTPException(
            status_code=404,
            detail="Emergency request not found."
        )

    # Find matching blood stock

    candidates = db.query(
        BloodInventory, BloodBank
    ).join(
        BloodBank,
        BloodInventory.bank_id == BloodBank.id
    ).filter(
        BloodInventory.blood_group == request.blood_group,
        BloodInventory.component == request.component,
        BloodInventory.available_units > 0
    ).all()

    # Prioritize same locality and larger stock

    candidates.sort(
        key=lambda row: (
            (row[1].location or "").strip().lower()
            != (request.location or "").strip().lower(),
            -row[0].available_units,
            row[0].id
        )
    )

    remaining_units = request.required_units

    allocation_plan = []

    # Greedy multi-source allocation

    for inventory, bank in candidates:

        if remaining_units <= 0:
            break

        allocated_units = min(
            inventory.available_units,
            remaining_units
        )

        same_location = (
            (bank.location or "").strip().lower()
            == (request.location or "").strip().lower()
        )

        allocation_plan.append({
            "inventory_id": inventory.id,
            "bank_id": bank.id,
            "bank_name": bank.name,
            "location": bank.location,
            "blood_group": inventory.blood_group,
            "component": inventory.component,
            "available_units": inventory.available_units,
            "proposed_units": allocated_units,
            "reason": (
                "Exact blood group and component match; "
                + (
                    "same locality."
                    if same_location
                    else "alternative locality."
                )
            )
        })

        remaining_units -= allocated_units

    matched_units = (
        request.required_units - remaining_units
    )

    fulfillment = round(
        matched_units / request.required_units * 100,
        2
    )

    if remaining_units == 0:
        status = "Full Match"

    elif matched_units > 0:
        status = "Partial Match"

    else:
        status = "No Match"

    return {
        "request_id": request.id,
        "blood_group": request.blood_group,
        "component": request.component,
        "urgency": request.urgency,
        "required_units": request.required_units,
        "matched_units": matched_units,
        "remaining_units": remaining_units,
        "fulfillment_percentage": fulfillment,
        "matching_status": status,
        "sources_required": len(
            set(
                item["bank_id"]
                for item in allocation_plan
            )
        ),
        "algorithm": "Greedy Multi-source Allocation",
        "allocation_plan": allocation_plan,
        "reservation_status": "Not reserved"
    }
