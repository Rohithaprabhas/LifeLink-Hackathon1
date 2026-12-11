
import api from "./api";

export async function createEmergencyRequest(form) {
  const response = await api.post("/requests/create", {
    blood_group: form.group,
    component:
      form.component === "Packed Red Blood Cells"
        ? "PRBC"
        : form.component,
    required_units: Number(form.units),
    urgency:
      form.urgency === "Urgent"
        ? "High"
        : form.urgency === "Routine"
          ? "Medium"
          : form.urgency,
    location: form.location.trim()
  });

  return response.data.request;
}

export async function getEmergencyRequests() {
  const response = await api.get("/requests/my-requests");
  return response.data.requests;
}

export async function getMatchingResults(requestId) {
  const response = await api.get(
    `/matching/${requestId}`
  );

  return response.data;
}

export async function reserveBlood(requestId) {
  const response = await api.post(
    `/allocations/reserve/${requestId}`
  );

  return response.data;
}

export async function getAllocations(requestId) {
  const response = await api.get(
    `/allocations/request/${requestId}`
  );

  return response.data.allocations;
}
