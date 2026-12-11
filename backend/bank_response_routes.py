
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import update
from sqlalchemy.orm import Session

from database import get_db

from models import (
    Allocation,
    BloodInventory,
    EmergencyRequest,
    Hospital
)

from inventory_routes import require_blood_bank
from reallocation_service import auto_reallocate


router = APIRouter(
    prefix="/api/bank-responses",
    tags=["Blood Bank Responses"]
)


class AllocationDecision(BaseModel):
    decision: Literal["Accepted", "Rejected"]


# VIEW INCOMING REQUESTS

@router.get("/incoming")
def incoming_requests(
    db: Session = Depends(get_db),
    user: dict = Depends(require_blood_bank)
):

    results = db.query(
        Allocation,
        BloodInventory,
        EmergencyRequest,
        Hospital
    ).join(
        BloodInventory,
        Allocation.inventory_id == BloodInventory.id
    ).join(
        EmergencyRequest,
        Allocation.request_id == EmergencyRequest.id
    ).join(
        Hospital,
        EmergencyRequest.hospital_id == Hospital.id
    ).filter(
        BloodInventory.bank_id == user["id"]
    ).all()

    requests = []

    for allocation, inventory, request, hospital in results:

        requests.append({
            "allocation_id": allocation.id,
            "request_id": request.id,
            "hospital_name": hospital.name,
            "blood_group": inventory.blood_group,
            "component": inventory.component,
            "allocated_units": allocation.allocated_units,
            "urgency": request.urgency,
            "location": request.location,
            "status": allocation.status
        })

    priority = {
        "Critical": 0,
        "High": 1,
        "Medium": 2,
        "Low": 3
    }

    requests.sort(
        key=lambda item: (
            item["status"] != "Pending",
            priority.get(item["urgency"], 4),
            item["allocation_id"]
        )
    )

    return {
        "total_requests": len(requests),
        "pending_requests": sum(
            item["status"] == "Pending"
            for item in requests
        ),
        "requests": requests
    }


# ACCEPT OR REJECT WITH AUTOMATIC REALLOCATION

@router.post("/respond/{allocation_id}")
def respond_to_request(
    allocation_id: int,
    data: AllocationDecision,
    db: Session = Depends(get_db),
    user: dict = Depends(require_blood_bank)
):

    try:

        # Verify allocation ownership

        result = db.query(
            Allocation,
            BloodInventory
        ).join(
            BloodInventory,
            Allocation.inventory_id == BloodInventory.id
        ).filter(
            Allocation.id == allocation_id,
            BloodInventory.bank_id == user["id"]
        ).first()

        if not result:
            raise HTTPException(
                status_code=404,
                detail="Allocation not found."
            )

        allocation, inventory = result

        # Lock the emergency request

        locked = db.execute(
            update(EmergencyRequest)
            .where(
                EmergencyRequest.id == allocation.request_id
            )
            .values(status=EmergencyRequest.status)
        )

        if locked.rowcount != 1:
            raise HTTPException(
                status_code=404,
                detail="Emergency request not found."
            )

        # Prevent duplicate responses

        changed = db.execute(
            update(Allocation)
            .where(
                Allocation.id == allocation_id,
                Allocation.status == "Pending"
            )
            .values(status=data.decision)
        )

        if changed.rowcount != 1:
            raise HTTPException(
                status_code=409,
                detail="Allocation already processed."
            )

        # Release rejected stock

        if data.decision == "Rejected":

            released = db.execute(
                update(BloodInventory)
                .where(
                    BloodInventory.id == inventory.id,
                    BloodInventory.reserved_units
                    >= allocation.allocated_units
                )
                .values(
                    available_units=(
                        BloodInventory.available_units
                        + allocation.allocated_units
                    ),
                    reserved_units=(
                        BloodInventory.reserved_units
                        - allocation.allocated_units
                    )
                )
            )

            if released.rowcount != 1:
                raise HTTPException(
                    status_code=409,
                    detail="Stock reservation mismatch."
                )

        db.flush()
        db.expire_all()

        request = db.query(EmergencyRequest).filter(
            EmergencyRequest.id == allocation.request_id
        ).first()

        # Automatic alternative allocation

        reallocation = auto_reallocate(
            db,
            request
        )

        response = {
            "message": (
                "Allocation "
                + data.decision.lower()
                + " successfully"
            ),
            "allocation_id": allocation_id,
            "request_id": request.id,
            "decision": data.decision,
            "required_units": request.required_units,
            "accepted_units": reallocation["accepted_units"],
            "pending_units": reallocation["pending_units"],
            "remaining_units": reallocation["remaining_units"],
            "request_status": request.status,
            "reallocation_required": (
                reallocation["remaining_units"] > 0
            ),
            "automatic_reallocation": reallocation
        }

        db.commit()

        return response

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to process allocation."
        )
