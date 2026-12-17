import { ROLES, AppError } from "../domain/rbac.js";

const STORAGE_KEY = "taskflow_rbac_demo_state_v1";

function createInitialState() {
  return {
    users: [
      {
        uid: "mgr-1",
        name: "Aarav Mehta",
        email: "manager@taskflow.dev",
        role: ROLES.MANAGER,
        createdAt: "2026-12-01T09:00:00.000Z",
      },
      {
        uid: "pm-1",
        name: "Priya Nair",
        email: "pm@taskflow.dev",
        role: ROLES.PRODUCT_MANAGER,
        createdAt: "2026-12-01T09:05:00.000Z",
      },
      {
        uid: "emp-1",
        name: "Rohan Sharma",
        email: "employee@taskflow.dev",
        role: ROLES.EMPLOYEE,
        createdAt: "2026-12-01T09:10:00.000Z",
      },
      {
        uid: "emp-2",
        name: "Ananya Iyer",
        email: "ananya@taskflow.dev",
        role: ROLES.EMPLOYEE,
        createdAt: "2026-12-01T09:15:00.000Z",
      },
    ],
    passwords: {
      "manager@taskflow.dev": "manager123",
      "pm@taskflow.dev": "product123",
      "employee@taskflow.dev": "employee123",
      "ananya@taskflow.dev": "employee123",
    },
    managerTasks: [
      {
        id: "mtask-1",
        title: "Launch Role-Based Customer Portal",
        description:
          "Deliver email/password login, role dashboards, and Firestore security rules.",
        dueDate: "2026-12-28",
        createdByUid: "mgr-1",
        assignedPmUid: "pm-1",
        status: "assigned",
        createdAt: "2026-12-10T10:00:00.000Z",
      },
    ],
    workItems: [
      {
        id: "witem-1",
        parentTaskId: "mtask-1",
        title: "Build Employee Upcoming Tasks View",
        notes: "Show only tasks assigned to the signed-in employee sorted by due date.",
        priority: "high",
        dueDate: "2026-12-21",
        assignedByPmUid: "pm-1",
        assignedToUid: "emp-1",
        status: "todo",
        createdAt: "2026-12-11T11:00:00.000Z",
        updatedAt: "2026-12-11T11:00:00.000Z",
      },
      {
        id: "witem-2",
        parentTaskId: "mtask-1",
        title: "Verify Firestore Security Rules",
        notes: "Confirm cross-role writes and privilege escalations are denied.",
        priority: "medium",
        dueDate: "2026-12-24",
        assignedByPmUid: "pm-1",
        assignedToUid: "emp-1",
        status: "in_progress",
        createdAt: "2026-12-11T12:00:00.000Z",
        updatedAt: "2026-12-12T08:30:00.000Z",
      },
    ],
    currentUserUid: null,
  };
}

function loadState(persist) {
  if (!persist || typeof window === "undefined" || !window.localStorage) {
    return createInitialState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    return JSON.parse(raw);
  } catch {
    return createInitialState();
  }
}

export function createDemoBackend({ persist = true } = {}) {
  const state = loadState(persist);
  const authListeners = new Set();
  let idCounter = 100;

  function save() {
    if (persist && typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  }

  function currentProfile() {
    if (!state.currentUserUid) return null;
    const found = state.users.find((u) => u.uid === state.currentUserUid);
    return found ? { ...found } : null;
  }

  function notifyAuth() {
    const user = currentProfile();
    authListeners.forEach((cb) => cb(user));
  }

  const authRepo = {
    async signInWithEmail(email, password) {
      const normalized = email.trim().toLowerCase();
      const expectedPassword = state.passwords[normalized];
      const profile = state.users.find((u) => u.email.toLowerCase() === normalized);
      if (!profile || expectedPassword !== password) {
        throw new AppError("AUTH_ERROR", "Invalid email or password.");
      }
      state.currentUserUid = profile.uid;
      save();
      notifyAuth();
      return { ...profile };
    },

    async signUpWithEmail({ name, email, password, role }) {
      const normalized = email.trim().toLowerCase();
      if (state.users.some((u) => u.email.toLowerCase() === normalized)) {
        throw new AppError(
          "AUTH_ERROR",
          "An account with this email already exists."
        );
      }
      idCounter += 1;
      const profile = {
        uid: `user-${idCounter}`,
        name: name.trim(),
        email: normalized,
        role,
        createdAt: new Date().toISOString(),
      };
      state.users.push(profile);
      state.passwords[normalized] = password;
      state.currentUserUid = profile.uid;
      save();
      notifyAuth();
      return { ...profile };
    },

    async signOut() {
      state.currentUserUid = null;
      save();
      notifyAuth();
    },

    subscribeAuthState(callback) {
      authListeners.add(callback);
      callback(currentProfile());
      return () => authListeners.delete(callback);
    },
  };

  const taskRepo = {
    async listUsers() {
      return state.users.map((u) => ({ ...u }));
    },

    async getUserById(uid) {
      const found = state.users.find((u) => u.uid === uid);
      return found ? { ...found } : null;
    },

    async createManagerTask(record) {
      idCounter += 1;
      const saved = { id: `mtask-${idCounter}`, ...record };
      state.managerTasks.push(saved);
      save();
      return { ...saved };
    },

    async getManagerTaskById(taskId) {
      const found = state.managerTasks.find((t) => t.id === taskId);
      return found ? { ...found } : null;
    },

    async listManagerTasksByCreator(managerUid) {
      return state.managerTasks
        .filter((t) => t.createdByUid === managerUid)
        .map((t) => ({ ...t }));
    },

    async listManagerTasksByPm(pmUid) {
      return state.managerTasks
        .filter((t) => t.assignedPmUid === pmUid)
        .map((t) => ({ ...t }));
    },

    async createWorkItem(record) {
      idCounter += 1;
      const saved = { id: `witem-${idCounter}`, ...record };
      state.workItems.push(saved);
      save();
      return { ...saved };
    },

    async getWorkItemById(itemId) {
      const found = state.workItems.find((w) => w.id === itemId);
      return found ? { ...found } : null;
    },

    async listWorkItemsByParentIds(parentTaskIds) {
      const idSet = new Set(parentTaskIds);
      return state.workItems
        .filter((w) => idSet.has(w.parentTaskId))
        .map((w) => ({ ...w }));
    },

    async listWorkItemsByPm(pmUid) {
      return state.workItems
        .filter((w) => w.assignedByPmUid === pmUid)
        .map((w) => ({ ...w }));
    },

    async listWorkItemsByEmployee(employeeUid) {
      return state.workItems
        .filter((w) => w.assignedToUid === employeeUid)
        .map((w) => ({ ...w }));
    },

    async updateWorkItemStatus(itemId, status, updatedAt) {
      const index = state.workItems.findIndex((w) => w.id === itemId);
      if (index === -1) {
        throw new AppError("NOT_FOUND", "Work item not found.");
      }
      state.workItems[index] = {
        ...state.workItems[index],
        status,
        updatedAt,
      };
      save();
      return { ...state.workItems[index] };
    },
  };

  return { mode: "demo", authRepo, taskRepo };
}
