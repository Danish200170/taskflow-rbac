import {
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
  async function loadUserProfile(uid) {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) {
      throw new AppError(
        "PROFILE_MISSING",
        "User profile not found in Firestore. Please contact your manager."
      );
    }
    return snap.data();
  }

  const authRepo = {
    async signInWithEmail(email, password) {
      try {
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
      try {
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
        await setDoc(doc(db, "users", cred.user.uid), profile);
        return profile;
      } catch (error) {
        if (error instanceof AppError) throw error;
        throw mapFirebaseAuthError(error);
      }
    },

    async signOut() {
      await firebaseSignOut(auth);
    },

    subscribeAuthState(callback) {
      return onAuthStateChanged(auth, async (fbUser) => {
        if (!fbUser) {
          callback(null);
          return;
        }
        try {
          const profile = await loadUserProfile(fbUser.uid);
          callback(profile);
        } catch {
          callback(null);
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
