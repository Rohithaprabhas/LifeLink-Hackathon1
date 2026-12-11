
import { useState, useEffect } from "react";

import {
  Droplets,
  CheckCircle,
  AlertTriangle,
  ShieldCheck,
  Building2,
  MapPin,
  RefreshCw,
  Activity
} from "lucide-react";

import api from "../services/api";

import "./Hospital.css";
import "./MatchingResults.css";

export default function MatchingResults({ request }) {

  const [result, setResult] = useState(null);
  const [allocations, setAllocations] = useState([]);
  const [requestStatus, setRequestStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [reserving, setReserving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const required = Number(request.units);

  const getError = (err) => {
    const detail = err.response?.data?.detail;

    if (typeof detail === "string") return detail;

    if (Array.isArray(detail)) {
      return detail.map(item => item.msg).join(", ");
    }

    return err.message || "Unable to connect to server.";
  };

  // LOAD MATCHING AND ALLOCATION DATA

  const loadMatching = async () => {

    setLoading(true);
    setError("");

    try {

      const tracking = await api.get(
        `/allocations/request/${request.id}`
      );

      const existing = tracking.data.allocations || [];

      const status = tracking.data.request_status;

      setAllocations(existing);
      setRequestStatus(status);

      if (existing.length === 0 && status === "Pending") {

        const response = await api.get(
          `/matching/${request.id}`
        );

        setResult(response.data);

      } else {

        setResult(null);

      }

    } catch (err) {

      setError(getError(err));

    } finally {

      setLoading(false);

    }

  };

  useEffect(() => {
    loadMatching();
  }, [request.id]);

  // RESERVE BLOOD THROUGH BACKEND

  const handleReserve = async () => {

    if (reserving || loading) return;

    setReserving(true);
    setError("");
    setMessage("");

    try {

      const response = await api.post(
        `/allocations/reserve/${request.id}`
      );

      const data = response.data;

      setMessage(
        `${data.reserved_units} units held in prototype inventory. Waiting for blood bank confirmation.`
      );

      await loadMatching();

    } catch (err) {

      const message = getError(err);

      await loadMatching();

      setError(message);

    } finally {

      setReserving(false);

    }

  };

  const accepted = allocations
    .filter(a => a.status === "Accepted")
    .reduce(
      (sum, a) => sum + Number(a.allocated_units),
      0
    );

  const pending = allocations
    .filter(a => a.status === "Pending")
    .reduce(
      (sum, a) => sum + Number(a.allocated_units),
      0
    );

  const matched = allocations.length > 0
    ? accepted + pending
    : Number(result?.matched_units || 0);

  const remaining = Math.max(0, required - matched);

  const coverage = required > 0
    ? Math.min(100, Math.round(matched / required * 100))
    : 0;

  const plan = result?.allocation_plan || [];

  const sources = allocations.length > 0
    ? new Set(
        allocations
          .filter(a => a.status !== "Rejected")
          .map(a => a.bank_id)
      ).size
    : result?.sources_required || 0;

  return (

    <div className="matching-results">

      {/* REQUEST DETAILS */}

      <div className="dashboard-panel">

        <h2>
          <Droplets color="#dc2626" />
          {" "}Intelligent Blood Matching
        </h2>

        <p>
          Backend-powered multi-source blood allocation.
        </p>

        <div style={{
          background: "#fef2f2",
          padding: "20px",
          borderRadius: "12px",
          marginTop: "20px"
        }}>

          <h3>
            {request.group} — {required} Units
          </h3>

          <p>Request ID: {request.id}</p>

          <p>Component: {request.component}</p>

          <p>Urgency: {request.urgency}</p>

          <p>Location: {request.location}</p>

          <p>
            Status: {requestStatus || "Loading"}
          </p>

        </div>

      </div>

      {error && (

        <div role="alert" style={{
          background: "#fef2f2",
          color: "#b91c1c",
          padding: "15px",
          borderRadius: "10px",
          marginBottom: "20px"
        }}>

          <AlertTriangle size={20} />
          {" "}{error}

        </div>

      )}

      {message && (

        <div style={{
          background: "#dcfce7",
          color: "#166534",
          padding: "15px",
          borderRadius: "10px",
          marginBottom: "20px"
        }}>

          <CheckCircle size={20} />
          {" "}{message}

        </div>

      )}

      <button
        className="primary-btn"
        onClick={loadMatching}
        disabled={loading || reserving}
        style={{ marginBottom: "20px" }}
      >

        <RefreshCw size={18} />

        {loading ? "Loading..." : "Refresh Matching"}

      </button>

      {loading && (

        <div className="dashboard-panel">

          <Activity size={24} color="#dc2626" />

          <p>Analyzing blood inventory...</p>

        </div>

      )}

      {!loading && !error && (

        <>

          {/* MATCHING STATISTICS */}

          <div className="dashboard-stats">

            {[

              ["Required Units", required, "#2563eb"],

              [
                allocations.length > 0
                  ? "Held & Confirmed"
                  : "Matched Units",
                matched,
                "#16a34a"
              ],

              ["Remaining Units", remaining, "#dc2626"],

              ["Blood Sources", sources, "#d97706"]

            ].map(([label, value, color]) => (

              <div
                className="dashboard-stat"
                key={label}
              >

                <Droplets color={color} size={28} />

                <p>{label}</p>

                <h2>{value}</h2>

              </div>

            ))}

          </div>

          {/* FULFILLMENT PROGRESS */}

          <div className="dashboard-panel">

            <h2>
              {allocations.length > 0
                ? "Allocation Coverage"
                : "Matching Coverage"}
            </h2>

            <h1 style={{
              color: coverage === 100
                ? "#16a34a"
                : "#d97706"
            }}>

              {coverage}%

            </h1>

            <div style={{
              height: "15px",
              background: "#e2e8f0",
              borderRadius: "20px",
              overflow: "hidden",
              margin: "20px 0"
            }}>

              <div style={{
                width: `${coverage}%`,
                height: "100%",
                background: coverage === 100
                  ? "#16a34a"
                  : "#d97706",
                transition: "width 0.3s"
              }} />

            </div>

            <p>

              {coverage === 100
                ? "Complete requirement covered."
                : `${remaining} additional units required.`}

            </p>

            {allocations.length > 0 && (

              <div>

                <p>Confirmed Units: {accepted}</p>

                <p>Awaiting Confirmation: {pending}</p>

              </div>

            )}

          </div>

          {/* RECOMMENDED ALLOCATION PLAN */}

          {allocations.length === 0 && (

            <div className="dashboard-panel">

              <h2>Recommended Allocation Plan</h2>

              <p>

                Greedy multi-source allocation prioritizes
                matching blood group, component,
                locality and available stock.

              </p>

              {plan.length === 0 && (

                <p style={{ color: "#dc2626" }}>

                  No suitable stock currently available.

                </p>

              )}

              {plan.map((bank, index) => (

                <div
                  className="request-card"
                  key={bank.inventory_id}
                  style={{
                    marginTop: "20px",
                    padding: "20px"
                  }}
                >

                  <h3>

                    <Building2 size={22} color="#dc2626" />

                    {" "}{bank.bank_name}

                  </h3>

                  <p>

                    <MapPin size={16} />

                    {" "}{bank.location || "Location unavailable"}

                  </p>

                  <p>Priority: {index + 1}</p>

                  <p>Blood Group: {bank.blood_group}</p>

                  <p>Component: {bank.component}</p>

                  <p>

                    Available Stock: {bank.available_units} Units

                  </p>

                  <h2 style={{ color: "#16a34a" }}>

                    {bank.proposed_units} Units

                  </h2>

                  <span className="reserved-badge">

                    Recommended Allocation

                  </span>

                  <div style={{
                    background: "#eff6ff",
                    color: "#1e40af",
                    padding: "12px",
                    borderRadius: "8px",
                    marginTop: "15px"
                  }}>

                    <strong>Why this blood bank?</strong>

                    <p>{bank.reason}</p>

                  </div>

                </div>

              ))}

              {matched > 0 &&
                requestStatus === "Pending" && (

                <button
                  className="auth-submit"
                  onClick={handleReserve}
                  disabled={reserving || loading}
                  style={{ marginTop: "25px" }}
                >

                  <ShieldCheck size={20} />

                  {" "}

                  {reserving
                    ? "Reserving Stock..."
                    : "Send Allocation Requests"}

                </button>

              )}

            </div>

          )}

          {/* EXISTING ALLOCATIONS */}

          {allocations.length > 0 && (

            <div className="dashboard-panel">

              <h2>Blood Bank Allocation Tracking</h2>

              <p>

                Refresh to view blood bank responses
                and automatic alternative allocations.

              </p>

              {allocations.map(item => (

                <div
                  className="request-card"
                  key={item.allocation_id}
                  style={{
                    marginTop: "15px",
                    padding: "20px"
                  }}
                >

                  <h3>

                    <Building2 size={20} />

                    {" "}{item.bank_name}

                  </h3>

                  <p>

                    {item.blood_group} — {item.allocated_units} Units

                  </p>

                  <p>Component: {item.component}</p>

                  <span
                    className="pending-badge"
                    style={{
                      color:
                        item.status === "Accepted"
                          ? "#15803d"
                          : item.status === "Rejected"
                            ? "#dc2626"
                            : "#d97706"
                    }}
                  >

                    {item.status}

                  </span>

                </div>

              ))}

              {accepted >= required && (

                <div style={{
                  background: "#dcfce7",
                  color: "#166534",
                  padding: "20px",
                  borderRadius: "10px",
                  marginTop: "20px"
                }}>

                  <CheckCircle size={25} />

                  <h3>Blood Requirement Fully Confirmed</h3>

                  <p>

                    All required units have been confirmed
                    in the prototype system.

                  </p>

                </div>

              )}

              {remaining > 0 && (

                <div style={{
                  background: "#fffbeb",
                  color: "#92400e",
                  padding: "15px",
                  borderRadius: "10px",
                  marginTop: "20px"
                }}>

                  <AlertTriangle size={20} />

                  {" "}Additional blood sources required.
                  Current request is not fully covered.

                </div>

              )}

            </div>

          )}

        </>

      )}

      <div style={{
        background: "#fffbeb",
        color: "#92400e",
        padding: "15px",
        borderRadius: "10px",
        marginTop: "20px"
      }}>

        <AlertTriangle size={16} />

        {" "}Hackathon prototype. All blood inventory
        and reservations are simulated. Clinical
        compatibility and availability must be
        verified by qualified professionals.

      </div>

    </div>

  );

}
