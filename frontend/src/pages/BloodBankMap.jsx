
import { useState, useEffect } from "react";

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup
} from "react-leaflet";

import {
  MapPin,
  Droplets,
  RefreshCw,
  Search,
  Filter,
  RotateCcw
} from "lucide-react";

import { getInventory } from "../services/inventoryService";

import "leaflet/dist/leaflet.css";

const locations = {
  1: [16.5062, 80.6480],
  2: [16.5190, 80.6630],
  3: [16.4900, 80.6700],
  4: [16.5350, 80.6900],
  5: [16.5100, 80.6250]
};

const MAP_CENTER = [16.515, 80.655];
const MAP_BOUNDS = [[16.38, 80.43], [16.65, 80.88]];

const inputStyle = {
  width: "100%",
  padding: "12px",
  border: "1px solid #cbd5e1",
  borderRadius: "8px",
  background: "#ffffff",
  color: "#0f172a",
  boxSizing: "border-box",
  marginTop: "8px"
};

export default function BloodBankMap() {

  const [banks, setBanks] = useState(getInventory);

  const [mapResetKey, setMapResetKey] = useState(0);
  const [search, setSearch] = useState("");
  const [bloodGroup, setBloodGroup] = useState("All");
  const [component, setComponent] = useState("All");
  const [stock, setStock] = useState("All");
  const [sortBy, setSortBy] = useState("Nearest");

  const refresh = () => {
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

      window.removeEventListener(
        "storage",
        refresh
      );
    };

  }, []);

  const available = banks.filter(
    bank => bank.units > 0
  ).length;

  const filteredBanks = banks
    .filter(bank => {

      const matchesSearch = bank.name
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      const matchesGroup =
        bloodGroup === "All" ||
        bank.group === bloodGroup;

      const matchesComponent =
        component === "All" ||
        bank.component === component;

      const matchesStock =
        stock === "All" ||
        (stock === "Available" && bank.units > 0) ||
        (stock === "Unavailable" && bank.units <= 0);

      return (
        matchesSearch &&
        matchesGroup &&
        matchesComponent &&
        matchesStock
      );
    })
    .sort((a, b) => {

      if (sortBy === "Nearest") {
        return a.distance - b.distance;
      }

      if (sortBy === "Highest Stock") {
        return b.units - a.units;
      }

      if (sortBy === "Lowest Stock") {
        return a.units - b.units;
      }

      return a.name.localeCompare(b.name);
    });

  const resetFilters = () => {
    setMapResetKey(key => key + 1);
    setSearch("");
    setBloodGroup("All");
    setComponent("All");
    setStock("All");
    setSortBy("Nearest");
  };

  return (

    <div className="dashboard-panel">

      <h2>
        <MapPin size={24} />
        {" "}Interactive Blood Bank Map
      </h2>

      <p>
        Explore simulated blood bank locations,
        search blood availability and filter
        suitable blood sources.
      </p>

      {/* STOCK SUMMARY */}

      <div
        style={{
          display: "flex",
          gap: "20px",
          flexWrap: "wrap",
          margin: "20px 0"
        }}
      >

        <strong>
          Total Blood Banks: {banks.length}
        </strong>

        <strong style={{ color: "green" }}>
          Available Banks: {available}
        </strong>

        <strong style={{ color: "red" }}>
          Out of Stock: {banks.length - available}
        </strong>

      </div>

      {/* SMART FILTERS */}

      <div
        style={{
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          padding: "24px",
          marginBottom: "24px"
        }}
      >

        <h3
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            marginBottom: "20px"
          }}
        >
          <Filter size={22} color="#dc2626" />
          Smart Blood Bank Filters
        </h3>

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "20px"
          }}
        >

          <label>

            <strong>
              <Search size={16} />
              {" "}Search Blood Bank
            </strong>

            <input
              type="text"
              placeholder="Enter blood bank name"
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={inputStyle}
            />

          </label>

          <label>

            <strong>Blood Group</strong>

            <select
              value={bloodGroup}
              onChange={e => setBloodGroup(e.target.value)}
              style={inputStyle}
            >

              <option value="All">All Blood Groups</option>

              {[
                "A+", "A-",
                "B+", "B-",
                "AB+", "AB-",
                "O+", "O-"
              ].map(group => (

                <option key={group} value={group}>
                  {group}
                </option>

              ))}

            </select>

          </label>

          <label>

            <strong>Blood Component</strong>

            <select
              value={component}
              onChange={e => setComponent(e.target.value)}
              style={inputStyle}
            >

              <option value="All">All Components</option>
              <option>Packed Red Blood Cells</option>
              <option>Platelets</option>
              <option>Plasma</option>
              <option>Whole Blood</option>

            </select>

          </label>

          <label>

            <strong>Stock Availability</strong>

            <select
              value={stock}
              onChange={e => setStock(e.target.value)}
              style={inputStyle}
            >

              <option value="All">All Blood Banks</option>
              <option value="Available">Available Only</option>
              <option value="Unavailable">Out of Stock</option>

            </select>

          </label>

          <label>

            <strong>Sort Blood Banks</strong>

            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              style={inputStyle}
            >

              <option>Nearest</option>
              <option>Highest Stock</option>
              <option>Lowest Stock</option>
              <option>Name</option>

            </select>

          </label>

        </div>

        <div
          style={{
            display: "flex",
            gap: "12px",
            flexWrap: "wrap",
            marginTop: "24px"
          }}
        >

          <button
            className="primary-btn"
            onClick={refresh}
          >
            <RefreshCw size={18} />
            Refresh Blood Stock
          </button>

          <button
            onClick={resetFilters}
            style={{
              background: "#ffffff",
              color: "#dc2626",
              border: "1px solid #dc2626",
              padding: "12px 20px",
              borderRadius: "8px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontWeight: "600"
            }}
          >
            <RotateCcw size={18} />
            Reset Filters
          </button>

        </div>

      </div>

      {/* FILTER RESULTS */}

      <div
        style={{
          background: "#eff6ff",
          color: "#1d4ed8",
          padding: "14px",
          borderRadius: "8px",
          marginBottom: "20px"
        }}
      >

        <strong>
          Showing {filteredBanks.length} of {banks.length}
          {" "}blood banks
        </strong>

      </div>

      {/* INTERACTIVE MAP */}

      <MapContainer
        key={mapResetKey}
        center={MAP_CENTER}
        zoom={13}
        minZoom={12}
        maxZoom={18}
        maxBounds={MAP_BOUNDS}
        maxBoundsViscosity={1}
        scrollWheelZoom={false}
        style={{
          height: "450px",
          width: "100%",
          borderRadius: "14px",
          zIndex: 0
        }}
      >

        <TileLayer
          noWrap={true}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {filteredBanks
          .filter(bank => locations[bank.id])
          .map(bank => (

            <CircleMarker
              key={bank.id}
              center={locations[bank.id]}
              radius={13}
              pathOptions={{
                color: bank.units > 0
                  ? "#15803d"
                  : "#dc2626",

                fillColor: bank.units > 0
                  ? "#22c55e"
                  : "#ef4444",

                fillOpacity: 0.9
              }}
            >

              <Popup>

                <h3>{bank.name}</h3>

                <p>Blood Group: {bank.group}</p>

                <p>Component: {bank.component}</p>

                <p>Available Units: {bank.units}</p>

                <p>
                  Reserved Units: {bank.reservedUnits || 0}
                </p>

                <p>
                  Demo Distance: {bank.distance} km
                </p>

                <strong
                  style={{
                    color: bank.units > 0
                      ? "green"
                      : "red"
                  }}
                >
                  {bank.units > 0
                    ? "Stock Available"
                    : "Out of Stock"}
                </strong>

              </Popup>

            </CircleMarker>

          ))}

      </MapContainer>

      {/* MAP LEGEND */}

      <div
        style={{
          display: "flex",
          gap: "25px",
          flexWrap: "wrap",
          marginTop: "20px"
        }}
      >

        <span>🟢 Stock Available</span>
        <span>🔴 Out of Stock</span>

      </div>

      {/* BLOOD BANK LIST */}

      <h2 style={{ marginTop: "30px" }}>
        Blood Bank Availability
      </h2>

      {filteredBanks.length === 0 && (

        <div
          style={{
            background: "#fff7ed",
            color: "#9a3412",
            padding: "24px",
            borderRadius: "10px",
            textAlign: "center"
          }}
        >

          <h3>No Matching Blood Banks Found</h3>

          <p>
            Try changing the blood group,
            component or stock filters.
          </p>

          <button
            className="primary-btn"
            onClick={resetFilters}
          >
            Reset Filters
          </button>

        </div>

      )}

      {filteredBanks.map(bank => (

        <div
          className="request-card"
          key={bank.id}
        >

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px"
            }}
          >

            <h3>
              <Droplets size={20} />
              {" "}{bank.name}
            </h3>

            <span
              style={{
                background: bank.units > 0
                  ? "#dcfce7"
                  : "#fee2e2",

                color: bank.units > 0
                  ? "#15803d"
                  : "#dc2626",

                padding: "7px 14px",
                borderRadius: "20px",
                fontSize: "13px",
                fontWeight: "600"
              }}
            >

              {bank.units > 0
                ? "Stock Available"
                : "Out of Stock"}

            </span>

          </div>

          <p>Blood Group: {bank.group}</p>

          <p>Component: {bank.component}</p>

          <p>Demo Distance: {bank.distance} km</p>

          <p>

            Available Units:{" "}

            <strong
              style={{
                color: bank.units > 0
                  ? "green"
                  : "red"
              }}
            >
              {bank.units}
            </strong>

          </p>

          <p>
            Reserved Units: {bank.reservedUnits || 0}
          </p>

        </div>

      ))}

      {/* DEMO DISCLAIMER */}

      <p
        style={{
          background: "#fffbeb",
          padding: "15px",
          borderRadius: "8px",
          color: "#92400e",
          marginTop: "20px"
        }}
      >

        Demo Mode: Blood bank locations, distances
        and inventory are simulated.
        This map is not intended for real emergency
        navigation. Clinical verification is required.

      </p>

    </div>

  );
}
