
const HOSPITAL_REQUEST_KEY =
  "lifelink_hospital_requests";

// GET ALL HOSPITAL REQUESTS

export function getHospitalRequestHistory() {
  try {
    const data = JSON.parse(
      localStorage.getItem(
        HOSPITAL_REQUEST_KEY
      ) || "[]"
    );

    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

// SAVE HOSPITAL REQUESTS

function saveHospitalRequests(requests) {
  localStorage.setItem(
    HOSPITAL_REQUEST_KEY,
    JSON.stringify(requests)
  );

  window.dispatchEvent(
    new Event("lifelink-hospital-requests-updated")
  );
}

// CREATE HOSPITAL REQUEST

export function createHospitalRequest(request) {
  const requests = getHospitalRequestHistory();

  const existing = requests.find(
    item => item.id === request.id
  );

  if (existing) {
    return existing;
  }

  const newRequest = {
    ...request,

    units: Number(request.units),

    status: "Pending",

    createdAt: new Date().toISOString()
  };

  if (
    !Number.isInteger(newRequest.units) ||
    newRequest.units <= 0
  ) {
    throw new Error("Invalid required units.");
  }

  saveHospitalRequests([
    newRequest,
    ...requests
  ]);

  return newRequest;
}

// GET SINGLE HOSPITAL REQUEST

export function getHospitalRequestById(id) {
  return getHospitalRequestHistory().find(
    request => request.id === id
  ) || null;
}

// UPDATE HOSPITAL REQUEST

export function updateHospitalRequest(
  id,
  updates
) {
  const requests = getHospitalRequestHistory();

  const updatedRequests = requests.map(
    request =>
      request.id === id
        ? {
            ...request,
            ...updates,
            id: request.id,
            updatedAt: new Date().toISOString()
          }
        : request
  );

  saveHospitalRequests(updatedRequests);

  return updatedRequests.find(
    request => request.id === id
  ) || null;
}
