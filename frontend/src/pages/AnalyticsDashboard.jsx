import { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";

import {
  Activity,
  Droplets,
  CheckCircle,
  RefreshCw,
  BarChart3
} from "lucide-react";

import { getRequests } from "../services/requestService";
import { getInventory } from "../services/inventoryService";

import "./Hospital.css";

export default function AnalyticsDashboard() {
  const [requests, setRequests] = useState(getRequests);
  const [banks, setBanks] = useState(getInventory);

  const refresh = () => {
    setRequests(getRequests());
    setBanks(getInventory());
  };

  useEffect(() => {
    window.addEventListener(
      "lifelink-requests-updated",
      refresh
    );

    window.addEventListener("storage", refresh);

    return () => {
      window.removeEventListener(
        "lifelink-requests-updated",
        refresh
      );

      window.removeEventListener("storage", refresh);
    };
  }, []);

  const accepted = requests.filter(
    r => r.status === "Accepted"
  );

  const rejected = requests.filter(
    r => r.status === "Rejected"
  );

  const pending = requests.filter(
    r => r.status === "Pending"
  );

  const reservedUnits = accepted.reduce(
    (sum, r) => sum + Number(r.units), 0
  );

  const totalRequests = new Set(
    requests.map(r => r.hospitalRequestId)
  ).size;

  const responseRate =
    accepted.length + rejected.length > 0
      ? Math.round(
          accepted.length /
          (accepted.length + rejected.length) * 100
        )
      : 0;

  const availableBanks = banks.filter(
    b => b.units > 0
  ).length;

  const availableUnits = banks.reduce(
    (sum, b) => sum + Number(b.units), 0
  );

  const bankData = banks.map(bank => ({
    name: bank.name.replace("Demo Blood Bank ", "Bank "),

    Reserved: accepted
      .filter(r => String(r.bankId) === String(bank.id))
      .reduce((sum, r) => sum + Number(r.units), 0),

    Rejected: rejected
      .filter(r => String(r.bankId) === String(bank.id))
      .reduce((sum, r) => sum + Number(r.units), 0),

    Available: Number(bank.units)
  }));

  const stockData = [
    {
      name: "Available Banks",
      value: availableBanks
    },
    {
      name: "Out of Stock",
      value: banks.length - availableBanks
    }
  ];

  const statusData = [
    { name: "Accepted", value: accepted.length },
    { name: "Rejected", value: rejected.length },
    { name: "Pending", value: pending.length }
  ];

  const stats = [
    ["Coordinated Requests", totalRequests, Activity, "#2563eb"],
    ["Reserved Units", reservedUnits, Droplets, "#16a34a"],
    ["Available Units", availableUnits, Droplets, "#dc2626"],
    ["Allocation Acceptance", `${responseRate}%`, CheckCircle, "#16a34a"],
    ["Pending Allocations", pending.length, Activity, "#d97706"],
    ["Rejected Allocations", rejected.length, RefreshCw, "#dc2626"]
  ];

  return (
    <div>

      <div className="dashboard-panel">
        <h2>
          <BarChart3 size={26} />
          {" "}Intelligent Analytics Dashboard
        </h2>

        <p>
          Monitor emergency blood coordination,
          allocation performance and stock availability.
        </p>

        <button
          className="primary-btn"
          onClick={refresh}
          style={{ marginTop: "15px" }}
        >
          <RefreshCw size={18} />
          Refresh Analytics
        </button>
      </div>

      <div className="dashboard-stats">
        {stats.map(([label, value, Icon, color]) => (
          <div className="dashboard-stat" key={label}>
            <Icon size={28} color={color} />
            <p>{label}</p>
            <h2>{value}</h2>
          </div>
        ))}
      </div>

      <div className="dashboard-panel">
        <h2>Blood Bank Allocation Analysis</h2>

        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={bankData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Legend />

            <Bar
              dataKey="Reserved"
              fill="#16a34a"
              radius={[5, 5, 0, 0]}
            />

            <Bar
              dataKey="Rejected"
              fill="#dc2626"
              radius={[5, 5, 0, 0]}
            />

            <Bar
              dataKey="Available"
              fill="#2563eb"
              radius={[5, 5, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
          gap: "20px"
        }}
      >

        <div className="dashboard-panel">
          <h2>Blood Bank Availability</h2>

          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={stockData}
                dataKey="value"
                nameKey="name"
                outerRadius={95}
                innerRadius={50}
                label
              >
                <Cell fill="#16a34a" />
                <Cell fill="#dc2626" />
              </Pie>

              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="dashboard-panel">
          <h2>Allocation Request Status</h2>

          {requests.length === 0 ? (
            <p>No allocation requests available.</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={95}
                  innerRadius={50}
                  label
                >
                  <Cell fill="#16a34a" />
                  <Cell fill="#dc2626" />
                  <Cell fill="#f59e0b" />
                </Pie>

                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

      </div>

      <div
        style={{
          background: "#fffbeb",
          color: "#92400e",
          padding: "15px",
          borderRadius: "10px",
          marginTop: "20px"
        }}
      >
        Demo Mode: Analytics are calculated from
        browser-stored allocation requests and simulated
        blood inventory. These are not clinical outcomes.
      </div>

    </div>
  );
}