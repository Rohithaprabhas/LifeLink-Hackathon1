import { canReserveStock } from "./inventoryService";
import { autoReallocate } from "./reallocationService";

const REQUEST_KEY = "lifelink_allocation_requests";

// GET ALL ALLOCATION REQUESTS

export function getRequests() {
  try {
    const data = JSON.parse(
      localStorage.getItem(REQUEST_KEY) || "[]"
    );

    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

// SAVE REQUESTS

function saveRequests(requests) {
  localStorage.setItem(
    REQUEST_KEY,
    JSON.stringify(requests)
  );

  window.dispatchEvent(
    new Event("lifelink-requests-updated")
  );
}

// SEND ALLOCATION REQUESTS

export function sendAllocationRequests(
  hospitalRequest,
  allocations
) {
  const existing = getRequests();

  const requiredUnits = Number(hospitalRequest.units);

  if (
    !Number.isInteger(requiredUnits) ||
    requiredUnits <= 0
  ) {
    throw new Error("Invalid required units.");
  }

  const contactedBanks = new Set(
    existing
      .filter(
        r => r.hospitalRequestId === hospitalRequest.id
      )
      .map(r => String(r.bankId))
  );

  const committedUnits = existing
    .filter(r =>
      r.hospitalRequestId === hospitalRequest.id &&
      ["Pending", "Accepted"].includes(r.status)
    )
    .reduce(
      (sum, r) => sum + Number(r.units),
      0
    );

  let remainingUnits = Math.max(
    0,
    requiredUnits - committedUnits
  );

  const newRequests = [];

  for (const bank of allocations) {
    const bankId = String(bank.bankId);
    const units = Number(bank.allocatedUnits);

    if (
      contactedBanks.has(bankId) ||
      !Number.isInteger(units) ||
      units <= 0 ||
      remainingUnits === 0
    ) {
      continue;
    }

    const allocatedUnits = Math.min(
      units,
      remainingUnits
    );

    newRequests.push({
      id: crypto.randomUUID(),

      hospitalRequestId: hospitalRequest.id,

      requiredUnits,

      bankId: bank.bankId,

      bankName: bank.bankName,

      bloodGroup: bank.group || hospitalRequest.group,

      component: hospitalRequest.component,

      units: allocatedUnits,

      urgency: hospitalRequest.urgency,

      location: hospitalRequest.location,

      status: "Pending",

      isAlternative: existing.some(r =>
        r.hospitalRequestId === hospitalRequest.id &&
        r.status === "Rejected"
      ),

      createdAt: new Date().toISOString()
    });

    contactedBanks.add(bankId);
    remainingUnits -= allocatedUnits;
  }

  if (newRequests.length > 0) {
    saveRequests([
      ...existing,
      ...newRequests
    ]);
  }

  return newRequests;
}

// GET BLOOD BANK REQUESTS

export function getBankRequests(bankId) {
  return getRequests().filter(
    request =>
      String(request.bankId) === String(bankId)
  );
}

// GET HOSPITAL REQUESTS

export function getHospitalRequests(requestId) {
  return getRequests().filter(
    request =>
      request.hospitalRequestId === requestId
  );
}

// UPDATE REQUEST STATUS

export function updateRequestStatus(
  requestId,
  status
) {
  if (!["Accepted", "Rejected"].includes(status)) {
    return null;
  }

  const requests = getRequests();

  const request = requests.find(
    r => r.id === requestId
  );

  if (!request) {
    throw new Error("Request not found.");
  }

  if (request.status !== "Pending") {
    throw new Error(
      "This request has already been processed."
    );
  }

  // SMART STOCK RESERVATION

  if (status === "Accepted") {
    if (!canReserveStock(request)) {
      throw new Error(
        "Insufficient blood stock. " +
        "Please reject this request so an " +
        "alternative source can be identified."
      );
    }
  }

  const updatedRequest = {
    ...request,

    status,

    updatedAt: new Date().toISOString(),

    reservedAt:
      status === "Accepted"
        ? new Date().toISOString()
        : null
  };

  const updatedRequests = requests.map(r =>
    r.id === requestId
      ? updatedRequest
      : r
  );

  saveRequests(updatedRequests);

  return updatedRequest;
}

// ACCEPT AND RESERVE

export function acceptRequest(requestId) {
  return updateRequestStatus(
    requestId,
    "Accepted"
  );
}

// REJECT AND AUTOMATICALLY REALLOCATE

export function rejectRequest(requestId) {
  const rejectedRequest = updateRequestStatus(
    requestId,
    "Rejected"
  );

  if (!rejectedRequest) {
    return null;
  }

  const requiredUnits = Number(
    rejectedRequest.requiredUnits
  );

  // OLD REQUESTS WITHOUT ORIGINAL REQUIRED UNITS

  if (
    !Number.isInteger(requiredUnits) ||
    requiredUnits <= 0
  ) {
    return {
      ...rejectedRequest,

      reallocation: {
        success: false,

        createdRequests: [],

        message:
          "Original required units are unavailable. " +
          "Create a new hospital request for testing."
      }
    };
  }

  // RECONSTRUCT ORIGINAL HOSPITAL REQUEST

  const hospitalRequest = {
    id: rejectedRequest.hospitalRequestId,

    group: rejectedRequest.bloodGroup,

    component: rejectedRequest.component,

    units: requiredUnits,

    urgency: rejectedRequest.urgency,

    location: rejectedRequest.location
  };

  // AUTOMATIC REALLOCATION TRIGGER

  try {
    const result = autoReallocate(
      hospitalRequest
    );

    console.log(
      "Automatic Reallocation:",
      result
    );

    return {
      ...rejectedRequest,

      reallocation: result
    };

  } catch (error) {
    console.error(
      "Automatic reallocation failed:",
      error
    );

    return {
      ...rejectedRequest,

      reallocation: {
        success: false,

        createdRequests: [],

        message:
          error.message ||
          "Unable to generate alternative allocations."
      }
    };
  }
}

// HOSPITAL REQUEST PROGRESS

export function getRequestProgress(requestId) {
  const requests = getHospitalRequests(requestId);

  const acceptedUnits = requests
    .filter(r => r.status === "Accepted")
    .reduce(
      (sum, r) => sum + Number(r.units),
      0
    );

  const pendingUnits = requests
    .filter(r => r.status === "Pending")
    .reduce(
      (sum, r) => sum + Number(r.units),
      0
    );

  const rejectedUnits = requests
    .filter(r => r.status === "Rejected")
    .reduce(
      (sum, r) => sum + Number(r.units),
      0
    );

  const requiredUnits = Number(
    requests.find(r => r.requiredUnits > 0)
      ?.requiredUnits || 0
  );

  const remainingUnits = Math.max(
    0,
    requiredUnits - acceptedUnits
  );

  const coverage =
    requiredUnits > 0
      ? Math.min(
          100,
          Math.round(
            (acceptedUnits / requiredUnits) * 100
          )
        )
      : 0;

  return {
    requiredUnits,

    acceptedUnits,

    pendingUnits,

    rejectedUnits,

    remainingUnits,

    coverage,

    totalRequests: requests.length,

    alternativeRequests: requests.filter(
      r => r.isAlternative
    ).length
  };
}