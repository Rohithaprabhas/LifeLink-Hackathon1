
import { useState } from "react";

import {
  Hospital,
  HeartPulse,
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

export default function HospitalLogin({ onBack, onLogin }) {

  const [register, setRegister] = useState(false);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    location: ""
  });

  const update = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });

    setError("");
  };

  // BACKEND AUTHENTICATION

  const handleSubmit = async (e) => {

    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    try {

      // HOSPITAL REGISTRATION

      if (register) {

        await registerUser({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          phone: form.phone.trim(),
          location: form.location.trim(),
          role: "hospital"
        });

      }

      // HOSPITAL LOGIN

      const data = await loginUser(
        form.email.trim(),
        form.password,
        "hospital"
      );

      // OPEN DASHBOARD AFTER SUCCESSFUL LOGIN

      onLogin(data.user);

    } catch (err) {

      const detail = err.response?.data?.detail;

      if (typeof detail === "string") {

        setError(detail);

      } else if (Array.isArray(detail)) {

        setError(
          detail.map((item) => item.msg).join(", ")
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

    <div className="hospital-auth">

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

        <h2>Connecting Care. Saving Lives.</h2>

        <p>
          Intelligent emergency blood coordination
          for hospitals and healthcare professionals.
        </p>

        <div className="auth-benefits">

          <p>✓ Smart Blood Matching</p>

          <p>✓ Multi-Source Allocation</p>

          <p>✓ Emergency Request Tracking</p>

          <p>✓ Nearby Blood Bank Search</p>

        </div>

      </div>

      <div className="auth-right">

        <div className="auth-card">

          <div className="auth-icon">
            <Hospital size={35} />
          </div>

          <h2>
            {register
              ? "Hospital Registration"
              : "Hospital Login"}
          </h2>

          <p className="auth-subtitle">

            {register
              ? "Register your healthcare organization"
              : "Welcome to the LifeLink hospital portal"}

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

                <label>Hospital Name</label>

                <div className="input-group">

                  <Building2 size={19} />

                  <input
                    name="name"
                    placeholder="Enter hospital name"
                    value={form.name}
                    onChange={update}
                    disabled={loading}
                    required
                  />

                </div>

                <label>Location</label>

                <div className="input-group">

                  <MapPin size={19} />

                  <input
                    name="location"
                    placeholder="Enter hospital location"
                    value={form.location}
                    onChange={update}
                    disabled={loading}
                    required
                  />

                </div>

                <label>Phone Number</label>

                <div className="input-group">

                  <Phone size={19} />

                  <input
                    type="tel"
                    name="phone"
                    placeholder="Enter phone number"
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
                placeholder="hospital@example.com"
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
                  ? "Create Hospital Account"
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
            Prototype only. Use fictional hospital details.

          </div>

        </div>

      </div>

    </div>

  );

}
