
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import update
from sqlalchemy.orm import Session

from database import get_db
from models import (
    EmergencyRequest,
    BloodInventory,
    BloodBank,
    Allocation
)

from request_routes import require_hospital


router = APIRouter(
    prefix="/api/allocations",
    tags=["Smart Stock Reservation"]
)


# RESERVE BLOOD STOCK

@router.post("/reserve/{request_id}")
def reserve_stock(
    request_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(require_hospital)
):

    try:

        # Atomically claim the pending request

        claimed = db.execute(
            update(EmergencyRequest)
            .where(
                EmergencyRequest.id == request_id,
                EmergencyRequest.hospital_id == user["id"],
                EmergencyRequest.status == "Pending"
            )
            .values(status="Allocating")
        )

        if claimed.rowcount != 1:
            raise HTTPException(
                status_code=409,
                detail="Request unavailable or already processed."
            )

        request = db.query(EmergencyRequest).filter(
            EmergencyRequest.id == request_id
        ).first()

        existing = db.query(Allocation).filter(
            Allocation.request_id == request_id
        ).first()

        if existing:
            raise HTTPException(
                status_code=409,
                detail="Allocation already exists."
            )

        # Find eligible inventory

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

        # Prioritize locality and stock

        candidates.sort(
            key=lambda row: (
                (row[1].location or "").strip().lower()
                != (request.location or "").strip().lower(),
                -row[0].available_units,
                row[0].id
            )
        )

        remaining = request.required_units

        allocations = []

        for inventory, bank in candidates:

            if remaining <= 0:
                break

            units = min(
                inventory.available_units,
                remaining
            )

            # Conditional atomic stock update

            result = db.execute(
                update(BloodInventory)
                .where(
                    BloodInventory.id == inventory.id,
                    BloodInventory.available_units >= units
                )
                .values(
                    available_units=(
                        BloodInventory.available_units - units
                    ),
                    reserved_units=(
                        BloodInventory.reserved_units + units
                    )
                )
            )

            if result.rowcount != 1:
                continue

            allocation = Allocation(
                request_id=request.id,
                inventory_id=inventory.id,
                allocated_units=units,
                status="Pending"
            )

            db.add(allocation)
            db.flush()

            allocations.append({
                "allocation_id": allocation.id,
                "inventory_id": inventory.id,
                "bank_id": bank.id,
                "bank_name": bank.name,
                "reserved_units": units,
                "status": "Pending"
            })

            remaining -= units

        reserved = request.required_units - remaining

        if reserved == 0:
            raise HTTPException(
                status_code=409,
                detail="No matching stock available."
            )

        if remaining == 0:
            request.status = "Reserved"
        else:
            request.status = "Partially Reserved"

        response = {
            "message": "Stock reservation successful",
            "request_id": request.id,
            "required_units": request.required_units,
            "reserved_units": reserved,
            "remaining_units": remaining,
            "fulfillment_percentage": round(
                reserved / request.required_units * 100,
                2
            ),
            "request_status": request.status,
            "allocations": allocations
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
            detail="Stock reservation failed."
        )


# VIEW REQUEST ALLOCATIONS

@router.get("/request/{request_id}")
def view_allocations(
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
            detail="Request not found."
        )

    results = db.query(
        Allocation,
        BloodInventory,
        BloodBank
    ).join(
        BloodInventory,
        Allocation.inventory_id == BloodInventory.id
    ).join(
        BloodBank,
        BloodInventory.bank_id == BloodBank.id
    ).filter(
        Allocation.request_id == request_id
    ).all()

    allocations = []

    for allocation, inventory, bank in results:

        allocations.append({
            "allocation_id": allocation.id,
            "bank_id": bank.id,
            "bank_name": bank.name,
            "blood_group": inventory.blood_group,
            "component": inventory.component,
            "allocated_units": allocation.allocated_units,
            "status": allocation.status
        })

    return {
        "request_id": request_id,
        "request_status": request.status,
        "total_allocations": len(allocations),
        "allocations": allocations
    }
