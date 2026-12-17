# TaskFlow RBAC

A role-based task assignment and todo management web application built with **React (Vite)** and **Firebase (Authentication, Cloud Firestore, Firestore Security Rules, and Firebase Hosting)** using **Test-Driven Development (TDD)**.

## Role Hierarchy & Access Control

```text
Manager  ──(assigns strategic tasks)──▶  Product Manager  ──(delegates work items)──▶  Employee
```

| Role | What They See & Do | Blocked Actions |
| :--- | :--- | :--- |
| **Manager** (`manager`) | Sign in, create strategic tasks (`manager_tasks`), assign them to Product Managers, and view downstream work-item completion progress. | Cannot assign manager tasks directly to Employees; cannot mutate Employee work-item status. |
| **Product Manager** (`product_manager`) | Sign in, view tasks assigned to them by Managers, break them into prioritized `work_items`, and assign them to Employees. | Cannot create top-level Manager tasks; cannot delegate under another PM's task; cannot assign to non-Employees. |
| **Employee** (`employee`) | Sign in to the Employee Task Portal, view **only** their own upcoming tasks sorted by due date, filter by status, and advance status (`todo` → `in_progress` → `done`). | Cannot view Manager tasks or other Employees' tasks; cannot reverse/skip status transitions. |

RBAC is enforced across **three layers**:
1. Pure domain policies (`src/domain/rbac.js`)
2. Service guards (`src/services/taskService.js`)
3. Server-side Cloud Firestore Security Rules (`firestore.rules`)

---

## Quick Start (Offline Demo Mode — Zero Setup)

Prerequisites: **Node.js 20+** (tested on Node 22) and **npm**.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).
When Firebase environment variables are not set, the app automatically runs in **Demo Mode** with pre-seeded accounts so you can test the full 3-role workflow immediately:

| Role | Email | Password |
| :--- | :--- | :--- |
| Manager | `manager@taskflow.dev` | `manager123` |
| Product Manager | `pm@taskflow.dev` | `product123` |
| Employee | `employee@taskflow.dev` | `employee123` |

---

## Running Tests & Production Build

```bash
# Run all 35 automated tests (domain policies, services, and React RBAC UI flows)
npm test

# Watch mode during development
npm run test:watch

# Build the production bundle into dist/
npm run build
```

---

## Connecting to Live Firebase (Auth, Firestore & Hosting)

When you are ready to run against a real Firebase project:

1. **Log in to Firebase CLI** (only needed once on your machine):
   ```bash
   npx -y firebase-tools@latest login
   ```
2. **Select or create your Firebase project**:
   ```bash
   npx -y firebase-tools@latest projects:list
   npx -y firebase-tools@latest use --add
   ```
3. **Copy `.env.example` to `.env`** and fill in your Firebase Web App config (from Firebase Console → Project Settings → Your Apps, or `npx -y firebase-tools@latest apps:sdkconfig WEB`):
   ```bash
   cp .env.example .env
   ```
4. **Deploy Auth config, Firestore Rules, Indexes, and Hosting**:
   ```bash
   npm run build
   npx -y firebase-tools@latest deploy --only auth,firestore,hosting
   ```
5. *(Optional)* **Run locally against the Firebase Emulator Suite**:
   Set `VITE_USE_FIREBASE_EMULATOR=true` in `.env` and start emulators:
   ```bash
   npx -y firebase-tools@latest emulators:start
   ```

---

## Blue-Green Deployment Plan

To deploy updates safely with zero downtime and instant rollback, **TaskFlow RBAC** uses Firebase Hosting's **live channel (Blue)** and a **staging preview channel (Green)**:

1. **Current State (Blue = Live)**:
   - Production traffic is served from Firebase Hosting's `live` channel (`<project-id>.web.app`).
2. **Build & Deploy Green Environment**:
   - CI passes (`npm test` + `npm run build`) on the release commit.
   - Deploy the candidate build to the isolated `green` preview channel without touching live users:
     ```bash
     npm run build
     npx -y firebase-tools@latest hosting:channel:deploy green --expires 7d
     ```
   - Deploy backward-compatible `firestore.rules` and `firestore.indexes.json` before switching frontend traffic (expand-and-contract schema rule).
3. **Smoke-Test Green**:
   - Verify the three core journeys on the generated `green` preview URL:
     - Email/Password sign-in & error alert on bad password
     - Manager → Product Manager → Employee task handoff
     - Employee status progression (`todo` → `in_progress` → `done`) and zero console/permission errors.
4. **Cut Over Traffic (Promote Green → Live)**:
   - Atomically clone the verified `green` build onto the `live` channel (zero-downtime atomic swap):
     ```bash
     npx -y firebase-tools@latest hosting:clone <site-id>:green <site-id>:live
     ```
5. **Monitor & Instant Rollback**:
   - Monitor Firebase Auth errors, Firestore permission-denied counts, and Hosting metrics for 15 minutes.
   - If any regression appears, immediately roll back to the previous Blue release via Firebase Console → Hosting → Release History → **Rollback** (takes seconds, restoring the exact previous immutable bundle).

---

## Project Documentation

- [SKILLS.md](./SKILLS.md) — Required platform and engineering skills
- [AGENTS.md](./AGENTS.md) — Agent workflow, TDD rules, and architecture boundaries
- [RULES.md](./RULES.md) — Operational rules for contributors
- [CONSTITUTION.md](./CONSTITUTION.md) — Non-negotiable engineering principles
- [PRD.md](./PRD.md) — Problem statement, roles, features, 4 use cases with error flows, and data model
- [DECISIONS.md](./DECISIONS.md) — Architecture options considered and rationale
- [TASKS.md](./TASKS.md) — Milestone breakdown
- [PROMPTS.md](./PROMPTS.md) — Weak vs. improved prompt comparison and a caught AI mistake
