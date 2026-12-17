# Milestone & Task Plan (`TASKS.md`)

Derived from `PRD.md`, executed strictly milestone-by-milestone using TDD.

## Milestone 1: Governance, PRD & Project Scaffold
- [x] Create `SKILLS.md`, `AGENTS.md`, `RULES.md`, `CONSTITUTION.md`
- [x] Create `PRD.md`, `DECISIONS.md`, `TASKS.md`
- [ ] Commit governance docs before any code
- [ ] Initialize React + Vite + Vitest + Firebase project (`package.json`, `vite.config.js`, `index.html`, `.env.example`, `.gitignore`)
- [ ] Configure `firebase.json` and `firestore.indexes.json`

## Milestone 2: Cloud Firestore Security Rules
- [ ] Author `firestore.rules` via `firestore-rules-author` specialist subagent enforcing RBAC for `users`, `manager_tasks`, and `work_items`
- [ ] Verify rules cover least-privilege read/write and prevent role self-escalation

## Milestone 3: RBAC Domain Policy & Validation Engine (TDD)
- [ ] Write failing unit tests (`src/domain/rbac.test.js`) for roles, permissions, task validation, status transitions, and error flows
- [ ] Implement `src/domain/rbac.js` and make all domain tests pass

## Milestone 4: Auth & Task Services + Firebase/Demo Adapters (TDD)
- [ ] Write failing service tests (`src/services/taskService.test.js`) for login, manager->PM assignment, PM->employee work item creation, employee upcoming tasks & status updates, and error flows
- [ ] Implement `src/services/firebaseClient.js`, `src/services/demoRepository.js`, `src/services/firestoreRepository.js`, `src/services/authService.js`, and `src/services/taskService.js`
- [ ] Verify all service tests pass

## Milestone 5: Role-Based React UI, CI/CD & Final Documentation (TDD)
- [ ] Write failing React component & integration tests (`src/components/App.test.jsx`) covering login errors, Manager Dashboard, PM Dashboard, and Employee Portal RBAC isolation
- [ ] Implement React components and styling (`src/App.jsx`, `src/components/*`, `src/styles.css`)
- [ ] Verify >= 20 passing tests (`npm test`) and clean production build (`npm run build`)
- [ ] Add `.github/workflows/ci.yml` and `.github/dependabot.yml`
- [ ] Write `README.md` (with run instructions, Firebase login/deploy steps, and blue-green deployment plan) and `PROMPTS.md`
