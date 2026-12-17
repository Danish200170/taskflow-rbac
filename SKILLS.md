# Skills Registry (`SKILLS.md`)

This document declares the engineering and platform skills required to build, secure, test, and deploy **TaskFlow RBAC** (React + Firebase Task Assignment & Todo Management Web App).

## Imported Platform & Engineering Skills

| Skill | Source / Domain | Purpose in This Project |
| :--- | :--- | :--- |
| `firebase-auth-basics` | Firebase Plugin (`firebase/skills/firebase_auth_basics`) | Email/Password authentication, `onAuthStateChanged` session lifecycle, Web SDK v9+ modular initialization, and auth error handling. |
| `firebase-firestore` | Firebase Plugin (`firebase/skills/firebase_firestore`) | Cloud Firestore data modeling (`users`, `manager_tasks`, `work_items`), modular Web SDK queries (`query`, `where`, `orderBy`, `addDoc`, `updateDoc`), and composite indexes. |
| `firestore-rules-creation` (via `firestore-rules-author`) | Firebase Plugin (`firestore-rules-author` specialist subagent) | Least-privilege Cloud Firestore Security Rules enforcing server-side RBAC for `manager`, `product_manager`, and `employee` roles. |
| `firebase-hosting-basics` | Firebase Plugin (`firebase/skills/firebase_hosting_basics`) | Classic Firebase Hosting configuration (`firebase.json`), SPA rewrites to `/index.html`, preview channels, and blue-green traffic switching. |
| React SPA Architecture | Frontend Engineering | Clean component separation by role (`LoginView`, `ManagerDashboard`, `ProductManagerDashboard`, `EmployeePortal`), accessible forms, and unidirectional state flow. |
| Test-Driven Development (TDD) | Quality Engineering | Strict Red -> Green -> Refactor workflow with Vitest and React Testing Library across domain policies, service layer, and role-based UI flows. |

## Usage Guidelines

1. Always consult the relevant skill documentation before changing Firebase Auth, Firestore queries, or Hosting config.
2. Never edit `firestore.rules` ad hoc without following Firestore security best practices and delegating rule authoring/auditing to the dedicated rules specialist.
3. Keep all dependencies minimal and explicitly declared in `package.json`.
