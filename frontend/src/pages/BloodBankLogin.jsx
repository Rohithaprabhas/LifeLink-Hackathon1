
import { useState } from "react";

import {
  HeartPulse,
  Droplets,
  Mail,
  Lock,
  ArrowLeft,
  Building2,
  MapPin,
  Phone
} from "lucide-react";

import {
  loginUser,
  registerUser
} from "../services/authService";

import "./Hospital.css";
import "./BloodBank.css";

export default function BloodBankLogin({ onBack, onLogin }) {

  const [register, setRegister] = useState(false);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    location: "",
    phone: "",
    license: ""
  });

  const update = (e) => {

    setForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));

    setError("");

  };

  // BACKEND AUTHENTICATION

  const handleSubmit = async (e) => {

    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    try {

      // BLOOD BANK REGISTRATION

      if (register) {

        await registerUser({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          location: form.location.trim(),
          phone: form.phone.trim(),
          role: "bloodbank"
        });

      }

      // BLOOD BANK LOGIN

      const data = await loginUser(
        form.email.trim(),
        form.password,
        "bloodbank"
      );

      // OPEN DASHBOARD

      onLogin(data.user);

    } catch (err) {

      const detail = err.response?.data?.detail;

      if (typeof detail === "string") {

        setError(detail);

      } else if (Array.isArray(detail)) {

        setError(
          detail.map(item => item.msg).join(", ")
        );

      } else if (!err.response) {

        setError(
          "Unable to connect to LifeLink server. Please check whether the backend is running."
        );

      } else {

        setError(
          "Authentication failed. Please try again."
        );

      }

    } finally {

      setLoading(false);

    }

  };

  return (

    <div className="hospital-auth bloodbank-auth">

      <div className="auth-left">

        <button
          className="back-button"
          onClick={onBack}
          disabled={loading}
        >
          <ArrowLeft size={18} /> Back to Home
        </button>

        <HeartPulse size={65} />

        <h1>LifeLink</h1>

        <h2>Every Unit. Another Chance.</h2>

        <p>
          Connect with hospitals, manage blood inventory
          and coordinate emergency blood requirements
          through one intelligent platform.
        </p>

        <div className="auth-benefits">

          <p>✓ Real-Time Inventory Management</p>

          <p>✓ Emergency Request Coordination</p>

          <p>✓ Smart Blood Stock Reservation</p>

          <p>✓ Accept or Reject Allocation Requests</p>

          <p>✓ Multi-Source Blood Allocation</p>

          <p>✓ Intelligent Emergency Notifications</p>

        </div>

      </div>

      <div className="auth-right">

        <div className="auth-card">

          <div className="auth-icon">

            <Droplets size={35} />

          </div>

          <h2>

            {register
              ? "Blood Bank Registration"
              : "Blood Bank Login"}

          </h2>

          <p className="auth-subtitle">

            {register
              ? "Register your blood bank organization"
              : "Welcome to the LifeLink blood bank portal"}

          </p>

          {error && (

            <div
              role="alert"
              style={{
                background: "#fef2f2",
                color: "#b91c1c",
                border: "1px solid #fecaca",
                padding: "12px",
                borderRadius: "8px",
                marginBottom: "16px",
                fontSize: "14px"
              }}
            >
              {error}
            </div>

          )}

          <form onSubmit={handleSubmit}>

            {register && (

              <>

                <label>Blood Bank Name</label>

                <div className="input-group">

                  <Building2 size={19} />

                  <input
                    name="name"
                    placeholder="Enter blood bank name"
                    value={form.name}
                    onChange={update}
                    disabled={loading}
                    required
                  />

                </div>

                <label>
                  Blood Bank License Number (Demo)
                </label>

                <div className="input-group">

                  <Building2 size={19} />

                  <input
                    name="license"
                    placeholder="Optional demo license number"
                    value={form.license}
                    onChange={update}
                    disabled={loading}
                  />

                </div>

                <small
                  style={{
                    display: "block",
                    color: "#64748b",
                    marginBottom: "12px"
                  }}
                >
                  Demo field only. License details are
                  not saved or verified yet.
                </small>

                <label>Location</label>

                <div className="input-group">

                  <MapPin size={19} />

                  <input
                    name="location"
                    placeholder="Enter blood bank location"
                    value={form.location}
                    onChange={update}
                    disabled={loading}
                    required
                  />

                </div>

                <label>Contact Number</label>

                <div className="input-group">

                  <Phone size={19} />

                  <input
                    type="tel"
                    name="phone"
                    placeholder="Enter contact number"
                    value={form.phone}
                    onChange={update}
                    disabled={loading}
                    required
                  />

                </div>

              </>

            )}

            <label>Email Address</label>

            <div className="input-group">

              <Mail size={19} />

              <input
                type="email"
                name="email"
                placeholder="bloodbank@example.com"
                value={form.email}
                onChange={update}
                autoComplete="email"
                disabled={loading}
                required
              />

            </div>

            <label>Password</label>

            <div className="input-group">

              <Lock size={19} />

              <input
                type="password"
                name="password"
                placeholder="Enter your password"
                value={form.password}
                onChange={update}
                minLength={8}
                maxLength={128}
                autoComplete={
                  register
                    ? "new-password"
                    : "current-password"
                }
                disabled={loading}
                required
              />

            </div>

            <button
              className="auth-submit"
              type="submit"
              disabled={loading}
              style={{
                opacity: loading ? 0.7 : 1,
                cursor: loading
                  ? "not-allowed"
                  : "pointer"
              }}
            >

              {loading
                ? "Please wait..."
                : register
                  ? "Create Blood Bank Account"
                  : "Login to Dashboard"}

            </button>

          </form>

          <div className="auth-switch">

            {register
              ? "Already have an account?"
              : "Don't have an account?"}

            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setRegister(!register);
                setError("");
              }}
            >

              {register ? "Login" : "Register"}

            </button>

          </div>

          <div className="demo-note">

            Backend authentication enabled.
            Prototype only. Use fictional details.
            License verification is pending.

          </div>

        </div>

      </div>

    </div>

  );

}
