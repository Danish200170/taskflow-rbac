import React, { useEffect, useMemo, useState, useCallback } from "react";
import { getPermissionsForRole, getRoleLabel } from "./domain/rbac.js";
import { createAppServices } from "./services/backendFactory.js";
import LoginView from "./components/LoginView.jsx";
import ManagerDashboard from "./components/ManagerDashboard.jsx";
import ProductManagerDashboard from "./components/ProductManagerDashboard.jsx";
import EmployeePortal from "./components/EmployeePortal.jsx";

export default function App({ services: injectedServices = null }) {
  const services = useMemo(
    () => injectedServices || createAppServices(),
    [injectedServices]
  );

  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [users, setUsers] = useState([]);
  const [managerTasks, setManagerTasks] = useState([]);
  const [workItems, setWorkItems] = useState([]);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const unsubscribe = services.authService.subscribe((profile) => {
      setUser(profile);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, [services]);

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

  async function handleSignOut() {
    await services.authService.signOut();
    setUser(null);
    setUsers([]);
    setManagerTasks([]);
    setWorkItems([]);
  }

  const permissions = user ? getPermissionsForRole(user.role) : null;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            TF
          </span>
          <span>TaskFlow RBAC</span>
          <span className="badge badge-mode">
            {services.mode === "firebase" ? "Firebase Live" : "Demo Mode"}
          </span>
        </div>

        {user && (
          <div className="topbar-meta">
            <span>{user.name}</span>
            <span className="badge badge-role">{getRoleLabel(user.role)}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleSignOut}
            >
              Sign Out
            </button>
          </div>
        )}
      </header>

      <main className="main-content">
        {loadError && (
          <div className="alert alert-error" role="alert">
            {loadError}
          </div>
        )}

        {!authReady ? (
          <div className="empty-state">Checking authentication...</div>
        ) : !user ? (
          <LoginView
            authService={services.authService}
            mode={services.mode}
            onAuthenticated={setUser}
          />
        ) : permissions.canCreateManagerTask ? (
          <ManagerDashboard
            user={user}
            users={users}
            managerTasks={managerTasks}
            workItems={workItems}
            taskService={services.taskService}
            onRefresh={refreshWorkspace}
          />
        ) : permissions.canCreateWorkItem ? (
          <ProductManagerDashboard
            user={user}
            users={users}
            managerTasks={managerTasks}
            workItems={workItems}
            taskService={services.taskService}
            onRefresh={refreshWorkspace}
          />
        ) : permissions.canViewUpcomingWorkItems ? (
          <EmployeePortal
            user={user}
            workItems={workItems}
            taskService={services.taskService}
            onRefresh={refreshWorkspace}
          />
        ) : (
          <div className="alert alert-error" role="alert">
            Your account does not have a recognized role assigned.
          </div>
        )}
      </main>
    </div>
  );
}
