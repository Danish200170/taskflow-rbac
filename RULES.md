# Project Rules (`RULES.md`)

These operational rules govern every change made in this repository.

## 1. Governance Before Code
- `SKILLS.md`, `AGENTS.md`, `RULES.md`, `CONSTITUTION.md`, `PRD.md`, `DECISIONS.md`, and `TASKS.md` must exist and be committed before any application source code is written.

## 2. Strict TDD Compliance
- New behavior and bug fixes require failing tests written **before** production code.
- Maintain at least **20 passing automated tests** covering RBAC policies, service operations, UI rendering, and error flows.
- Pull requests must not merge if any test or production build fails in GitHub Actions.

## 3. Role Hierarchy Enforcement
- `manager` -> creates strategic tasks (`manager_tasks`) and assigns them **only** to `product_manager` users.
- `product_manager` -> views tasks assigned to them, breaks them into actionable `work_items`, and assigns them **only** to `employee` users.
- `employee` -> views **only** upcoming `work_items` assigned to them and updates status through valid transitions (`todo` -> `in_progress` -> `done`).
- Cross-role or cross-user unauthorized operations must throw explicit, user-friendly errors and be denied by `firestore.rules`.

## 4. Code Clarity & Simplicity
- Every line of code must be easy for a human reviewer to read and explain.
- Avoid hidden magic, over-abstraction, or unnecessary third-party libraries.
- Validate all user inputs (email format, password length, non-empty titles, valid due dates, valid roles/statuses) before writing to storage.

## 5. Secrets & Configuration Hygiene
- All Firebase web configuration values must be loaded via `import.meta.env.VITE_FIREBASE_*`.
- Never log passwords, tokens, or raw credentials.

## 6. Small Incremental Commits
- Each commit should map to a single logical step (docs, scaffold, rules, failing tests, implementation, CI/CD).
