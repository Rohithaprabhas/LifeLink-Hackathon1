import { useState } from "react";
import HospitalLogin from "./pages/HospitalLogin";
import HospitalDashboard from "./pages/HospitalDashboard";
import BloodBankLogin from "./pages/BloodBankLogin";
import BloodBankDashboard from "./pages/BloodBankDashboard";

import {
  HeartPulse, Droplets, Hospital, MapPin,
  ShieldCheck, Clock, ArrowRight, Bell,
  Activity, RefreshCw, Menu, X
} from "lucide-react";

import "./App.css";

function App() {
  const [menu, setMenu] = useState(false);
  const [portal, setPortal] = useState("");
  const [hospitalUser, setHospitalUser] = useState(null);
  const [bloodBankUser, setBloodBankUser] = useState(null);

  if (hospitalUser) {
    return (
      <HospitalDashboard
        user={hospitalUser}
        onLogout={() => {
          setHospitalUser(null);
          setPortal("");
        }}
      />
    );
  }

  if (portal === "Hospital") {
    return (
      <HospitalLogin
        onBack={() => setPortal("")}
        onLogin={(user) => setHospitalUser(user)}
      />
    );
  }
    if (bloodBankUser) {
    return (
      <BloodBankDashboard
        user={bloodBankUser}
        onLogout={() => {
          setBloodBankUser(null);
          setPortal("");
        }}
      />
    );
  }

  if (portal === "Blood Bank") {
    return (
      <BloodBankLogin
        onBack={() => setPortal("")}
        onLogin={(user) => setBloodBankUser(user)}
      />
    );
  }

  const features = [
    {
      icon: Droplets,
      title: "Smart Blood Matching",
      description: "Find suitable blood sources based on group, component and availability."
    },
    {
      icon: Activity,
      title: "Multi-Source Allocation",
      description: "Combine available blood units from multiple blood banks."
    },
    {
      icon: MapPin,
      title: "Nearby Blood Banks",
      description: "Identify nearby blood sources using location-based matching."
    },
    {
      icon: RefreshCw,
      title: "Dynamic Reallocation",
      description: "Find alternative sources when a blood bank rejects a request."
    },
    {
      icon: ShieldCheck,
      title: "Smart Reservation",
      description: "Prevent duplicate allocation through coordinated stock reservations."
    },
    {
      icon: Bell,
      title: "Emergency Notifications",
      description: "Coordinate urgent requests and track confirmation status."
    }
  ];

  return (
    <div className="website">

      <nav className="navbar">
        <a href="#" className="logo">
          <HeartPulse size={34} />
          Life<span>Link</span>
        </a>

        <div className={`nav-links ${menu ? "open" : ""}`}>
          <a href="#home">Home</a>
          <a href="#features">Features</a>
          <a href="#how-it-works">How It Works</a>
          <a href="#portals">Portals</a>
          <button
            className="primary-btn"
            onClick={() => {
  setMenu(false);
  document.getElementById("portals")?.scrollIntoView({
    behavior: "smooth"
  });
}}
          >
            Login
          </button>
        </div>

        <button
          className="menu-btn"
          onClick={() => setMenu(!menu)}
          aria-label="Toggle navigation"
        >
          {menu ? <X /> : <Menu />}
        </button>
      </nav>

      <section className="hero" id="home">
        <div className="hero-content">
          <div className="hero-badge">
            <Activity size={17} />
            Intelligent Emergency Blood Coordination
          </div>

          <h1>
            Every Drop Counts.
            <br />
            <span>Every Second Matters.</span>
          </h1>

          <p>
            LifeLink connects hospitals and blood banks
            through intelligent blood matching, emergency
            coordination and multi-source allocation.
          </p>

          <div className="hero-buttons">
            <button
              className="primary-btn"
              onClick={() => setPortal("Hospital")}
            >
              <Droplets size={20} />
              Request Blood
              <ArrowRight size={18} />
            </button>

            <button
              className="secondary-btn"
              onClick={() => setPortal("Blood Bank")}
            >
              <Hospital size={20} />
              Blood Bank Portal
            </button>
          </div>

          <div className="trust">
            <ShieldCheck size={18} />
            Healthcare coordination prototype
          </div>
        </div>

        <div className="hero-visual">
          <div className="blood-circle">
            <Droplets size={110} strokeWidth={1.5} />
          </div>

          <div className="floating-card card-one">
            <HeartPulse color="#dc2626" />
            <div>
              <strong>Smart Matching</strong>
              <small>Intelligent recommendations</small>
            </div>
          </div>

          <div className="floating-card card-two">
            <Clock color="#16a34a" />
            <div>
              <strong>Emergency Ready</strong>
              <small>Faster coordination</small>
            </div>
          </div>
        </div>
      </section>

      <section className="stats">
        {[
          ["8", "Blood Groups"],
          ["24/7", "Designed for Emergencies"],
          ["2", "Dedicated Portals"],
          ["Multi", "Source Allocation"]
        ].map(([value, label]) => (
          <div className="stat" key={label}>
            <h2>{value}</h2>
            <p>{label}</p>
          </div>
        ))}
      </section>

      <section className="section" id="features">
        <div className="section-heading">
          <span>OUR FEATURES</span>
          <h2>Beyond Blood Availability</h2>
          <p>
            Intelligent solutions for emergency blood coordination.
          </p>
        </div>

        <div className="feature-grid">
          {features.map((feature) => (
            <div className="feature-card" key={feature.title}>
              <div className="feature-icon">
                <feature.icon size={28} />
              </div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section workflow" id="how-it-works">
        <div className="section-heading">
          <span>SIMPLE WORKFLOW</span>
          <h2>How LifeLink Works</h2>
        </div>

        <div className="steps">
          {[
            ["01", "Submit Request", "Enter blood group, component, units and urgency."],
            ["02", "Smart Matching", "Identify and rank suitable blood sources."],
            ["03", "Allocate Blood", "Recommend single or multiple blood banks."],
            ["04", "Confirm & Track", "Receive confirmation and monitor requests."]
          ].map(([number, title, description]) => (
            <div className="step" key={number}>
              <div className="step-number">{number}</div>
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section" id="portals">
        <div className="section-heading">
          <span>CONNECTED HEALTHCARE</span>
          <h2>Choose Your Portal</h2>
        </div>

        <div className="portal-grid">
          <div className="portal-card">
            <Hospital size={48} color="#dc2626" />
            <h2>Hospital Portal</h2>
            <p>
              Submit emergency requests, find blood
              sources and track allocations.
            </p>
            <button
              className="primary-btn"
              onClick={() => setPortal("Hospital")}
            >
              Enter Hospital Portal <ArrowRight size={18} />
            </button>
          </div>

          <div className="portal-card">
            <Droplets size={48} color="#dc2626" />
            <h2>Blood Bank Portal</h2>
            <p>
              Manage inventory, respond to requests
              and confirm blood reservations.
            </p>
            <button
              className="primary-btn"
              onClick={() => setPortal("Blood Bank")}
            >
              Enter Blood Bank Portal <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>

      <footer>
        <h2>LifeLink</h2>
        <p>Finding blood should not become another emergency.</p>
        <small>
          Hackathon prototype • Simulated data only.
          Clinical compatibility requires medical verification.
        </small>
      </footer>

      {portal && (
        <div className="modal-overlay">
          <div className="modal">
            <button
              className="close-btn"
              onClick={() => setPortal("")}
              aria-label="Close"
            >
              <X />
            </button>
            <HeartPulse size={45} color="#dc2626" />
            <h2>{portal} Portal</h2>
            <p>
              This portal will be connected to the
              authentication and dashboard modules
              in the next development phase.
            </p>
            <button
              className="primary-btn"
              onClick={() => setPortal("")}
            >
              Back to Home
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
