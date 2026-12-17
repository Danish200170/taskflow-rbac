# Engineering Constitution (`CONSTITUTION.md`)

These non-negotiable principles guide every design and implementation choice in **TaskFlow RBAC**.

## Article I — Defense in Depth for Access Control
UI conditional rendering is for usability, not security. Authorization for `manager`, `product_manager`, and `employee` roles is enforced identically in three layers:
1. **Domain Policy Layer** (`src/domain/rbac.js`) — pure, deterministic permission checks.
2. **Service Layer** (`src/services/taskService.js`) — runtime guards before any write.
3. **Database Layer** (`firestore.rules`) — server-side Cloud Firestore rules verified against `request.auth`.

## Article II — Tests First, Code Second
Behavior is specified through executable tests before implementation exists. Tests cover happy paths, boundary conditions, and explicit error flows so regressions are caught immediately.

## Article III — Small, Finished, and Understandable
A finished, well-tested, readable application beats a sprawling half-built system. Every module has a single responsibility and clear naming so every contributor understands every line committed.

## Article IV — Safe Operations & Reversibility
Deployments follow a blue-green strategy on Firebase Hosting (deploy to preview/green channel -> run smoke checks -> promote live -> instant rollback if needed). Dependencies are kept current via automated Dependabot PRs verified by CI.

## Article V — Transparent Human-AI Collaboration
Architecture tradeoffs are recorded in `DECISIONS.md`, and prompt engineering learnings plus caught AI mistakes are documented honestly in `PROMPTS.md`.
