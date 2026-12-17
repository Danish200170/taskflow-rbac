import { describe, it, expect, beforeEach } from "vitest";
import { ROLES, AppError } from "../domain/rbac.js";
import { createDemoBackend } from "./demoRepository.js";
import { createTaskService } from "./taskService.js";
import { createAuthService } from "./authService.js";

describe("Auth and Task Services (TDD integration with repository)", () => {
  let backend;
  let authService;
  let taskService;

  beforeEach(() => {
    backend = createDemoBackend({ persist: false });
    authService = createAuthService(backend.authRepo);
    taskService = createTaskService(backend.taskRepo);
  });

  it("signs in seeded manager, product manager, and employee accounts with email and password", async () => {
    const manager = await authService.signIn("manager@taskflow.dev", "manager123");
    expect(manager.role).toBe(ROLES.MANAGER);

    const pm = await authService.signIn("pm@taskflow.dev", "product123");
    expect(pm.role).toBe(ROLES.PRODUCT_MANAGER);

    const employee = await authService.signIn("employee@taskflow.dev", "employee123");
    expect(employee.role).toBe(ROLES.EMPLOYEE);
  });

  it("rejects invalid credentials and unknown users during sign-in (Use Case 1 error flow)", async () => {
    await expect(
      authService.signIn("manager@taskflow.dev", "wrongpass")
    ).rejects.toThrow(AppError);

    await expect(
      authService.signIn("unknown@taskflow.dev", "password123")
    ).rejects.toThrow(/Invalid email or password/i);
  });

  it("registers a new user account with a valid role and rejects duplicate emails", async () => {
    const created = await authService.signUp({
      name: "Neha Verma",
      email: "neha@taskflow.dev",
      password: "password123",
      role: ROLES.EMPLOYEE,
    });
    expect(created.email).toBe("neha@taskflow.dev");
    expect(created.role).toBe(ROLES.EMPLOYEE);

    await expect(
      authService.signUp({
        name: "Duplicate User",
        email: "neha@taskflow.dev",
        password: "password123",
        role: ROLES.EMPLOYEE,
      })
    ).rejects.toThrow(/already exists/i);
  });

  it("allows a manager to create a task assigned to a product manager (Use Case 2 happy path)", async () => {
    const manager = await authService.signIn("manager@taskflow.dev", "manager123");
    const users = await taskService.listUsers();
    const pm = users.find((u) => u.role === ROLES.PRODUCT_MANAGER);

    const task = await taskService.createManagerTask(manager, {
      title: "Q4 Mobile App Release",
      description: "Coordinate engineering and QA milestones.",
      dueDate: "2026-12-30",
      assignedPmUid: pm.uid,
    });

    expect(task.id).toBeTruthy();
    expect(task.createdByUid).toBe(manager.uid);
    expect(task.assignedPmUid).toBe(pm.uid);
    expect(task.status).toBe("assigned");

    const managerTasks = await taskService.listManagerTasks(manager);
    expect(managerTasks.some((t) => t.id === task.id)).toBe(true);
  });

  it("blocks a manager from assigning a strategic task to an employee (Use Case 2 error flow)", async () => {
    const manager = await authService.signIn("manager@taskflow.dev", "manager123");
    const users = await taskService.listUsers();
    const employee = users.find((u) => u.role === ROLES.EMPLOYEE);

    await expect(
      taskService.createManagerTask(manager, {
        title: "Invalid Direct Delegation",
        description: "Should not bypass Product Manager.",
        dueDate: "2026-12-30",
        assignedPmUid: employee.uid,
      })
    ).rejects.toThrow(/Product Manager/i);
  });

  it("blocks non-managers from creating manager tasks", async () => {
    const pm = await authService.signIn("pm@taskflow.dev", "product123");

    await expect(
      taskService.createManagerTask(pm, {
        title: "Unauthorized Task",
        description: "",
        dueDate: "2026-12-30",
        assignedPmUid: pm.uid,
      })
    ).rejects.toThrow(/Only managers/i);
  });

  it("allows a product manager to break an assigned task into an employee work item (Use Case 3 happy path)", async () => {
    const pm = await authService.signIn("pm@taskflow.dev", "product123");
    const assignedTasks = await taskService.listManagerTasks(pm);
    expect(assignedTasks.length).toBeGreaterThan(0);

    const users = await taskService.listUsers();
    const employee = users.find((u) => u.role === ROLES.EMPLOYEE);

    const item = await taskService.createWorkItem(pm, {
      parentTaskId: assignedTasks[0].id,
      title: "Implement Firestore indexes",
      notes: "Add composite indexes for dueDate sorting.",
      priority: "high",
      dueDate: "2026-12-22",
      assignedToUid: employee.uid,
    });

    expect(item.id).toBeTruthy();
    expect(item.assignedByPmUid).toBe(pm.uid);
    expect(item.assignedToUid).toBe(employee.uid);
    expect(item.status).toBe("todo");
  });

  it("blocks a PM from delegating under another PM's task or assigning to a manager (Use Case 3 error flow)", async () => {
    const pm1 = await authService.signIn("pm@taskflow.dev", "product123");
    const pm2 = await authService.signUp({
      name: "Second PM",
      email: "pm2@taskflow.dev",
      password: "password123",
      role: ROLES.PRODUCT_MANAGER,
    });
    const users = await taskService.listUsers();
    const manager = users.find((u) => u.role === ROLES.MANAGER);
    const employee = users.find((u) => u.role === ROLES.EMPLOYEE);
    const pm1Tasks = await taskService.listManagerTasks(pm1);

    await expect(
      taskService.createWorkItem(pm2, {
        parentTaskId: pm1Tasks[0].id,
        title: "Cross-PM hijack attempt",
        notes: "",
        priority: "medium",
        dueDate: "2026-12-24",
        assignedToUid: employee.uid,
      })
    ).rejects.toThrow(/not assigned to you/i);

    await expect(
      taskService.createWorkItem(pm1, {
        parentTaskId: pm1Tasks[0].id,
        title: "Assign up the chain",
        notes: "",
        priority: "low",
        dueDate: "2026-12-24",
        assignedToUid: manager.uid,
      })
    ).rejects.toThrow(/assigned to an Employee/i);
  });

  it("lists only the logged-in employee's upcoming work items sorted by dueDate (Use Case 4 happy path)", async () => {
    const emp1 = await authService.signIn("employee@taskflow.dev", "employee123");
    const emp2 = await authService.signUp({
      name: "Other Employee",
      email: "emp2@taskflow.dev",
      password: "password123",
      role: ROLES.EMPLOYEE,
    });
    const pm = await authService.signIn("pm@taskflow.dev", "product123");
    const pmTasks = await taskService.listManagerTasks(pm);

    await taskService.createWorkItem(pm, {
      parentTaskId: pmTasks[0].id,
      title: "Emp2 private task",
      notes: "",
      priority: "low",
      dueDate: "2026-12-18",
      assignedToUid: emp2.uid,
    });

    const emp1Items = await taskService.listWorkItems(emp1);
    expect(emp1Items.length).toBeGreaterThan(0);
    expect(emp1Items.every((item) => item.assignedToUid === emp1.uid)).toBe(true);

    const dueDates = emp1Items.map((item) => item.dueDate);
    expect(dueDates).toEqual([...dueDates].sort());
  });

  it("allows an employee to advance their own work item status todo -> in_progress -> done", async () => {
    const employee = await authService.signIn("employee@taskflow.dev", "employee123");
    const items = await taskService.listWorkItems(employee);
    const todoItem = items.find((i) => i.status === "todo");
    expect(todoItem).toBeTruthy();

    const inProgress = await taskService.updateWorkItemStatus(
      employee,
      todoItem.id,
      "in_progress"
    );
    expect(inProgress.status).toBe("in_progress");

    const done = await taskService.updateWorkItemStatus(
      employee,
      todoItem.id,
      "done"
    );
    expect(done.status).toBe("done");
  });

  it("blocks an employee from updating another employee's work item or skipping states (Use Case 4 error flow)", async () => {
    const emp1 = await authService.signIn("employee@taskflow.dev", "employee123");
    const emp2 = await authService.signUp({
      name: "Second Employee",
      email: "emp2@taskflow.dev",
      password: "password123",
      role: ROLES.EMPLOYEE,
    });

    const emp1Items = await taskService.listWorkItems(emp1);
    const todoItem = emp1Items.find((i) => i.status === "todo");

    await expect(
      taskService.updateWorkItemStatus(emp2, todoItem.id, "in_progress")
    ).rejects.toThrow(/only update your own/i);

    await expect(
      taskService.updateWorkItemStatus(emp1, todoItem.id, "done")
    ).rejects.toThrow(/Invalid status transition/i);
  });

  it("blocks employees from listing manager-level strategic tasks", async () => {
    const employee = await authService.signIn("employee@taskflow.dev", "employee123");
    const managerTasks = await taskService.listManagerTasks(employee);
    expect(managerTasks).toEqual([]);
  });

  it("allows a product manager to split a task across two or more employees at once", async () => {
    const pm = await authService.signIn("pm@taskflow.dev", "product123");
    const pmTasks = await taskService.listManagerTasks(pm);
    const users = await taskService.listUsers();
    const employees = users.filter((u) => u.role === ROLES.EMPLOYEE);
    expect(employees.length).toBeGreaterThanOrEqual(2);

    const createdItems = await taskService.createWorkItemsForEmployees(pm, {
      parentTaskId: pmTasks[0].id,
      title: "QA Regression Pass",
      notes: "Verify role flows independently.",
      priority: "high",
      dueDate: "2026-12-26",
      assignedToUids: [employees[0].uid, employees[1].uid],
    });

    expect(createdItems).toHaveLength(2);
    expect(createdItems.map((i) => i.assignedToUid)).toEqual([
      employees[0].uid,
      employees[1].uid,
    ]);
    expect(createdItems.every((i) => i.status === "todo")).toBe(true);

    const emp1Items = await taskService.listWorkItems(employees[0]);
    const emp2Items = await taskService.listWorkItems(employees[1]);
    expect(emp1Items.some((i) => i.title === "QA Regression Pass")).toBe(true);
    expect(emp2Items.some((i) => i.title === "QA Regression Pass")).toBe(true);
  });

  it("rejects splitting a task if employee list is empty or includes a non-employee", async () => {
    const pm = await authService.signIn("pm@taskflow.dev", "product123");
    const pmTasks = await taskService.listManagerTasks(pm);
    const users = await taskService.listUsers();
    const manager = users.find((u) => u.role === ROLES.MANAGER);
    const employee = users.find((u) => u.role === ROLES.EMPLOYEE);

    await expect(
      taskService.createWorkItemsForEmployees(pm, {
        parentTaskId: pmTasks[0].id,
        title: "Unassigned Split",
        notes: "",
        priority: "medium",
        dueDate: "2026-12-26",
        assignedToUids: [],
      })
    ).rejects.toThrow(/at least one employee/i);

    await expect(
      taskService.createWorkItemsForEmployees(pm, {
        parentTaskId: pmTasks[0].id,
        title: "Invalid Mixed Roles",
        notes: "",
        priority: "medium",
        dueDate: "2026-12-26",
        assignedToUids: [employee.uid, manager.uid],
      })
    ).rejects.toThrow(/assigned to an Employee/i);
  });
});
