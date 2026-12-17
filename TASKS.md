# Milestone & Task Plan (`TASKS.md`)

Derived from `PRD.md`, executed strictly milestone-by-milestone using TDD.

## Milestone 1: Governance, PRD & Project Scaffold
- [x] Create `SKILLS.md`, `AGENTS.md`, `RULES.md`, `CONSTITUTION.md`
- [x] Create `PRD.md`, `DECISIONS.md`, `TASKS.md`
- [x] Commit governance docs before any code
- [x] Initialize React + Vite + Vitest + Firebase project (`package.json`, `vite.config.js`, `index.html`, `.env.example`, `.gitignore`)
- [x] Configure `firebase.json` and `firestore.indexes.json`

## Milestone 2: Cloud Firestore Security Rules
- [x] Author `firestore.rules` via `firestore-rules-author` specialist subagent enforcing RBAC for `users`, `manager_tasks`, and `work_items`
- [x] Verify rules cover least-privilege read/write and prevent role self-escalation

## Milestone 3: RBAC Domain Policy & Validation Engine (TDD)
- [x] Write failing unit tests (`src/domain/rbac.test.js`) for roles, permissions, task validation, status transitions, and error flows
- [x] Implement `src/domain/rbac.js` and make all 15 domain tests pass

## Milestone 4: Auth & Task Services + Firebase/Demo Adapters (TDD)
- [x] Write failing service tests (`src/services/taskService.test.js`) for login, manager->PM assignment, PM->employee work item creation, employee upcoming tasks & status updates, and error flows
- [x] Implement `src/services/firebaseClient.js`, `src/services/demoRepository.js`, `src/services/firestoreRepository.js`, `src/services/authService.js`, `src/services/taskService.js`, and `src/services/backendFactory.js`
- [x] Verify all 12 service tests pass (27 total)

## Milestone 5: Role-Based React UI, CI/CD & Final Documentation (TDD)
- [x] Write failing React component & integration tests (`src/components/App.test.jsx`) covering login errors, Manager Dashboard, PM Dashboard, Employee Portal RBAC isolation, and full cross-role handoff
- [x] Implement React components and styling (`src/App.jsx`, `src/components/*`, `src/styles.css`)
- [x] Verify 35 passing tests (`npm test`) and clean production build (`npm run build`)
- [x] Add `.github/workflows/ci.yml` and `.github/dependabot.yml`
- [x] Write `README.md` (with run instructions, Firebase login/deploy steps, and blue-green deployment plan) and `PROMPTS.md`
