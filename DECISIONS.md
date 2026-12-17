# Architectural & Project Decisions (`DECISIONS.md`)

This document records the options suggested by the AI coding agent, which option was chosen, and why.

---

## Decision 1: Project Concept & Tech Stack

### Options Considered

1. **Option A — React.js + Firebase RBAC Task Assignment & Todo Web App (`TaskFlow RBAC`)** *(Chosen)*
   - **Stack**: React 19 (Vite), Firebase Authentication (Email/Password), Cloud Firestore + Security Rules, Firebase Hosting, Vitest + React Testing Library.
   - **Pros**: Directly models real-world multi-role enterprise workflows (`manager` -> `product_manager` -> `employee`), enforces RBAC on both UI and database layers, requires zero custom server maintenance, and deploys cleanly with Firebase Hosting blue-green preview channels.
   - **Cons**: Requires careful Firestore Security Rules design and mocking/repository abstraction for fast offline unit tests.

2. **Option B — Python Stdlib Snippet Manager REST API (`SnipVault`)**
   - **Stack**: Python `http.server`, `sqlite3`, `unittest`.
   - **Pros**: Zero dependencies, extremely simple backend.
   - **Cons**: No rich role-based web UI, no managed authentication provider, and does not exercise cloud backend integration.

3. **Option C — Express.js + PostgreSQL Monolith with Custom JWT Auth**
   - **Stack**: Node.js, Express, Prisma, PostgreSQL, React.
   - **Pros**: Familiar relational schema and full backend control.
   - **Cons**: Heavy setup overhead (database provisioning, password hashing, JWT refresh/revocation, hosting two separate services) for a small, focused project.

### Choice & Rationale
**Chosen: Option A — React.js + Firebase (`TaskFlow RBAC`).**
It delivers a complete end-to-end full-stack experience (Email/Password Auth, real-time/cloud NoSQL database, server-side security rules, and role-based React UI) while keeping the codebase compact, readable, and easy to deploy on Firebase Hosting.

---

## Decision 2: Role Storage & Enforcement Strategy

### Options Considered

1. **Option A — Firestore `users/{uid}` Profile Document + Server-Side Firestore Security Rules** *(Chosen)*
   - **How it works**: Each authenticated user has a `users/{uid}` document storing `{ uid, name, email, role }`. Both the React client and `firestore.rules` (via `get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role`) verify the user's role.
   - **Pros**: Works seamlessly without requiring Firebase Cloud Functions / Admin SDK to mint Custom Claims during initial setup; easy to inspect in Firebase Console; directly testable.
   - **Cons**: Adds one document read inside security rules per write operation.

2. **Option B — Firebase Auth Custom Claims Only**
   - **Pros**: Zero extra Firestore read in rules (`request.auth.token.role`).
   - **Cons**: Requires deploying a privileged backend/Admin script just to set or change roles and forces ID token refresh on role change.

3. **Option C — Frontend-Only Role Check**
   - **Pros**: Fastest to implement.
   - **Cons**: Completely insecure—any client could bypass UI checks and write directly to Firestore. Rejected under `CONSTITUTION.md` Article I.

### Choice & Rationale
**Chosen: Option A**, with a strict rule in `firestore.rules` preventing users from self-escalating their `role` field.

---

## Decision 3: Repository Pattern for Firebase + Offline Demo/TDD Mode

### Options Considered

1. **Option A — Pluggable Repository Interface (`firestoreRepository` + `demoRepository`)** *(Chosen)*
   - **How it works**: `taskService.js` and `authService.js` depend on a clean repository contract. When `VITE_FIREBASE_API_KEY` and `VITE_FIREBASE_PROJECT_ID` are set, the app uses live Firebase Auth & Firestore. Otherwise, it runs in Demo Mode with pre-seeded `manager`, `product_manager`, and `employee` users so reviewers and CI tests can exercise every role immediately without credentials.
   - **Pros**: Fast deterministic TDD tests (< 2s), zero leaked secrets, instant local verification, and seamless switch to live Firebase.
   - **Cons**: Two small repository adapters to keep aligned with the same contract.

2. **Option B — Direct Firebase SDK Calls Inside React Components**
   - **Pros**: Fewer files initially.
   - **Cons**: Tightly couples UI to Firebase SDK, makes unit testing brittle, and scatters RBAC validation across components.

### Choice & Rationale
**Chosen: Option A.** Clean separation makes every line testable, keeps React components thin, and lets anyone test the full 3-role workflow immediately before connecting their own Firebase project.
