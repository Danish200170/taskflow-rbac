import {
  setPersistence,
  browserLocalPersistence,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
} from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
} from "firebase/firestore";
import { AppError } from "../domain/rbac.js";

const SESSION_PROFILE_PREFIX = "taskflow_session_profile_";

function cacheSessionProfile(profile) {
  if (!profile?.uid || typeof window === "undefined" || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(
      `${SESSION_PROFILE_PREFIX}${profile.uid}`,
      JSON.stringify(profile)
    );
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function readCachedSessionProfile(uid) {
  if (!uid || typeof window === "undefined" || !window.localStorage) {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(`${SESSION_PROFILE_PREFIX}${uid}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function clearAllCachedSessionProfiles() {
  if (typeof window === "undefined" || !window.localStorage) {
    return;
  }
  try {
    const keysToRemove = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(SESSION_PROFILE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Ignore storage errors
  }
}

function mapFirebaseAuthError(error) {
  const code = error?.code || "";
  if (
    code === "auth/invalid-credential" ||
    code === "auth/wrong-password" ||
    code === "auth/user-not-found"
  ) {
    return new AppError("AUTH_ERROR", "Invalid email or password.");
  }
  if (code === "auth/email-already-in-use") {
    return new AppError(
      "AUTH_ERROR",
      "An account with this email already exists."
    );
  }
  return new AppError(
    "AUTH_ERROR",
    error?.message || "Authentication failed. Please try again."
  );
}

export function createFirebaseBackend({ auth, db }) {
  const pendingProfiles = new Map();
  let activeSignUpPromise = null;

  async function ensureLocalPersistence() {
    if (typeof setPersistence !== "function") return;
    try {
      await setPersistence(auth, browserLocalPersistence);
    } catch {
      // Fallback safely if persistence is already locked by initializeAuth
    }
  }

  async function loadUserProfile(uid) {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) {
      throw new AppError(
        "PROFILE_MISSING",
        "User profile not found in Firestore. Please contact your manager."
      );
    }
    const profile = snap.data();
    cacheSessionProfile(profile);
    return profile;
  }

  const authRepo = {
    async signInWithEmail(email, password) {
      try {
        await ensureLocalPersistence();
        const cred = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        return await loadUserProfile(cred.user.uid);
      } catch (error) {
        if (error instanceof AppError) throw error;
        throw mapFirebaseAuthError(error);
      }
    },

    async signUpWithEmail({ name, email, password, role }) {
      let resolveSignUp;
      activeSignUpPromise = new Promise((resolve) => {
        resolveSignUp = resolve;
      });
      try {
        await ensureLocalPersistence();
        const normalizedEmail = email.trim().toLowerCase();
        const cred = await createUserWithEmailAndPassword(
          auth,
          normalizedEmail,
          password
        );
        const profile = {
          uid: cred.user.uid,
          name: name.trim(),
          email: normalizedEmail,
          role,
          createdAt: new Date().toISOString(),
        };
        pendingProfiles.set(cred.user.uid, profile);
        cacheSessionProfile(profile);
        await setDoc(doc(db, "users", cred.user.uid), profile);
        pendingProfiles.delete(cred.user.uid);
        resolveSignUp(profile);
        return profile;
      } catch (error) {
        resolveSignUp(null);
        if (error instanceof AppError) throw error;
        throw mapFirebaseAuthError(error);
      } finally {
        activeSignUpPromise = null;
      }
    },

    async signOut() {
      pendingProfiles.clear();
      clearAllCachedSessionProfiles();
      await firebaseSignOut(auth);
    },

    subscribeAuthState(callback) {
      return onAuthStateChanged(auth, async (fbUser) => {
        if (!fbUser) {
          callback(null);
          return;
        }

        if (activeSignUpPromise) {
          const created = await activeSignUpPromise;
          if (created && created.uid === fbUser.uid) {
            callback(created);
            return;
          }
        }

        if (pendingProfiles.has(fbUser.uid)) {
          callback(pendingProfiles.get(fbUser.uid));
          return;
        }

        const cached = readCachedSessionProfile(fbUser.uid);
        if (cached) {
          // Immediately restore the session so returning to the tab never flashes Login.
          callback(cached);
        }

        try {
          const freshProfile = await loadUserProfile(fbUser.uid);
          callback(freshProfile);
        } catch {
          if (pendingProfiles.has(fbUser.uid)) {
            callback(pendingProfiles.get(fbUser.uid));
            return;
          }
          if (!cached) {
            callback(null);
          }
        }
      });
    },
  };

  const taskRepo = {
    async listUsers() {
      const snap = await getDocs(collection(db, "users"));
      return snap.docs.map((d) => d.data());
    },

    async getUserById(uid) {
      const snap = await getDoc(doc(db, "users", uid));
      return snap.exists() ? snap.data() : null;
    },

    async createManagerTask(record) {
      const ref = await addDoc(collection(db, "manager_tasks"), record);
      return { id: ref.id, ...record };
    },

    async getManagerTaskById(taskId) {
      const snap = await getDoc(doc(db, "manager_tasks", taskId));
      return snap.exists() ? { id: snap.id, ...snap.data() } : null;
    },

    async listManagerTasksByCreator(managerUid) {
      const q = query(
        collection(db, "manager_tasks"),
        where("createdByUid", "==", managerUid),
        orderBy("dueDate", "asc")
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    },

    async listManagerTasksByPm(pmUid) {
      const q = query(
        collection(db, "manager_tasks"),
        where("assignedPmUid", "==", pmUid),
        orderBy("dueDate", "asc")
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    },

    async createWorkItem(record) {
      const ref = await addDoc(collection(db, "work_items"), record);
      return { id: ref.id, ...record };
    },

    async getWorkItemById(itemId) {
      const snap = await getDoc(doc(db, "work_items", itemId));
      return snap.exists() ? { id: snap.id, ...snap.data() } : null;
    },

    async listWorkItemsByParentIds(parentTaskIds) {
      if (!parentTaskIds.length) return [];
      // Firestore `in` queries support up to 30 elements per query and align with security rules.
      const results = [];
      for (let i = 0; i < parentTaskIds.length; i += 30) {
        const chunk = parentTaskIds.slice(i, i + 30);
        const q = query(
          collection(db, "work_items"),
          where("parentTaskId", "in", chunk)
        );
        const snap = await getDocs(q);
        snap.docs.forEach((d) => results.push({ id: d.id, ...d.data() }));
      }
      return results;
    },

    async listWorkItemsByPm(pmUid) {
      const q = query(
        collection(db, "work_items"),
        where("assignedByPmUid", "==", pmUid),
        orderBy("dueDate", "asc")
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    },

    async listWorkItemsByEmployee(employeeUid) {
      const q = query(
        collection(db, "work_items"),
        where("assignedToUid", "==", employeeUid),
        orderBy("dueDate", "asc")
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    },

    async updateWorkItemStatus(itemId, status, updatedAt) {
      const ref = doc(db, "work_items", itemId);
      await updateDoc(ref, { status, updatedAt });
      const snap = await getDoc(ref);
      return { id: snap.id, ...snap.data() };
    },
  };

  return { mode: "firebase", authRepo, taskRepo };
}
