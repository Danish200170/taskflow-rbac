# Product Requirements Document (`PRD.md`)

## 1. Problem Statement

Small engineering and product teams frequently lose clarity across the delivery chain: Managers communicate goals in chat, Product Managers track breakdowns in spreadsheets, and Employees have to hunt across tools to see what tasks are coming up next. Without clear role boundaries, team members accidentally modify tasks outside their scope or miss deadlines.

**TaskFlow RBAC** solves this by providing a lightweight, role-based task assignment and todo management web app where each role sees a focused workspace tailored to its exact responsibility in the delivery chain:

`Manager` -> assigns strategic tasks to -> `Product Manager` -> assigns actionable work items to -> `Employee`

## 2. Target Users & Roles

| Role (`role` key) | Who They Are | Core Permissions |
| :--- | :--- | :--- |
| **Manager** (`manager`) | Engineering / Department Manager | Sign in with email/password, create high-level tasks (`manager_tasks`), assign them to a Product Manager, and track overall assignment progress. |
| **Product Manager** (`product_manager`) | Product Owner / PM | Sign in with email/password, view tasks assigned to them by Managers, break those tasks into actionable employee `work_items`, and assign them to Employees. |
| **Employee** (`employee`) | Individual Contributor | Sign in with email/password, view their personal portal of upcoming assigned work items sorted by due date, and update task status (`todo` -> `in_progress` -> `done`). |

## 3. Core Features (5 Features)

1. **Email & Password Authentication with Role Profiles**
   - Users sign in via Firebase Authentication (Email/Password) and load their role profile from Firestore (`users/{uid}`).
   - Includes a local Demo Mode fallback (with pre-seeded Manager, Product Manager, and Employee accounts) when Firebase env variables are not configured, enabling immediate local verification.
2. **Role-Based Access Control (RBAC) UI & Firestore Security Rules**
   - Each role gets a dedicated dashboard/portal with strict UI and backend enforcement.
   - Unauthorized actions are blocked both in the application service layer and in `firestore.rules`.
3. **Manager-to-Product-Manager Task Assignment**
   - Managers create high-level tasks with title, description, due date, and target Product Manager.
   - Managers can view all tasks they created and monitor downstream progress.
4. **Product-Manager-to-Employee Work Breakdown**
   - Product Managers see tasks assigned to them by Managers and create linked actionable `work_items` assigned to specific Employees with priority (`low`, `medium`, `high`) and due date.
5. **Employee Upcoming Tasks Portal & Status Progression**
   - Employees log in to view only their own upcoming tasks sorted chronologically by due date, filter by status, and transition status (`todo` -> `in_progress` -> `done`).

## 4. Use Cases & Error Flows

### Use Case 1: Email & Password Sign-In
- **Actor**: Any user (`manager`, `product_manager`, or `employee`)
- **Happy Path**:
  1. User enters valid email and password on the login form and clicks **Sign In**.
  2. Auth service verifies credentials via Firebase Auth (or Demo Auth) and fetches the user's profile document (`users/{uid}`).
  3. App routes the user directly to the workspace matching their role (`ManagerDashboard`, `ProductManagerDashboard`, or `EmployeePortal`).
- **Error Flow**:
  - User submits an invalid email format, a password shorter than 6 characters, or wrong credentials.
  - System blocks submission or catches Firebase Auth error (`auth/invalid-credential`), displays a clear inline error alert without exposing stack traces, and keeps the user on the login screen.

### Use Case 2: Manager Assigns a Task to a Product Manager
- **Actor**: `manager`
- **Happy Path**:
  1. Authenticated Manager opens the Manager Dashboard.
  2. Manager fills in task title, description, due date, and selects a user with role `product_manager`.
  3. Service validates role permissions and payload, writes the task to `manager_tasks`, and updates the task list immediately.
- **Error Flow**:
  - A non-manager attempts to create a manager task, OR the Manager tries to assign the task to an `employee` (instead of a `product_manager`), OR submits an empty title / past or missing due date.
  - System rejects the operation with a descriptive validation/authorization error (`FORBIDDEN_ROLE` or `INVALID_ASSIGNEE_ROLE` or `VALIDATION_ERROR`) and writes nothing to Firestore.

### Use Case 3: Product Manager Assigns Work Items to an Employee
- **Actor**: `product_manager`
- **Happy Path**:
  1. Authenticated Product Manager views tasks assigned to them in the PM Dashboard.
  2. PM selects one of their assigned manager tasks, enters a work item title, priority, due date, and chooses a target `employee`.
  3. Service verifies the PM owns the parent task and the target user is an `employee`, then writes a document to `work_items` with status `todo`.
- **Error Flow**:
  - PM attempts to create a work item under a manager task assigned to a *different* PM, OR attempts to assign the work item to a `manager` or `product_manager`, OR omits required fields.
  - System rejects the write with an explicit error (`NOT_PARENT_TASK_OWNER` or `INVALID_ASSIGNEE_ROLE`) and displays an actionable error banner.

### Use Case 4: Employee Views Upcoming Tasks and Updates Status
- **Actor**: `employee`
- **Happy Path**:
  1. Authenticated Employee opens the Employee Portal.
  2. Portal loads only `work_items` where `assignedToUid === currentUser.uid`, sorted by ascending `dueDate`.
  3. Employee clicks **Start Task** (`todo` -> `in_progress`) or **Mark Done** (`in_progress` -> `done`).
  4. Service updates the document status and refreshes the UI badge and counters.
- **Error Flow**:
  - Employee attempts to update a work item assigned to another employee, OR attempts an invalid status transition (e.g., jumping directly to an unknown status or mutating a `done` task back to `todo`).
  - System blocks the mutation with `FORBIDDEN_RESOURCE` or `INVALID_STATUS_TRANSITION`, preserves existing state, and surfaces the error message.

## 5. Firestore Data Model

- `users/{uid}`
  - `uid`: string
  - `name`: string
  - `email`: string
  - `role`: `"manager" | "product_manager" | "employee"`
  - `createdAt`: string (ISO-8601)
- `manager_tasks/{taskId}`
  - `id`: string
  - `title`: string
  - `description`: string
  - `dueDate`: string (`YYYY-MM-DD`)
  - `createdByUid`: string (must be `manager`)
  - `assignedPmUid`: string (must be `product_manager`)
  - `status`: `"assigned" | "in_progress" | "completed"`
  - `createdAt`: string (ISO-8601)
- `work_items/{itemId}`
  - `id`: string
  - `parentTaskId`: string (references `manager_tasks/{taskId}`)
  - `title`: string
  - `notes`: string
  - `priority`: `"low" | "medium" | "high"`
  - `dueDate`: string (`YYYY-MM-DD`)
  - `assignedByPmUid`: string (must be `product_manager`)
  - `assignedToUid`: string (must be `employee`)
  - `status`: `"todo" | "in_progress" | "done"`
  - `createdAt`: string (ISO-8601)
  - `updatedAt`: string (ISO-8601)

## 6. Milestone Breakdown

See `TASKS.md` for the detailed task-by-task execution checklist across 5 milestones:
1. **Milestone 1**: Governance, PRD, Decisions & Firebase/React Project Scaffold
2. **Milestone 2**: Cloud Firestore Security Rules (`firestore.rules`) & Indexes
3. **Milestone 3**: RBAC Domain Policy Engine & Validation (TDD)
4. **Milestone 4**: Auth & Task Service Layer + Firebase/Demo Repositories (TDD)
5. **Milestone 5**: Role-Based React UI, CI/CD, Dependabot & Documentation (TDD)
