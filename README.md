# MetroPolis IT Task Management (`taskflow-rbac`)

A role-based task assignment and todo management web application built with **React 19 (Vite)** and **Firebase (Authentication, Cloud Firestore, Firestore Security Rules, and Firebase Hosting)** using **Test-Driven Development (TDD)**.

## Role Hierarchy & Access Control

```text
Manager  ──(assigns strategic initiatives)──▶  Product Manager  ──(splits & delegates work items)──▶  Employee(s)
```

| Role | What They See & Do | Blocked Actions |
| :--- | :--- | :--- |
| **Manager** (`manager`) | Sign in, create strategic initiatives (`manager_tasks`), assign them to Product Managers, inspect initiative breakdowns, view the Team Directory, and track downstream completion progress. | Cannot assign manager tasks directly to Employees; cannot mutate Employee work-item status. |
| **Product Manager** (`product_manager`) | Sign in, view initiatives assigned to them by Managers, break them into prioritized `work_items`, and assign or **split a single task across two or more Employees** at once. | Cannot create top-level Manager tasks; cannot delegate under another PM's task; cannot assign to non-Employees. |
| **Employee** (`employee`) | Sign in to the Employee Task Portal, view **only** their own upcoming tasks sorted by due date, search and filter by status, inspect task details, and advance status (`todo` → `in_progress` → `done`). | Cannot view Manager tasks or other Employees' tasks; cannot reverse/skip status transitions. |

RBAC is enforced across **three layers**:
1. Pure domain policies (`src/domain/rbac.js`)
2. Service guards (`src/services/taskService.js`)
3. Server-side Cloud Firestore Security Rules (`firestore.rules`)

---

## Prerequisites

- **Node.js 20+** (tested on Node 22 on Linux/WSL and Node 25 on Windows)
- **npm 10+** (bundled with Node.js)
- **Git** (for cloning the repository)
- *(Optional, for Live Firebase Mode only)* A Google account with a Firebase project (Authentication + Cloud Firestore enabled)

---

## Step-by-Step: Run Locally (Demo Mode — Zero Firebase Setup)

When Firebase environment variables are not configured, the application automatically boots in **Demo Mode** with pre-seeded users and tasks so you can run and test the complete 3-role workflow immediately without external credentials.

### 1. Clone the Repository

```bash
git clone https://github.com/Danish200170/taskflow-rbac.git
cd taskflow-rbac
```

### 2. Install Dependencies

```bash
npm ci
```

*(You can also run `npm install` if you prefer.)*

### 3. Start the Development Server

```bash
npm run dev
```

### 4. Open the Application in Your Browser

Open the local URL printed by Vite in your terminal (default: `http://localhost:5173`).

Sign in with any of the pre-seeded **Demo Mode** accounts (or click a quick-fill demo button on the login screen):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Manager** | `manager@taskflow.dev` | `manager123` |
| **Product Manager** | `pm@taskflow.dev` | `product123` |
| **Employee** | `employee@taskflow.dev` | `employee123` |

### 5. Walkthrough to Verify the Full Flow
1. Sign in as **Manager** → create a new strategic initiative and assign it to the Product Manager → sign out.
2. Sign in as **Product Manager** → select the initiative, enter a work item title/priority/due date, select one or multiple Employees to split the task across, and submit → sign out.
3. Sign in as **Employee** → search/filter upcoming tasks, open a task detail modal, and advance status (`To Do` → `In Progress` → `Done`).

---

## Running Automated Tests & Production Build

All **45 automated tests** (4 Vitest suites covering RBAC domain rules, task services & multi-employee splitting, Firebase session persistence, and React UI flows) run offline without needing Firebase credentials:

```bash
# Run all 45 automated tests once (CI mode)
npm test

# Run tests in interactive watch mode during development
npm run test:watch

# Build the optimized production bundle into dist/
npm run build

# Preview the production build locally (http://localhost:4173)
npm run preview
```

---

## Step-by-Step: Connect & Deploy to Live Firebase (Auth, Firestore & Hosting)

Follow these steps to switch from Demo Mode to a real Firebase backend:

### 1. Enable Firebase Services
In the [Firebase Console](https://console.firebase.google.com/), create or open your project and enable:
- **Authentication** → Sign-in method → **Email/Password**
- **Cloud Firestore** → Create database (production mode)

### 2. Log In to Firebase CLI & Link Your Project

```bash
# Sign in once on your machine
npx -y firebase-tools@latest login

# List your projects and link the active project in .firebaserc
npx -y firebase-tools@latest projects:list
npx -y firebase-tools@latest use --add
```

### 3. Create Your Local `.env` File

Copy `.env.example` to `.env` (never commit `.env` — it is already listed in `.gitignore`):

**macOS / Linux / WSL:**
```bash
cp .env.example .env
```

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

Fill in the `VITE_FIREBASE_*` values from **Firebase Console → Project Settings → Your Apps → Web App** (or run `npx -y firebase-tools@latest apps:sdkconfig WEB`):

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_USE_FIREBASE_EMULATOR=false
```

### 4. Deploy Security Rules, Indexes & Production Build

```bash
# 1. Verify tests pass and compile dist/
npm test
npm run build

# 2. Deploy Firestore rules, indexes, and Hosting
npx -y firebase-tools@latest deploy --only firestore,hosting
```

### 5. Run Locally Against Live Firebase (or Emulators)
- Restart `npm run dev` after saving `.env` — the app automatically switches from Demo Mode to **Live Firebase Mode** with persistent Auth sessions across page reloads.
- *(Optional)* To test against local Firebase Emulators instead of production Firestore/Auth, set `VITE_USE_FIREBASE_EMULATOR=true` in `.env` and run:
  ```bash
  npx -y firebase-tools@latest emulators:start
  ```

---

## Troubleshooting

- **App opens in Demo Mode instead of Firebase Mode:** Ensure `.env` exists in the project root with both `VITE_FIREBASE_API_KEY` and `VITE_FIREBASE_PROJECT_ID` set, then restart `npm run dev`.
- **Port `5173` already in use:** Vite automatically selects the next free port, or pass one explicitly with `npm run dev -- --port 5174`.
- **Clean dependency reinstall:** Delete `node_modules` and run `npm ci`.

---

## Blue-Green Deployment Plan

To deploy updates safely with zero downtime and instant rollback, **MetroPolis IT Task Management (`taskflow-rbac`)** uses Firebase Hosting's **live channel (Blue)** and a **staging preview channel (Green)**:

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
   - Verify the core journeys on the generated `green` preview URL:
     - Email/Password sign-in & error alert on invalid credentials
     - Manager → Product Manager → Employee task handoff & multi-employee task splitting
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
