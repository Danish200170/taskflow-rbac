import React, { useEffect, useMemo, useState, useCallback } from "react";
import { ROLES, getPermissionsForRole, getRoleLabel } from "./domain/rbac.js";
import { createAppServices } from "./services/backendFactory.js";
import LoginView from "./components/LoginView.jsx";
import ManagerDashboard from "./components/ManagerDashboard.jsx";
import ProductManagerDashboard from "./components/ProductManagerDashboard.jsx";
import EmployeePortal from "./components/EmployeePortal.jsx";
import Modal from "./components/Modal.jsx";
import {
  CheckCircleIcon,
  LayersIcon,
  LogoIcon,
  LogOutIcon,
  MoonIcon,
  ShieldIcon,
  SunIcon,
  UsersIcon,
} from "./components/Icons.jsx";

const THEME_STORAGE_KEY = "metropolis_theme";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getAvatarClass(role) {
  if (role === ROLES.PRODUCT_MANAGER) return "avatar avatar-pm";
  if (role === ROLES.EMPLOYEE) return "avatar avatar-emp";
  return "avatar";
}

export default function App({ services: injectedServices = null }) {
  const services = useMemo(
    () => injectedServices || createAppServices(),
    [injectedServices]
  );

  const [theme, setTheme] = useState(() => {
    try {
      return window.localStorage?.getItem(THEME_STORAGE_KEY) || "light";
    } catch {
      return "light";
    }
  });
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [users, setUsers] = useState([]);
  const [managerTasks, setManagerTasks] = useState([]);
  const [workItems, setWorkItems] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    const unsubscribe = services.authService.subscribe((profile) => {
      setUser(profile);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, [services]);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => setToastMessage(""), 3200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const refreshWorkspace = useCallback(async () => {
    if (!user) {
      setUsers([]);
      setManagerTasks([]);
      setWorkItems([]);
      return;
    }
    setLoadError("");
    try {
      const [allUsers, mTasks, wItems] = await Promise.all([
        services.taskService.listUsers(),
        services.taskService.listManagerTasks(user),
        services.taskService.listWorkItems(user),
      ]);
      setUsers(allUsers);
      setManagerTasks(mTasks);
      setWorkItems(wItems);
    } catch (err) {
      setLoadError(err.message || "Failed to load workspace data.");
    }
  }, [services, user]);

  useEffect(() => {
    refreshWorkspace();
  }, [refreshWorkspace]);

  function toggleTheme() {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      try {
        window.localStorage?.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  async function handleSignOut() {
    await services.authService.signOut();
    setUser(null);
    setUsers([]);
    setManagerTasks([]);
    setWorkItems([]);
    setTeamModalOpen(false);
  }

  const permissions = user ? getPermissionsForRole(user.role) : null;

  if (!authReady) {
    return (
      <div className="app-shell" data-theme={theme}>
        <main className="main-content">
          <div className="empty-state">Checking authentication...</div>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="app-shell" data-theme={theme}>
        <LoginView
          authService={services.authService}
          mode={services.mode}
          theme={theme}
          onToggleTheme={toggleTheme}
          onAuthenticated={setUser}
        />
      </div>
    );
  }

  return (
    <div className="app-shell" data-theme={theme}>
      <div className="workspace-layout">
        <aside className="sidebar" aria-label="Workspace navigation">
          <div className="brand">
            <span className="brand-mark">
              <LogoIcon size={20} />
            </span>
            <div>
              <div className="brand-title">MetroPolis IT</div>
              <div className="brand-sub">
                <span
                  className={`pulse-dot ${
                    services.mode === "demo" ? "pulse-dot-demo" : ""
                  }`}
                />
                <span>
                  {services.mode === "firebase" ? "Firebase Live" : "Demo Mode"}
                </span>
              </div>
            </div>
          </div>

          <div>
            <div className="nav-section-label">Workspace</div>
            <div className="nav-list">
              <button type="button" className="nav-item active">
                <LayersIcon size={16} />
                <span>{getRoleLabel(user.role)} View</span>
              </button>
              <button
                type="button"
                className="nav-item"
                onClick={() => setTeamModalOpen(true)}
              >
                <UsersIcon size={16} />
                <span>Team Directory</span>
              </button>
            </div>
          </div>

          <div className="hierarchy-card">
            <div className="nav-section-label" style={{ padding: 0, margin: 0 }}>
              Delivery Chain
            </div>
            {[
              { role: ROLES.MANAGER, label: "1. Manager" },
              { role: ROLES.PRODUCT_MANAGER, label: "2. Product Manager" },
              { role: ROLES.EMPLOYEE, label: "3. Employee" },
            ].map((tier) => (
              <div
                key={tier.role}
                className={`hierarchy-step ${
                  user.role === tier.role ? "current" : ""
                }`}
              >
                <span className="hierarchy-dot" />
                <span>{tier.label}</span>
              </div>
            ))}
          </div>

          <div className="sidebar-footer">
            <div className="user-chip">
              <span className={getAvatarClass(user.role)}>
                {getInitials(user.name)}
              </span>
              <div className="user-chip-info">
                <div className="user-chip-name">{user.name}</div>
                <div className="user-chip-email">{user.email}</div>
              </div>
            </div>

            <div className="sidebar-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ flex: 1 }}
                onClick={handleSignOut}
              >
                <LogOutIcon size={14} />
                <span>Sign Out</span>
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={toggleTheme}
                aria-label={
                  theme === "dark"
                    ? "Switch to light mode"
                    : "Switch to dark mode"
                }
              >
                {theme === "dark" ? (
                  <SunIcon size={16} />
                ) : (
                  <MoonIcon size={16} />
                )}
              </button>
            </div>
          </div>
        </aside>

        <div className="workspace-main">
          <header className="workspace-topbar">
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <span className="topbar-portal-title">
                MetroPolis IT Task Management
              </span>
              <span className="badge badge-role">
                <ShieldIcon size={12} /> {getRoleLabel(user.role)}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
              <span className="badge badge-mode">
                {services.mode === "firebase" ? "Firebase Live" : "Demo Mode"}
              </span>
            </div>
          </header>

          <main className="main-content">
            {loadError && (
              <div className="alert alert-error" role="alert">
                {loadError}
              </div>
            )}

            {permissions.canCreateManagerTask ? (
              <ManagerDashboard
                user={user}
                users={users}
                managerTasks={managerTasks}
                workItems={workItems}
                taskService={services.taskService}
                onRefresh={refreshWorkspace}
                onNotify={setToastMessage}
              />
            ) : permissions.canCreateWorkItem ? (
              <ProductManagerDashboard
                user={user}
                users={users}
                managerTasks={managerTasks}
                workItems={workItems}
                taskService={services.taskService}
                onRefresh={refreshWorkspace}
                onNotify={setToastMessage}
              />
            ) : permissions.canViewUpcomingWorkItems ? (
              <EmployeePortal
                user={user}
                workItems={workItems}
                taskService={services.taskService}
                onRefresh={refreshWorkspace}
                onNotify={setToastMessage}
              />
            ) : (
              <div className="alert alert-error" role="alert">
                Your account does not have a recognized role assigned.
              </div>
            )}
          </main>
        </div>
      </div>

      <Modal
        isOpen={teamModalOpen}
        title="Team Directory"
        subtitle={`${users.length} active workspace member(s) grouped by role`}
        onClose={() => setTeamModalOpen(false)}
      >
        {[ROLES.MANAGER, ROLES.PRODUCT_MANAGER, ROLES.EMPLOYEE].map((roleKey) => {
          const members = users.filter((u) => u.role === roleKey);
          return (
            <div key={roleKey} className="directory-group">
              <h3>
                {getRoleLabel(roleKey)}s ({members.length})
              </h3>
              {members.length === 0 ? (
                <div className="empty-state" style={{ padding: "0.9rem" }}>
                  No users with this role yet.
                </div>
              ) : (
                members.map((member) => (
                  <div key={member.uid} className="user-chip">
                    <span className={getAvatarClass(member.role)}>
                      {getInitials(member.name)}
                    </span>
                    <div className="user-chip-info">
                      <div className="user-chip-name">{member.name}</div>
                      <div className="user-chip-email">{member.email}</div>
                    </div>
                    <span className="badge badge-role">
                      {getRoleLabel(member.role)}
                    </span>
                  </div>
                ))
              )}
            </div>
          );
        })}
      </Modal>

      {toastMessage && (
        <div className="toast" role="status" aria-live="polite">
          <CheckCircleIcon size={16} />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
