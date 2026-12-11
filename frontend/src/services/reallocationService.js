import {
  getHospitalRequests,
  sendAllocationRequests
} from "./requestService";

import {
  getInventory
} from "./inventoryService";

import {
  matchBlood
} from "../utils/matchingEngine";

// CALCULATE REQUEST PROGRESS

export function calculateAllocationProgress(
  hospitalRequest
) {
  const requests = getHospitalRequests(
    hospitalRequest.id
  );

  const requiredUnits = Number(
    hospitalRequest.units
  );

  if (
    !Number.isInteger(requiredUnits) ||
    requiredUnits <= 0
  ) {
    throw new Error("Invalid required units.");
  }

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

  const remainingUnits = Math.max(
    0,
    requiredUnits - acceptedUnits
  );

  const unallocatedUnits = Math.max(
    0,
    requiredUnits -
    acceptedUnits -
    pendingUnits
  );

  const coverage = Math.min(
    100,
    Math.round(
      (acceptedUnits / requiredUnits) * 100
    )
  );

  return {
    requiredUnits,
    acceptedUnits,
    pendingUnits,
    rejectedUnits,
    remainingUnits,
    unallocatedUnits,
    coverage,

    status:
      acceptedUnits >= requiredUnits
        ? "Fully Reserved"
        : unallocatedUnits > 0
          ? "Alternative Source Required"
          : "Awaiting Confirmation"
  };
}

// GENERATE ALTERNATIVE ALLOCATION

export function generateReallocation(
  hospitalRequest
) {
  const existingRequests =
    getHospitalRequests(hospitalRequest.id);

  const progress =
    calculateAllocationProgress(hospitalRequest);

  if (progress.unallocatedUnits === 0) {
    return {
      success: false,
      allocations: [],
      message:
        "No additional allocation required.",
      progress
    };
  }

  // Exclude all previously contacted banks

  const excludedBanks = [
    ...new Set(
      existingRequests.map(r => r.bankId)
    )
  ];

  const remainingRequest = {
    ...hospitalRequest,
    units: progress.unallocatedUnits
  };

  const inventory = getInventory();

  const result = matchBlood(
    remainingRequest,
    inventory,
    excludedBanks
  );

  return {
    success: result.allocations.length > 0,

    allocations: result.allocations,

    allocatedUnits: result.allocatedUnits,

    remainingUnits: result.remainingUnits,

    excludedBanks,

    progress,

    message:
      result.allocations.length > 0
        ? "Alternative blood sources identified."
        : "No additional suitable blood banks available."
  };
}

// AUTOMATIC REALLOCATION

export function autoReallocate(
  hospitalRequest
) {
  const existingRequests =
    getHospitalRequests(hospitalRequest.id);

  const hasRejectedRequest =
    existingRequests.some(
      r => r.status === "Rejected"
    );

  if (!hasRejectedRequest) {
    return {
      success: false,
      createdRequests: [],
      message: "No rejected allocations found."
    };
  }

  const result =
    generateReallocation(hospitalRequest);

  if (!result.success) {
    return {
      ...result,
      createdRequests: []
    };
  }

  const createdRequests =
    sendAllocationRequests(
      hospitalRequest,
      result.allocations
    );

  return {
    ...result,

    success: createdRequests.length > 0,

    createdRequests,

    progress:
      calculateAllocationProgress(
        hospitalRequest
      ),

    message:
      createdRequests.length > 0
        ? `${createdRequests.length} alternative ` +
          `allocation request(s) created.`
        : "No new allocation requests created."
  };
}