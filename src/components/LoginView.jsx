import React, { useState } from "react";
import { ROLES } from "../domain/rbac.js";

const DEMO_ACCOUNTS = [
  { label: "Manager", email: "manager@taskflow.dev", pass: "manager123" },
  { label: "Product Manager", email: "pm@taskflow.dev", pass: "product123" },
  { label: "Employee", email: "employee@taskflow.dev", pass: "employee123" },
];

export default function LoginView({ authService, mode, onAuthenticated }) {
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
    <div className="auth-wrapper">
      <div className="card">
        <div className="section-header" style={{ marginBottom: "1rem" }}>
          <div>
            <h1>{isRegister ? "Create Account" : "Sign In to TaskFlow"}</h1>
            <p className="section-subtitle">
              Role-based workspace for Managers, Product Managers, and Employees.
            </p>
          </div>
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
              placeholder="you@taskflow.dev"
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
            {submitting
              ? "Please wait..."
              : isRegister
              ? "Register"
              : "Sign In"}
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
          <div className="demo-box">
            <p>Demo Mode quick-fill credentials (offline local store):</p>
            <div className="demo-buttons">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.email}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => fillDemoAccount(acct)}
                >
                  {acct.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
