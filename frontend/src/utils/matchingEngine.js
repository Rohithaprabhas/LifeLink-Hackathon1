
import {
  getInventory,
  initialBloodBanks
} from "../services/inventoryService";

// Avoid accessing inventory during module initialization
export { initialBloodBanks as demoBloodBanks };

// INTELLIGENT BLOOD MATCHING

export function matchBlood(
  request,
  bloodBanks = getInventory(),
  excludedBanks = []
) {
  const required = Number(request.units);

  if (!Number.isInteger(required) || required <= 0) {
    throw new Error(
      "Enter a valid number of blood units."
    );
  }

  const currentInventory =
    bloodBanks === initialBloodBanks
      ? getInventory()
      : bloodBanks;

  let remaining = required;

  const allocations = [];

  const eligibleBanks = currentInventory
    .filter(bank =>
      bank.group === request.group &&
      bank.component === request.component &&
      Number.isInteger(bank.units) &&
      bank.units > 0 &&
      !excludedBanks.some(
        id => String(id) === String(bank.id)
      )
    )
    .sort((a, b) => a.distance - b.distance);

  for (const bank of eligibleBanks) {

    if (remaining === 0) break;

    const allocated = Math.min(
      remaining,
      bank.units
    );

    allocations.push({
      bankId: bank.id,
      bankName: bank.name,
      group: bank.group,
      component: bank.component,
      distance: bank.distance,
      availableUnits: bank.units,
      allocatedUnits: allocated,
      reservedUnits: bank.reservedUnits || 0,

      reason:
        "Exact blood group and component match, " +
        "updated available stock and nearby location."
    });

    remaining -= allocated;
  }

  return {
    requiredUnits: required,

    allocatedUnits: required - remaining,

    remainingUnits: remaining,

    status:
      remaining === 0
        ? "Fully Matched"
        : remaining === required
          ? "No Match Found"
          : "Partially Matched",

    allocationType:
      allocations.length > 1
        ? "Multi-Source Allocation"
        : allocations.length === 1
          ? "Single-Source Allocation"
          : "No Allocation",

    allocations
  };
}

// DYNAMIC REALLOCATION

export function reallocateBlood(
  request,
  rejectedBankIds,
  bloodBanks = getInventory()
) {
  return matchBlood(
    request,
    bloodBanks,
    rejectedBankIds
  );
}

// EMERGENCY PRIORITIZATION

export function prioritizeRequests(requests) {

  const priority = {
    Critical: 3,
    Urgent: 2,
    Routine: 1,
    Normal: 1
  };

  return [...requests].sort(
    (a, b) =>
      (priority[b.urgency] || 0) -
      (priority[a.urgency] || 0)
  );
}

// UPDATED INVENTORY

export function getLiveBloodBanks() {
  return getInventory();
}
