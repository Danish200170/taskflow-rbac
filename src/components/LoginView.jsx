import React, { useState } from "react";
import { ROLES } from "../domain/rbac.js";
import {
  LogoIcon,
  ShieldIcon,
  SunIcon,
  MoonIcon,
  SparklesIcon,
  ArrowRightIcon,
} from "./Icons.jsx";

const DEMO_ACCOUNTS = [
  {
    label: "Manager",
    subtitle: "Assigns to PM",
    email: "manager@taskflow.dev",
    pass: "manager123",
  },
  {
    label: "Product Manager",
    subtitle: "Splits & assigns",
    email: "pm@taskflow.dev",
    pass: "product123",
  },
  {
    label: "Employee",
    subtitle: "Executes tasks",
    email: "employee@taskflow.dev",
    pass: "employee123",
  },
];

export default function LoginView({
  authService,
  mode,
  theme,
  onToggleTheme,
  onAuthenticated,
}) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState(ROLES.EMPLOYEE);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const profile = isRegister
        ? await authService.signUp({ name, email, password, role })
        : await authService.signIn(email, password);
      onAuthenticated(profile);
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemoAccount(account) {
    setIsRegister(false);
    setEmail(account.email);
    setPassword(account.pass);
    setError("");
  }

  return (
    <div className="auth-page">
      <section className="auth-hero" aria-label="MetroPolis IT overview">
        <div className="brand">
          <span className="brand-mark">
            <LogoIcon size={20} />
          </span>
          <div>
            <div className="brand-title">MetroPolis IT Task Management</div>
            <div className="brand-sub">
              <span
                className={`pulse-dot ${
                  mode === "demo" ? "pulse-dot-demo" : ""
                }`}
              />
              <span>{mode === "firebase" ? "Firebase Live" : "Demo Mode"}</span>
            </div>
          </div>
        </div>

        <div className="auth-hero-copy">
          <span className="security-pill">
            <SparklesIcon size={13} />
            Enterprise Role-Based Delivery Portal
          </span>
          <h1>
            Structured execution from{" "}
            <span className="hero-accent">strategy to sprint delivery.</span>
          </h1>
          <p>
            MetroPolis IT Task Management connects Managers, Product Managers,
            and Employees inside a clean, role-enforced workspace backed by
            Firebase Authentication and Cloud Firestore Security Rules.
          </p>

          <div className="hero-chain">
            <div className="hero-chain-card">
              <span className="hero-step-badge">01</span>
              <div>
                <strong>Manager</strong>
                <span>Creates strategic initiatives and assigns them to Product Managers.</span>
              </div>
            </div>
            <div className="hero-chain-card">
              <span className="hero-step-badge">02</span>
              <div>
                <strong>Product Manager</strong>
                <span>Breaks initiatives into work items and splits tasks across 1 or more Employees.</span>
              </div>
            </div>
            <div className="hero-chain-card">
              <span className="hero-step-badge">03</span>
              <div>
                <strong>Employee Portal</strong>
                <span>Tracks personal upcoming deliverables sorted by due date with clear status stages.</span>
              </div>
            </div>
          </div>
        </div>

        <div className="security-pills">
          <span className="security-pill">
            <ShieldIcon size={13} /> Persistent Auth Sessions
          </span>
          <span className="security-pill">
            <ShieldIcon size={13} /> Firestore Security Rules
          </span>
          <span className="security-pill">
            <ShieldIcon size={13} /> Multi-Employee Task Split
          </span>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-top-controls">
          <span className="badge badge-mode">
            {mode === "firebase" ? "Firebase Live" : "Demo Mode"}
          </span>
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
          >
            {theme === "dark" ? <SunIcon size={16} /> : <MoonIcon size={16} />}
          </button>
        </div>

        <div className="auth-card">
          <div style={{ marginBottom: "1.25rem" }}>
            <div
              style={{
                fontSize: "0.75rem",
                fontWeight: 700,
                color: "var(--accent)",
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                marginBottom: "0.3rem",
              }}
            >
              MetroPolis IT Task Management
            </div>
            <h1>{isRegister ? "Create Account" : "Sign In to Portal"}</h1>
            <p className="section-subtitle">
              {isRegister
                ? "Register with your work email, password, and assigned role."
                : "Enter your credentials to access your role-scoped workspace."}
            </p>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            {isRegister && (
              <div className="field">
                <label htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Kiran Patel"
                  autoComplete="name"
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@metropolisit.com"
                autoComplete="email"
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                autoComplete={isRegister ? "new-password" : "current-password"}
              />
            </div>

            {isRegister && (
              <div className="field">
                <label htmlFor="auth-role">Role</label>
                <select
                  id="auth-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value={ROLES.MANAGER}>Manager</option>
                  <option value={ROLES.PRODUCT_MANAGER}>Product Manager</option>
                  <option value={ROLES.EMPLOYEE}>Employee</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              <span>
                {submitting
                  ? "Please wait..."
                  : isRegister
                  ? "Register"
                  : "Sign In"}
              </span>
              {!submitting && <ArrowRightIcon size={15} />}
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setIsRegister((prev) => !prev);
                setError("");
              }}
            >
              {isRegister ? "Back to Sign In" : "Create Account"}
            </button>
          </form>

          {mode === "demo" && (
            <div className="demo-personas">
              <p className="demo-personas-title">
                <SparklesIcon size={13} />
                Quick-fill Demo Personas (click then Sign In)
              </p>
              <div className="persona-grid">
                {DEMO_ACCOUNTS.map((acct) => (
                  <button
                    key={acct.email}
                    type="button"
                    className="persona-btn"
                    onClick={() => fillDemoAccount(acct)}
                  >
                    <strong>{acct.label}</strong>
                    <span>{acct.subtitle}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
