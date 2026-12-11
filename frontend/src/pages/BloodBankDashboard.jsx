
import { useState, useEffect } from "react";
import {
  HeartPulse,
  LayoutDashboard,
  Droplets,
  ClipboardList,
  ShieldCheck,
  Bell,
  LogOut,
  CheckCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Package
} from "lucide-react";

import api from "../services/api";
import { logoutUser } from "../services/authService";

import "./Hospital.css";
import "./BloodBank.css";

export default function BloodBankDashboard({ user, onLogout }) {
  const [page, setPage] = useState("Dashboard");
  const [requests, setRequests] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const pendingRequests = requests.filter(
    r => r.status === "Pending"
  );

  const acceptedRequests = requests.filter(
    r => r.status === "Accepted"
  );

  const rejectedRequests = requests.filter(
    r => r.status === "Rejected"
  );

  const totalUnits = inventory.reduce(
    (sum, item) => sum + item.totalUnits, 0
  );

  const availableUnits = inventory.reduce(
    (sum, item) => sum + item.units, 0
  );

  const reservedUnits = inventory.reduce(
    (sum, item) => sum + item.reservedUnits, 0
  );

  const navigation = [
    ["Dashboard", LayoutDashboard],
    ["Blood Inventory", Droplets],
    ["Incoming Requests", ClipboardList],
    ["Reservations", ShieldCheck],
    ["Notifications", Bell]
  ];

  const refreshData = async () => {
    setError("");

    try {
      const [stock, incoming] = await Promise.all([
        api.get("/inventory/my-stock"),
        api.get("/bank-responses/incoming")
      ]);

      const stockItems = Array.isArray(stock.data)
        ? stock.data
        : stock.data.inventory ??
          stock.data.stock ??
          stock.data.results ??
          stock.data.items;

      if (!Array.isArray(stockItems)) {
        throw new Error("Unexpected inventory response.");
      }

      setInventory(stockItems.map(i => ({
        id: i.id,
        group: i.blood_group,
        component: i.component,
        units: Number(i.available_units || 0),
        reservedUnits: Number(i.reserved_units || 0),
        totalUnits:
          Number(i.available_units || 0) +
          Number(i.reserved_units || 0)
      })));

      setRequests(incoming.data.requests.map(r => ({
        id: r.allocation_id,
        hospitalRequestId: r.request_id,
        hospitalName: r.hospital_name,
        bloodGroup: r.blood_group,
        component: r.component,
        units: r.allocated_units,
        urgency: r.urgency,
        location: r.location,
        status: r.status
      })));

    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : err.message || "Unable to load backend data."
      );
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const respondToRequest = async (request, decision) => {
    if (busy || request.status !== "Pending") return;

    setBusy(true);
    setError("");

    try {
      const response = await api.post(
        `/bank-responses/respond/${request.id}`,
        { decision }
      );

      const result = response.data;

      let message =
        `${request.units} units of ${request.bloodGroup} ` +
        `for request ${request.hospitalRequestId}: ${decision}.`;

      if (decision === "Rejected") {
        const reallocated =
          result.automatic_reallocation?.reallocated_units || 0;

        message += reallocated > 0
          ? ` ${reallocated} units reallocated to alternative sources.`
          : " No additional units reallocated.";
      }

      setNotifications(prev => [message, ...prev]);

      await refreshData();

    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Unable to process allocation."
      );

    } finally {
      setBusy(false);
    }
  };

  const handleAccept = request =>
    respondToRequest(request, "Accepted");

  const handleReject = request =>
    respondToRequest(request, "Rejected");

  const handleLogout = () => {
    logoutUser();
    onLogout();
  };

  const renderInventory = () => (
    <div className="blood-stock-grid">

      {inventory.length === 0 && (
        <p>No inventory records available.</p>
      )}

      {inventory.map(item => (
        <div className="blood-stock-card" key={item.id}>

          <Droplets size={30} color="#dc2626" />

          <h2>{item.group}</h2>

          <p>{item.component}</p>

          <div style={{
            marginTop: "20px",
            width: "100%",
            textAlign: "left"
          }}>

            <p>
              Total Stock: <b>{item.totalUnits} Units</b>
            </p>

            <p style={{ color: "#d97706" }}>
              Reserved Stock: <b>{item.reservedUnits} Units</b>
            </p>

            <p style={{ color: "#16a34a" }}>
              Available Stock: <b>{item.units} Units</b>
            </p>

          </div>

          <div style={{
            width: "100%",
            height: "12px",
            background: "#e2e8f0",
            borderRadius: "10px",
            overflow: "hidden",
            marginTop: "15px"
          }}>

            <div style={{
              width: `${
                item.totalUnits > 0
                  ? (item.units / item.totalUnits) * 100
                  : 0
              }%`,
              height: "100%",
              background: "#16a34a",
              transition: "0.3s"
            }} />

          </div>

          {item.units === 0 ? (
            <span className="low-stock">
              Stock Unavailable
            </span>
          ) : item.units < 5 ? (
            <span className="low-stock">
              Low Stock
            </span>
          ) : (
            <span style={{
              color: "#15803d",
              fontWeight: "600",
              marginTop: "12px"
            }}>
              Stock Available
            </span>
          )}

        </div>
      ))}

    </div>
  );

  return (
    <div className="hospital-layout bloodbank-layout">

      <aside className="hospital-sidebar">

        <div className="dashboard-logo">
          <HeartPulse size={30} />
          LifeLink
        </div>

        <p className="sidebar-label">
          BLOOD BANK PORTAL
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

        <header className="dashboard-header">

          <div>
            <h1>{page}</h1>

            <p>
              Welcome, {user?.name || "Blood Bank"}
            </p>
          </div>

          <span className="demo-badge">
            Prototype Mode
          </span>

        </header>

        {error && (
          <div role="alert" style={{
            background: "#fef2f2",
            color: "#b91c1c",
            padding: "12px",
            borderRadius: "8px",
            marginBottom: "16px"
          }}>
            {error}
          </div>
        )}

        <div className="dashboard-panel">

          <h2>{user?.name || "Blood Bank"}</h2>

          <p className="bank-description">
            Inventory and emergency allocations
            for your authenticated blood bank account.
          </p>

          <button
            className="bank-primary"
            onClick={refreshData}
          >
            <RefreshCw size={18} />
            Refresh Data
          </button>

        </div>

        {/* DASHBOARD */}

        {page === "Dashboard" && (
          <>

            <div className="dashboard-stats">

              {[
                [
                  "Total Stock",
                  totalUnits,
                  Package,
                  "#2563eb"
                ],
                [
                  "Available Units",
                  availableUnits,
                  Droplets,
                  "#16a34a"
                ],
                [
                  "Reserved Units",
                  reservedUnits,
                  ShieldCheck,
                  "#d97706"
                ],
                [
                  "Incoming Requests",
                  pendingRequests.length,
                  ClipboardList,
                  "#dc2626"
                ]
              ].map(([label, value, Icon, color]) => (
                <div
                  className="dashboard-stat"
                  key={label}
                >
                  <Icon size={28} color={color} />
                  <p>{label}</p>
                  <h2>{value}</h2>
                </div>
              ))}

            </div>

            <div className="dashboard-panel">

              <h2>Smart Blood Stock Overview</h2>

              <p className="bank-description">
                Prototype inventory synchronized
                with the backend database.
              </p>

              {renderInventory()}

            </div>

            <div className="dashboard-panel">

              <h2>Emergency Requests</h2>

              <p>
                {pendingRequests.length} requests
                waiting for response.
              </p>

              <p>
                {acceptedRequests.length} accepted requests.
              </p>

              <p>
                {rejectedRequests.length} rejected requests.
              </p>

              <button
                className="bank-primary"
                onClick={() =>
                  setPage("Incoming Requests")
                }
              >
                View Incoming Requests
              </button>

            </div>

          </>
        )}

        {/* BLOOD INVENTORY */}

        {page === "Blood Inventory" && (

          <div className="dashboard-panel">

            <h2>Smart Blood Inventory</h2>

            <p className="bank-description">
              Stock is held when an allocation is created.
              Rejection releases the held stock.
            </p>

            <button
              className="bank-primary"
              onClick={refreshData}
              style={{ marginBottom: "20px" }}
            >
              <RefreshCw size={18} />
              Refresh Inventory
            </button>

            {renderInventory()}

          </div>

        )}

        {/* INCOMING REQUESTS */}

        {page === "Incoming Requests" && (

          <div className="dashboard-panel">

            <h2>Incoming Emergency Requests</h2>

            <button
              className="bank-primary"
              onClick={refreshData}
              style={{ marginBottom: "20px" }}
            >
              <RefreshCw size={18} />
              Refresh Requests
            </button>

            {requests.length === 0 && (
              <p>No incoming requests available.</p>
            )}

            {[...requests]
              .sort((a, b) => {

                const priority = {
                  Critical: 0,
                  High: 1,
                  Medium: 2,
                  Low: 3
                };

                return (
                  (priority[a.urgency] ?? 4) -
                  (priority[b.urgency] ?? 4)
                );

              })
              .map(request => (

                <div
                  className="bank-request-card"
                  key={request.id}
                >

                  <div className="bank-request-heading">

                    <h3>
                      {request.bloodGroup} — {request.units} Units
                    </h3>

                    <span
                      className="pending-badge"
                      style={{
                        color:
                          request.status === "Accepted"
                            ? "#15803d"
                            : request.status === "Rejected"
                            ? "#dc2626"
                            : "#b45309"
                      }}
                    >
                      {request.status}
                    </span>

                  </div>

                  <p>
                    Request ID: {request.hospitalRequestId}
                  </p>

                  <p>
                    Hospital: {request.hospitalName}
                  </p>

                  <p>
                    Hospital Location: {request.location}
                  </p>

                  <p>
                    Component: {request.component}
                  </p>

                  <p>
                    Urgency: {request.urgency}
                  </p>

                  {request.status === "Pending" && (
                    <>

                      <p style={{
                        color: "#15803d",
                        fontWeight: "600",
                        marginTop: "10px"
                      }}>
                        Stock held for this allocation
                      </p>

                      <div className="bank-actions">

                        <button
                          className="accept-btn"
                          disabled={busy}
                          onClick={() =>
                            handleAccept(request)
                          }
                        >
                          <CheckCircle size={18} />
                          {busy ? "Processing..." : "Confirm Allocation"}
                        </button>

                        <button
                          className="reject-btn"
                          disabled={busy}
                          onClick={() =>
                            handleReject(request)
                          }
                        >
                          <XCircle size={18} />
                          Reject Request
                        </button>

                      </div>

                    </>
                  )}

                </div>

              ))}

          </div>

        )}

        {/* RESERVATIONS */}

        {page === "Reservations" && (

          <div className="dashboard-panel">

            <h2>Smart Stock Reservations</h2>

            <p className="bank-description">
              Accepted allocations confirm
              previously held prototype stock.
            </p>

            {acceptedRequests.length === 0 && (
              <p>No confirmed reservations.</p>
            )}

            {acceptedRequests.map(request => (

              <div
                className="bank-request-card"
                key={request.id}
              >

                <h3>
                  {request.bloodGroup} — {request.units} Units
                </h3>

                <p>
                  Request ID: {request.hospitalRequestId}
                </p>

                <p>
                  Hospital: {request.hospitalName}
                </p>

                <p>
                  Hospital Location: {request.location}
                </p>

                <p>
                  Component: {request.component}
                </p>

                <span className="reserved-badge">
                  Demo Stock Reserved
                </span>

              </div>

            ))}

          </div>

        )}

        {/* NOTIFICATIONS */}

        {page === "Notifications" && (

          <div className="dashboard-panel">

            <h2>Notifications</h2>

            {notifications.length === 0 && (
              <p>No new notifications.</p>
            )}

            {notifications.map((message, index) => (

              <div
                className="bank-notification"
                key={index}
              >
                <Bell size={20} />
                <p>{message}</p>
              </div>

            ))}

          </div>

        )}

        <div className="demo-note">

          <AlertTriangle size={16} />

          Prototype stock reservation using backend
          database. No actual blood stock is reserved.
          Clinical verification is required.

        </div>

      </main>

    </div>
  );
}
