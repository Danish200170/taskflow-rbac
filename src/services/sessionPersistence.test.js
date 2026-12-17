import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  setPersistence: vi.fn().mockResolvedValue(undefined),
  browserLocalPersistence: { type: "LOCAL" },
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signOut: vi.fn().mockResolvedValue(undefined),
  onAuthStateChanged: vi.fn(),
  doc: vi.fn((_db, col, id) => ({ col, id })),
  getDoc: vi.fn(),
  setDoc: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("firebase/auth", () => ({
  setPersistence: mocks.setPersistence,
  browserLocalPersistence: mocks.browserLocalPersistence,
  signInWithEmailAndPassword: mocks.signInWithEmailAndPassword,
  createUserWithEmailAndPassword: mocks.createUserWithEmailAndPassword,
  signOut: mocks.signOut,
  onAuthStateChanged: mocks.onAuthStateChanged,
}));

vi.mock("firebase/firestore", () => ({
  collection: vi.fn(),
  doc: mocks.doc,
  getDoc: mocks.getDoc,
  getDocs: vi.fn(),
  setDoc: mocks.setDoc,
  addDoc: vi.fn(),
  updateDoc: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
  orderBy: vi.fn(),
}));

import { createFirebaseBackend } from "./firestoreRepository.js";

describe("Firebase session persistence and reload recovery (TDD)", () => {
  const fakeAuth = { currentUser: null };
  const fakeDb = {};

  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it("enforces browserLocalPersistence on sign-in and caches the user profile", async () => {
    const profile = {
      uid: "emp-live-1",
      name: "Danish Employee",
      email: "emp@example.com",
      role: "employee",
      createdAt: "2026-12-17T10:00:00.000Z",
    };

    mocks.signInWithEmailAndPassword.mockResolvedValue({
      user: { uid: profile.uid },
    });
    mocks.getDoc.mockResolvedValue({
      exists: () => true,
      data: () => profile,
    });

    const backend = createFirebaseBackend({ auth: fakeAuth, db: fakeDb });
    const signedIn = await backend.authRepo.signInWithEmail(
      profile.email,
      "password123"
    );

    expect(mocks.setPersistence).toHaveBeenCalledWith(
      fakeAuth,
      mocks.browserLocalPersistence
    );
    expect(signedIn).toEqual(profile);
    expect(
      window.localStorage.getItem("taskflow_session_profile_emp-live-1")
    ).toContain("Danish Employee");
  });

  it("preserves the session on tab reload if Firestore profile fetch fails transiently", async () => {
    const cachedProfile = {
      uid: "emp-live-2",
      name: "Returning Employee",
      email: "return@example.com",
      role: "employee",
      createdAt: "2026-12-17T10:00:00.000Z",
    };
    window.localStorage.setItem(
      "taskflow_session_profile_emp-live-2",
      JSON.stringify(cachedProfile)
    );

    mocks.getDoc.mockRejectedValue(new Error("Temporary network hiccup"));

    let authCallback;
    mocks.onAuthStateChanged.mockImplementation((_auth, cb) => {
      authCallback = cb;
      return () => {};
    });

    const backend = createFirebaseBackend({ auth: fakeAuth, db: fakeDb });
    const received = [];
    backend.authRepo.subscribeAuthState((user) => received.push(user));

    await authCallback({ uid: "emp-live-2", email: "return@example.com" });

    expect(received).toEqual([cachedProfile]);
  });

  it("does not drop the session when onAuthStateChanged fires mid-signup before setDoc completes", async () => {
    let authCallback;
    mocks.onAuthStateChanged.mockImplementation((_auth, cb) => {
      authCallback = cb;
      return () => {};
    });

    let resolveSetDoc;
    mocks.setDoc.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSetDoc = resolve;
        })
    );

    mocks.createUserWithEmailAndPassword.mockImplementation(async () => {
      const cred = { user: { uid: "new-emp-1" } };
      return cred;
    });
    // Simulate Firestore not having the doc yet when onAuthStateChanged runs
    mocks.getDoc.mockResolvedValue({ exists: () => false });

    const backend = createFirebaseBackend({ auth: fakeAuth, db: fakeDb });
    const received = [];
    backend.authRepo.subscribeAuthState((user) => received.push(user));

    const signUpPromise = backend.authRepo.signUpWithEmail({
      name: "New Employee",
      email: "newemp@example.com",
      password: "password123",
      role: "employee",
    });

    // Wait a microtask for createUserWithEmailAndPassword to resolve and setDoc to start
    await Promise.resolve();
    await Promise.resolve();

    const authEventPromise = authCallback({ uid: "new-emp-1" });
    resolveSetDoc();

    const created = await signUpPromise;
    await authEventPromise;

    expect(created.uid).toBe("new-emp-1");
    expect(received.at(-1)).toMatchObject({
      uid: "new-emp-1",
      role: "employee",
    });
  });

  it("clears cached session profiles and emits null only on explicit sign-out", async () => {
    window.localStorage.setItem(
      "taskflow_session_profile_emp-live-3",
      JSON.stringify({ uid: "emp-live-3", role: "employee" })
    );

    const backend = createFirebaseBackend({ auth: fakeAuth, db: fakeDb });
    await backend.authRepo.signOut();

    expect(mocks.signOut).toHaveBeenCalledWith(fakeAuth);
    expect(
      window.localStorage.getItem("taskflow_session_profile_emp-live-3")
    ).toBeNull();
  });
});
