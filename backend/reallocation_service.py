
from sqlalchemy import update

from models import (
    Allocation,
    BloodInventory,
    BloodBank
)


def auto_reallocate(db, request):

    # Existing allocations

    existing = db.query(Allocation).filter(
        Allocation.request_id == request.id
    ).all()

    accepted_units = sum(
        item.allocated_units
        for item in existing
        if item.status == "Accepted"
    )

    pending_units = sum(
        item.allocated_units
        for item in existing
        if item.status == "Pending"
    )

    remaining = max(
        0,
        request.required_units
        - accepted_units
        - pending_units
    )

    initial_remaining = remaining

    new_allocations = []

    # Exclude blood banks that rejected this request

    rejected_banks = {
        bank_id
        for (bank_id,) in db.query(
            BloodInventory.bank_id
        ).join(
            Allocation,
            Allocation.inventory_id == BloodInventory.id
        ).filter(
            Allocation.request_id == request.id,
            Allocation.status == "Rejected"
        ).all()
    }

    # Find alternative matching stock

    query = db.query(
        BloodInventory, BloodBank
    ).join(
        BloodBank,
        BloodInventory.bank_id == BloodBank.id
    ).filter(
        BloodInventory.blood_group == request.blood_group,
        BloodInventory.component == request.component,
        BloodInventory.available_units > 0
    )

    if rejected_banks:
        query = query.filter(
            BloodInventory.bank_id.notin_(rejected_banks)
        )

    candidates = query.all()

    # Prioritize locality and available stock

    candidates.sort(
        key=lambda row: (
            (row[1].location or "").strip().lower()
            != (request.location or "").strip().lower(),
            -row[0].available_units,
            row[0].id
        )
    )

    for inventory, bank in candidates:

        if remaining <= 0:
            break

        units = min(
            inventory.available_units,
            remaining
        )

        if units <= 0:
            continue

        # Reserve alternative stock atomically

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

        new_allocations.append({
            "allocation_id": allocation.id,
            "bank_id": bank.id,
            "bank_name": bank.name,
            "location": bank.location,
            "allocated_units": units,
            "status": "Pending",
            "reason": "Alternative matching blood stock"
        })

        remaining -= units

    reallocated_units = initial_remaining - remaining

    pending_units += reallocated_units

    if accepted_units >= request.required_units:
        request.status = "Confirmed"

    elif remaining == 0:
        request.status = "Awaiting Approval"

    else:
        request.status = "Reallocation Required"

    return {
        "reallocation_triggered": initial_remaining > 0,
        "reallocated_units": reallocated_units,
        "accepted_units": accepted_units,
        "pending_units": pending_units,
        "remaining_units": remaining,
        "request_status": request.status,
        "excluded_blood_banks": sorted(rejected_banks),
        "new_allocations": new_allocations
    }
