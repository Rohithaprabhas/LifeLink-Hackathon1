
import { useState, useEffect } from "react";

import AnalyticsDashboard from "./AnalyticsDashboard";
import BloodBankMap from "./BloodBankMap";
import MatchingResults from "./MatchingResults";

import {
  HeartPulse,
  LayoutDashboard,
  BarChart3,
  Droplets,
  ClipboardList,
  MapPin,
  Bell,
  LogOut,
  Activity,
  Clock,
  CheckCircle,
  AlertTriangle,
  Plus,
  RefreshCw,
  ShieldCheck,
  XCircle
} from "lucide-react";

import api from "../services/api";
import { logoutUser } from "../services/authService";

import "./Hospital.css";

// NORMALIZE BACKEND REQUEST

function normalizeRequest(item, allocations = []) {
  return {
    id: item.id,
    group: item.blood_group,
    component: item.component,
    units: Number(item.required_units),
    urgency: item.urgency,
    location: item.location,
    status: item.status,
    createdAt: item.created_at,
    date: item.created_at
      ? new Date(item.created_at).toLocaleString()
      : "",
    allocations: allocations.map(a => ({
      id: a.allocation_id,
      hospitalRequestId: item.id,
      bankId: a.bank_id,
      bankName: a.bank_name,
      bloodGroup: a.blood_group,
      component: a.component,
      units: Number(a.allocated_units),
      status: a.status,
      createdAt: a.created_at || null,
      isAlternative: a.is_alternative === true
    }))
  };
}

// CALCULATE REQUEST PROGRESS

function getLiveProgress(request) {
  const allocations = request.allocations || [];
  const required = Number(request.units);

  const accepted = allocations
    .filter(r => r.status === "Accepted")
    .reduce((sum, r) => sum + Number(r.units), 0);

  const pending = allocations
    .filter(r => r.status === "Pending")
    .reduce((sum, r) => sum + Number(r.units), 0);

  const rejected = allocations
    .filter(r => r.status === "Rejected")
    .reduce((sum, r) => sum + Number(r.units), 0);

  const remaining = Math.max(0, required - accepted);

  const coverage = required > 0
    ? Math.min(100, Math.round(accepted / required * 100))
    : 0;

  let status = "Pending";

  if (accepted >= required && required > 0) {
    status = "Fully Reserved";
  } else if (allocations.length === 0) {
    status = "Not Sent";
  } else if (accepted + pending < required) {
    status = "Alternative Source Required";
  } else if (accepted > 0) {
    status = "Partially Reserved";
  } else {
    status = "Awaiting Confirmation";
  }

  return {
    required,
    accepted,
    pending,
    rejected,
    remaining,
    coverage,
    status,
    allocations
  };
}

// LOAD BACKEND REQUESTS

async function loadRequests() {
  const response = await api.get("/requests/my-requests");

  const history = response.data.requests;

  if (!Array.isArray(history)) {
    throw new Error("Invalid request history response.");
  }

  return Promise.all(
    history.map(async item => {
      const allocationResponse = await api.get(
        `/allocations/request/${item.id}`
      );

      return normalizeRequest(
        item,
        allocationResponse.data.allocations || []
      );
    })
  );
}

// HOSPITAL DASHBOARD

export default function HospitalDashboard({
  user,
  onLogout
}) {

  const [page, setPage] = useState("Dashboard");

  const [matchingRequest, setMatchingRequest] =
    useState(null);

  const [requests, setRequests] = useState([]);

  const [loading, setLoading] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");

  const [form, setForm] = useState({
    group: "O+",
    component: "PRBC",
    units: 5,
    urgency: "Critical",
    location: user?.location || ""
  });

  // ERROR HANDLING

  const getErrorMessage = (err, fallback) => {
    const detail = err.response?.data?.detail;

    if (typeof detail === "string") {
      return detail;
    }

    if (Array.isArray(detail)) {
      return detail.map(item => item.msg).join(", ");
    }

    return err.message || fallback;
  };

  // REFRESH DATABASE DATA

  const refreshRequests = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await loadRequests();
      setRequests(data);

    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to load hospital requests."
        )
      );

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshRequests();
  }, [page]);

  const liveRequests = requests.map(request => ({
    ...request,
    progress: getLiveProgress(request)
  }));

  const fullyReserved = liveRequests.filter(
    r => r.progress.status === "Fully Reserved"
  ).length;

  const totalReserved = liveRequests.reduce(
    (sum, r) => sum + r.progress.accepted,
    0
  );

  const notifications = liveRequests
    .flatMap(r => r.progress.allocations)
    .filter(r =>
      r.status === "Accepted" ||
      r.status === "Rejected" ||
      r.isAlternative
    )
    .sort((a, b) => Number(b.id) - Number(a.id));

  // SIDEBAR NAVIGATION

  const navigation = [
    ["Dashboard", LayoutDashboard],
    ["Emergency Request", Droplets],
    ["My Requests", ClipboardList],
    ["Blood Bank Map", MapPin],
    ["Notifications", Bell],
    ["Analytics", BarChart3]
  ];

  const update = e => {
    setForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));

    setError("");
  };

  // CREATE EMERGENCY REQUEST

  const submitRequest = async e => {
    e.preventDefault();

    if (submitting) return;

    const units = Number(form.units);

    if (
      !Number.isInteger(units) ||
      units < 1 ||
      units > 100
    ) {
      setError("Enter valid required units.");
      return;
    }

    if (!form.location.trim()) {
      setError("Enter hospital location.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {

      const response = await api.post(
        "/requests/create",
        {
          blood_group: form.group,
          component: form.component,
          required_units: units,
          urgency: form.urgency,
          location: form.location.trim()
        }
      );

      const created =
        response.data.request || response.data;

      if (!created.id) {
        throw new Error(
          "Request created response has no request ID."
        );
      }

      const request = normalizeRequest(created);

      setMatchingRequest(request);

      setPage("Matching Results");

    } catch (err) {

      setError(
        getErrorMessage(
          err,
          "Unable to create emergency request."
        )
      );

    } finally {

      setSubmitting(false);

    }
  };

  const openRequest = request => {
    setMatchingRequest(request);
    setPage("Matching Results");
  };

  const handleLogout = () => {
    logoutUser();
    onLogout();
  };

  // MAIN UI

  return (

    <div className="hospital-layout">

      {/* SIDEBAR */}

      <aside className="hospital-sidebar">

        <div className="dashboard-logo">

          <HeartPulse size={30} />

          LifeLink

        </div>

        <p className="sidebar-label">

          HOSPITAL PORTAL

        </p>

        {navigation.map(([label, Icon]) => (

          <button
            key={label}
            className={page === label ? "active" : ""}
            onClick={() => setPage(label)}
          >

            <Icon size={20} />

            {label}

          </button>

        ))}

        <button
          className="logout-button"
          onClick={handleLogout}
        >

          <LogOut size={20} />

          Logout

        </button>

      </aside>

      <main className="hospital-main">

        {/* HEADER */}

        <header className="dashboard-header">

          <div>

            <h1>{page}</h1>

            <p>
              Welcome, {user?.name || "Hospital"}
            </p>

          </div>

          <span className="demo-badge">

            Prototype Mode

          </span>

        </header>

        {error && (

          <div
            role="alert"
            style={{
              background: "#fef2f2",
              color: "#b91c1c",
              border: "1px solid #fecaca",
              padding: "15px",
              borderRadius: "8px",
              marginBottom: "20px"
            }}
          >

            {error}

          </div>

        )}

        {loading && (

          <p style={{
            color: "#64748b",
            marginBottom: "15px"
          }}>

            Loading database records...

          </p>

        )}

        {/* DASHBOARD */}

        {page === "Dashboard" && (

          <>

            <div className="dashboard-stats">

              {[

                [
                  "Total Requests",
                  requests.length,
                  Activity,
                  "#2563eb"
                ],

                [
                  "Active Requests",
                  requests.length - fullyReserved,
                  Clock,
                  "#d97706"
                ],

                [
                  "Fully Reserved",
                  fullyReserved,
                  CheckCircle,
                  "#16a34a"
                ],

                [
                  "Reserved Units",
                  totalReserved,
                  ShieldCheck,
                  "#dc2626"
                ]

              ].map(([label, value, Icon, color]) => (

                <div
                  className="dashboard-stat"
                  key={label}
                >

                  <Icon color={color} size={28} />

                  <p>{label}</p>

                  <h2>{value}</h2>

                </div>

              ))}

            </div>

            <div className="emergency-banner">

              <div>

                <h2>Need Blood Urgently?</h2>

                <p>

                  Submit your emergency blood requirement
                  to begin the coordination process.

                </p>

              </div>

              <button
                onClick={() =>
                  setPage("Emergency Request")
                }
              >

                <Plus size={20} />

                New Request

              </button>

            </div>

            <div className="dashboard-panel">

              <h2>Recent Requests</h2>

              {liveRequests.length === 0 ? (

                <p>
                  No emergency requests submitted yet.
                </p>

              ) : (

                liveRequests.slice(0, 3).map(r => (

                  <div
                    className="request-summary"
                    key={r.id}
                  >

                    <strong>

                      {r.group} — {r.units} Units

                    </strong>

                    <span>

                      {r.progress.accepted}/{r.units} Reserved

                    </span>

                    <span>

                      {r.progress.status}

                    </span>

                  </div>

                ))

              )}

              <button
                className="primary-btn"
                style={{ marginTop: "20px" }}
                onClick={() => setPage("My Requests")}
              >

                View All Requests

              </button>

            </div>

          </>

        )}

        {/* EMERGENCY REQUEST FORM */}

        {page === "Emergency Request" && (

          <div className="dashboard-panel">

            <h2>Create Emergency Blood Request</h2>

            <form
              className="request-form"
              onSubmit={submitRequest}
            >

              <label>Blood Group</label>

              <select
                name="group"
                value={form.group}
                onChange={update}
                disabled={submitting}
              >

                {[

                  "A+", "A-",
                  "B+", "B-",
                  "AB+", "AB-",
                  "O+", "O-"

                ].map(g => (

                  <option key={g} value={g}>

                    {g}

                  </option>

                ))}

              </select>

              <label>Blood Component</label>

              <select
                name="component"
                value={form.component}
                onChange={update}
                disabled={submitting}
              >

                <option value="PRBC">
                  Packed Red Blood Cells
                </option>

                <option value="Platelets">
                  Platelets
                </option>

                <option value="Plasma">
                  Plasma
                </option>

                <option value="Whole Blood">
                  Whole Blood
                </option>

                <option value="Cryoprecipitate">
                  Cryoprecipitate
                </option>

              </select>

              <label>Required Units</label>

              <input
                type="number"
                name="units"
                min="1"
                max="100"
                step="1"
                value={form.units}
                onChange={update}
                disabled={submitting}
                required
              />

              <label>Urgency Level</label>

              <select
                name="urgency"
                value={form.urgency}
                onChange={update}
                disabled={submitting}
              >

                <option value="Critical">
                  Critical
                </option>

                <option value="High">
                  High
                </option>

                <option value="Medium">
                  Medium
                </option>

                <option value="Low">
                  Low
                </option>

              </select>

              <label>Hospital Location</label>

              <input
                name="location"
                placeholder="Enter hospital location"
                value={form.location}
                onChange={update}
                disabled={submitting}
                required
              />

              <button
                className="auth-submit"
                type="submit"
                disabled={submitting}
                style={{
                  opacity: submitting ? 0.7 : 1
                }}
              >

                {submitting
                  ? "Submitting Request..."
                  : "Submit Emergency Request"}

              </button>

            </form>

          </div>

        )}

        {/* MATCHING RESULTS */}

        {page === "Matching Results" && matchingRequest && (

          <div>

            <button
              className="primary-btn"
              style={{ marginBottom: "20px" }}
              onClick={() => {
                setPage("My Requests");
              }}
            >

              Back to My Requests

            </button>

            <MatchingResults
              key={matchingRequest.id}
              request={matchingRequest}
            />

          </div>

        )}

        {/* MY REQUESTS */}

        {page === "My Requests" && (

          <div className="dashboard-panel">

            <h2>Emergency Request History</h2>

            <p>

              Track blood allocations, reservations
              and alternative blood sources.

            </p>

            <button
              className="primary-btn"
              style={{ margin: "20px 0" }}
              onClick={refreshRequests}
              disabled={loading}
            >

              <RefreshCw size={18} />

              {loading
                ? "Refreshing..."
                : "Refresh Tracking"}

            </button>

            {liveRequests.length === 0 && !loading && (

              <p>No requests available.</p>

            )}

            {liveRequests.map(r => {

              const p = r.progress;

              return (

                <div
                  className="request-card"
                  key={r.id}
                  style={{
                    marginBottom: "24px",
                    padding: "24px"
                  }}
                >

                  <h3>

                    {r.group} — {r.units} Units

                  </h3>

                  <p>Request ID: {r.id}</p>

                  <p>Component: {r.component}</p>

                  <p>Urgency: {r.urgency}</p>

                  <p>Location: {r.location}</p>

                  <p>

                    Submitted: {r.date || "Unavailable"}

                  </p>

                  <span
                    className="pending-badge"
                    style={{
                      color: p.coverage === 100
                        ? "#15803d"
                        : "#b45309"
                    }}
                  >

                    {p.status}

                  </span>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fit, minmax(110px, 1fr))",
                      gap: "12px",
                      margin: "24px 0"
                    }}
                  >

                    {[

                      ["Required", p.required, "#0f172a"],

                      ["Reserved", p.accepted, "#16a34a"],

                      ["Pending", p.pending, "#d97706"],

                      ["Remaining", p.remaining, "#dc2626"]

                    ].map(([label, value, color]) => (

                      <div
                        key={label}
                        style={{
                          padding: "15px",
                          borderRadius: "10px",
                          background: "#f8fafc",
                          border: "1px solid #e2e8f0"
                        }}
                      >

                        <p>{label}</p>

                        <h2 style={{ color }}>

                          {value}

                        </h2>

                      </div>

                    ))}

                  </div>

                  <strong>

                    Reservation Coverage: {p.coverage}%

                  </strong>

                  <div
                    style={{
                      height: "12px",
                      background: "#e2e8f0",
                      borderRadius: "20px",
                      overflow: "hidden",
                      margin: "12px 0 24px"
                    }}
                  >

                    <div
                      style={{
                        height: "100%",
                        width: `${p.coverage}%`,
                        background: "#16a34a",
                        transition: "width 0.3s"
                      }}
                    />

                  </div>

                  {p.coverage === 100 && (

                    <div
                      style={{
                        padding: "16px",
                        borderRadius: "10px",
                        background: "#dcfce7",
                        color: "#166534",
                        marginBottom: "20px",
                        display: "flex",
                        alignItems: "center",
                        gap: "10px"
                      }}
                    >

                      <CheckCircle size={24} />

                      <div>

                        <strong>

                          Blood Requirement Fully Reserved

                        </strong>

                        <p>

                          All required units are confirmed
                          in the prototype inventory.

                        </p>

                      </div>

                    </div>

                  )}

                  {p.allocations.length > 0 && (

                    <h3>

                      Blood Bank Allocation Tracking

                    </h3>

                  )}

                  {p.allocations.map(item => (

                    <div
                      key={item.id}
                      style={{
                        border: "1px solid #e2e8f0",
                        padding: "16px",
                        borderRadius: "10px",
                        marginTop: "12px"
                      }}
                    >

                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "12px"
                        }}
                      >

                        <strong>

                          {item.bankName}

                        </strong>

                        <span
                          style={{
                            fontWeight: "bold",
                            color:
                              item.status === "Accepted"
                                ? "#16a34a"
                                : item.status === "Rejected"
                                  ? "#dc2626"
                                  : "#d97706"
                          }}
                        >

                          {item.status}

                        </span>

                      </div>

                      <p>

                        {item.bloodGroup} — {item.units} Units

                      </p>

                      <p>

                        Component: {item.component}

                      </p>

                      {item.isAlternative && (

                        <div
                          style={{
                            background: "#dbeafe",
                            color: "#1d4ed8",
                            padding: "10px",
                            borderRadius: "8px",
                            marginTop: "10px"
                          }}
                        >

                          <RefreshCw size={16} />

                          {" "}Automatically Reallocated Source

                        </div>

                      )}

                    </div>

                  ))}

                  {p.coverage < 100 &&
                    p.allocations.length === 0 &&
                    r.status === "Pending" && (

                      <button
                        className="primary-btn"
                        style={{ marginTop: "20px" }}
                        onClick={() => openRequest(r)}
                      >

                        View Matching Results

                      </button>

                    )}

                </div>

              );

            })}

          </div>

        )}

        {/* BLOOD BANK MAP */}

        {page === "Blood Bank Map" && (

          <>

            <p style={{
              color: "#92400e",
              background: "#fffbeb",
              padding: "12px",
              borderRadius: "8px",
              marginBottom: "15px"
            }}>

              Demonstration map using simulated blood bank data.

            </p>

            <BloodBankMap />

          </>

        )}

        {/* ANALYTICS DASHBOARD */}

        {page === "Analytics" && (

          <>

            <p style={{
              color: "#92400e",
              background: "#fffbeb",
              padding: "12px",
              borderRadius: "8px",
              marginBottom: "15px"
            }}>

              Request tracking uses backend records.
              Some inventory analytics may use simulated data.

            </p>

            <AnalyticsDashboard
              requests={requests}
              liveRequests={liveRequests}
            />

          </>

        )}

        {/* NOTIFICATIONS */}

        {page === "Notifications" && (

          <div className="dashboard-panel">

            <h2>Emergency Notifications</h2>

            <button
              className="primary-btn"
              onClick={refreshRequests}
              disabled={loading}
              style={{ marginBottom: "20px" }}
            >

              <RefreshCw size={18} />

              Refresh Notifications

            </button>

            {notifications.length === 0 && (

              <p>No notifications yet.</p>

            )}

            {notifications.map(item => (

              <div
                key={item.id}
                className="request-card"
                style={{ marginBottom: "15px" }}
              >

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px"
                  }}
                >

                  {item.status === "Accepted" ? (

                    <CheckCircle color="#16a34a" />

                  ) : item.status === "Rejected" ? (

                    <XCircle color="#dc2626" />

                  ) : (

                    <RefreshCw color="#2563eb" />

                  )}

                  <strong>

                    {item.bankName} — {item.status}

                  </strong>

                </div>

                <p>

                  Request ID: {item.hospitalRequestId}

                </p>

                <p>

                  {item.units} units of {item.bloodGroup}

                </p>

                {item.isAlternative && (

                  <p style={{ color: "#2563eb" }}>

                    Automatically generated alternative
                    allocation.

                  </p>

                )}

                {item.createdAt && (

                  <small>

                    {new Date(
                      item.createdAt
                    ).toLocaleString()}

                  </small>

                )}

              </div>

            ))}

          </div>

        )}

        {/* PROTOTYPE NOTICE */}

        <div
          style={{
            padding: "15px",
            marginTop: "25px",
            borderRadius: "8px",
            background: "#fffbeb",
            color: "#92400e",
            fontSize: "13px"
          }}
        >

          <AlertTriangle size={16} />

          {" "}Prototype Mode: Emergency requests and
          allocation tracking use the backend database.
          No actual blood stock is reserved.
          Clinical verification is required.

        </div>

      </main>

    </div>

  );

}
