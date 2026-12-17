# Prompt Engineering Log & Caught AI Mistake (`PROMPTS.md`)

## 1. Weak Prompt vs. Improved Prompt

### Weak Prompt
> "Make a todo app in React and Firebase with login and roles."

**Why it is weak:**
- Does not name the roles (`manager`, `product_manager`, `employee`) or who can assign tasks to whom.
- Leaves out error flows (unauthorized role access, invalid status transitions, bad credentials).
- Mentions no testing requirement (TDD) or server-side security rules (`firestore.rules`), which leads the AI to hide buttons in React while leaving Firestore wide open.
- Gives no file structure, governance setup, or milestone breakdown, causing a single messy dump of code.

---

### Improved Prompt
> "Act as a senior full-stack React + Firebase engineer. Build **TaskFlow RBAC**, a task assignment and todo web app with Email/Password authentication and strict role-based access control for three roles:
> 1. `manager` creates strategic tasks (`manager_tasks`) and assigns them only to `product_manager`.
> 2. `product_manager` views tasks assigned to them and delegates actionable `work_items` only to `employee`.
> 3. `employee` logs into their portal, sees only their upcoming tasks sorted by `dueDate`, and advances status (`todo` → `in_progress` → `done`).
>
> Constraints:
> - Set up `SKILLS.md`, `AGENTS.md`, `RULES.md`, `CONSTITUTION.md`, `PRD.md`, `DECISIONS.md`, and `TASKS.md` before writing code.
> - Enforce RBAC in three layers: pure domain policies, service layer, and least-privilege `firestore.rules`.
> - Follow strict TDD (write failing Vitest + React Testing Library tests first, cover happy paths and error flows for all 4 use cases, minimum 20 passing tests).
> - Commit in small atomic steps per milestone."

**Why it works:**
- Clearly specifies actors, ownership chain, and exact role boundaries.
- Demands defense-in-depth (`firestore.rules` + domain policies + UI isolation) instead of insecure UI-only checks.
- Forces small, verifiable TDD milestones so every line can be reviewed and understood.

---

## 2. One Mistake the AI Made & How It Was Caught

### The Mistake: Stale Workspace State & Firestore Query-vs-Rules Alignment
During implementation and review of Milestone 4 and Milestone 5, two subtle issues surfaced—the most important being **cross-role state & query boundary handling**:

1. **Stale State Across Sign-Out in `src/App.jsx`**:
   - In the initial `App.jsx` implementation, `handleSignOut()` called `await services.authService.signOut()` and `setUser(null)`, relying solely on the downstream `useEffect` to clear `users`, `managerTasks`, and `workItems`.
   - When switching directly from a **Manager** session to a **Product Manager** or **Employee** session in our end-to-end TDD test (`supports the full end-to-end Manager -> Product Manager -> Employee task handoff`), stale state could briefly exist between renders and the multi-role handoff test caught a timing issue while inspecting the freshly rendered PM dashboard.
   - **How it was caught & fixed**: Reviewing the failing E2E test trace and `handleSignOut()` revealed the delayed cleanup. We updated `handleSignOut()` in `src/App.jsx` to synchronously clear `users`, `managerTasks`, and `workItems` on sign-out so zero previous-role data can linger in memory across sessions.

2. **Firestore Security Rules Are Not Filters (`src/services/firestoreRepository.js`)**:
   - While cross-checking `firestore.rules` (line 330: `isManager() && isOwnerOfParentTask(resource.data.parentTaskId)`) against the service layer, we caught that a naive `getDocs(collection(db, "work_items"))` call by a Manager would fail in production with `PERMISSION_DENIED` whenever another Manager's work items exist in the collection—because Firestore rejects any query that could return an unauthorized document.
   - **How it was caught & fixed**: Instead of fetching the whole `work_items` collection, `firestoreRepository.js` queries `work_items` strictly using `where("parentTaskId", "in", chunk)` (chunked in batches of 30) using only the Manager's own `manager_tasks` IDs, ensuring 100% alignment between client queries and `firestore.rules`.
