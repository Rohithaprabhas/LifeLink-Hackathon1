import { getRequests } from "./requestService";

export const initialBloodBanks = [
  {
    id: 1,
    name: "Demo Blood Bank A",
    distance: 2,
    group: "O+",
    component: "Packed Red Blood Cells",
    units: 4
  },
  {
    id: 2,
    name: "Demo Blood Bank B",
    distance: 4,
    group: "O+",
    component: "Packed Red Blood Cells",
    units: 3
  },
  {
    id: 3,
    name: "Demo Blood Bank C",
    distance: 6,
    group: "O+",
    component: "Packed Red Blood Cells",
    units: 3
  },
  {
    id: 4,
    name: "Demo Blood Bank D",
    distance: 8,
    group: "O+",
    component: "Packed Red Blood Cells",
    units: 8
  },
  {
    id: 5,
    name: "Demo Blood Bank E",
    distance: 3,
    group: "A+",
    component: "Packed Red Blood Cells",
    units: 12
  }
];

export function getInventory() {
  const requests = getRequests();

  return initialBloodBanks.map(bank => {
    const reservedUnits = requests
      .filter(request =>
        String(request.bankId) === String(bank.id) &&
        request.bloodGroup === bank.group &&
        request.component === bank.component &&
        request.status === "Accepted"
      )
      .reduce(
        (sum, request) => sum + Number(request.units),
        0
      );

    return {
      ...bank,
      totalUnits: bank.units,
      reservedUnits,
      units: Math.max(0, bank.units - reservedUnits)
    };
  });
}

export function getBankInventory(bankId) {
  return getInventory().filter(
    bank => String(bank.id) === String(bankId)
  );
}

export function getAvailableStock(
  bankId,
  group,
  component
) {
  const bank = getInventory().find(item =>
    String(item.id) === String(bankId) &&
    item.group === group &&
    item.component === component
  );

  return bank ? bank.units : 0;
}

export function canReserveStock(request) {
  const units = Number(request.units);

  if (!Number.isInteger(units) || units <= 0) {
    return false;
  }

  const available = getAvailableStock(
    request.bankId,
    request.bloodGroup,
    request.component
  );

  return available >= units;
}

export function getInventorySummary() {
  const inventory = getInventory();

  return {
    totalUnits: inventory.reduce(
      (sum, bank) => sum + bank.totalUnits,
      0
    ),

    availableUnits: inventory.reduce(
      (sum, bank) => sum + bank.units,
      0
    ),

    reservedUnits: inventory.reduce(
      (sum, bank) => sum + bank.reservedUnits,
      0
    )
  };
}