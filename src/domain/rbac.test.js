import { describe, it, expect } from "vitest";
import {
  ROLES,
  AppError,
  isValidRole,
  getRoleLabel,
  getPermissionsForRole,
  validateCredentials,
  validateManagerTaskInput,
  validateWorkItemInput,
  assertCanAssignManagerTask,
  assertCanAssignWorkItem,
  assertCanUpdateWorkItemStatus,
  getNextWorkItemStatus,
  sortByUpcomingDueDate,
} from "./rbac.js";

describe("RBAC roles and permission matrix", () => {
  it("accepts only manager, product_manager, and employee roles", () => {
    expect(isValidRole(ROLES.MANAGER)).toBe(true);
    expect(isValidRole(ROLES.PRODUCT_MANAGER)).toBe(true);
    expect(isValidRole(ROLES.EMPLOYEE)).toBe(true);
    expect(isValidRole("admin")).toBe(false);
    expect(isValidRole("")).toBe(false);
  });

  it("maps role keys to human-readable labels", () => {
    expect(getRoleLabel(ROLES.MANAGER)).toBe("Manager");
    expect(getRoleLabel(ROLES.PRODUCT_MANAGER)).toBe("Product Manager");
    expect(getRoleLabel(ROLES.EMPLOYEE)).toBe("Employee");
  });

  it("grants strictly scoped UI and action permissions per role", () => {
    expect(getPermissionsForRole(ROLES.MANAGER)).toEqual({
      canCreateManagerTask: true,
      canAssignToProductManager: true,
      canCreateWorkItem: false,
      canAssignToEmployee: false,
      canViewUpcomingWorkItems: false,
      canUpdateWorkItemStatus: false,
    });

    expect(getPermissionsForRole(ROLES.PRODUCT_MANAGER)).toEqual({
      canCreateManagerTask: false,
      canAssignToProductManager: false,
      canCreateWorkItem: true,
      canAssignToEmployee: true,
      canViewUpcomingWorkItems: false,
      canUpdateWorkItemStatus: false,
    });

    expect(getPermissionsForRole(ROLES.EMPLOYEE)).toEqual({
      canCreateManagerTask: false,
      canAssignToProductManager: false,
      canCreateWorkItem: false,
      canAssignToEmployee: false,
      canViewUpcomingWorkItems: true,
      canUpdateWorkItemStatus: true,
    });
  });

  it("returns all-false permissions for an unknown role", () => {
    expect(getPermissionsForRole("guest")).toEqual({
      canCreateManagerTask: false,
      canAssignToProductManager: false,
      canCreateWorkItem: false,
      canAssignToEmployee: false,
      canViewUpcomingWorkItems: false,
      canUpdateWorkItemStatus: false,
    });
  });
});

describe("Credential and payload validation (Use Cases 1-3 error flows)", () => {
  it("validates email and password for sign-in", () => {
    expect(() =>
      validateCredentials({ email: "manager@taskflow.dev", password: "password123" })
    ).not.toThrow();
  });

  it("rejects malformed email or short password", () => {
    expect(() =>
      validateCredentials({ email: "not-an-email", password: "password123" })
    ).toThrowError(AppError);

    expect(() =>
      validateCredentials({ email: "user@taskflow.dev", password: "123" })
    ).toThrow(/at least 6 characters/i);
  });

  it("validates manager task input and rejects missing title or invalid due date", () => {
    expect(() =>
      validateManagerTaskInput({
        title: "Launch Q3 Onboarding",
        description: "Coordinate design and engineering delivery.",
        dueDate: "2026-12-30",
        assignedPmUid: "pm-1",
      })
    ).not.toThrow();

    expect(() =>
      validateManagerTaskInput({
        title: "   ",
        description: "",
        dueDate: "2026-12-30",
        assignedPmUid: "pm-1",
      })
    ).toThrow(/title is required/i);

    expect(() =>
      validateManagerTaskInput({
        title: "Valid Title",
        description: "",
        dueDate: "30-12-2026",
        assignedPmUid: "pm-1",
      })
    ).toThrow(/YYYY-MM-DD/i);
  });

  it("validates work item input and rejects invalid priority", () => {
    expect(() =>
      validateWorkItemInput({
        parentTaskId: "task-1",
        title: "Build login screen",
        notes: "Include validation states",
        priority: "high",
        dueDate: "2026-12-28",
        assignedToUid: "emp-1",
      })
    ).not.toThrow();

    expect(() =>
      validateWorkItemInput({
        parentTaskId: "task-1",
        title: "Build login screen",
        notes: "",
        priority: "urgent",
        dueDate: "2026-12-28",
        assignedToUid: "emp-1",
      })
    ).toThrow(/priority/i);
  });
});

describe("Role hierarchy authorization guards", () => {
  const manager = { uid: "mgr-1", role: ROLES.MANAGER };
  const pm1 = { uid: "pm-1", role: ROLES.PRODUCT_MANAGER };
  const pm2 = { uid: "pm-2", role: ROLES.PRODUCT_MANAGER };
  const emp1 = { uid: "emp-1", role: ROLES.EMPLOYEE };
  const emp2 = { uid: "emp-2", role: ROLES.EMPLOYEE };

  it("allows a manager to assign a task to a product manager", () => {
    expect(() => assertCanAssignManagerTask(manager, pm1)).not.toThrow();
  });

  it("blocks non-managers from creating manager tasks and blocks assigning to an employee", () => {
    expect(() => assertCanAssignManagerTask(pm1, pm2)).toThrow(/Only managers/i);
    expect(() => assertCanAssignManagerTask(manager, emp1)).toThrow(/Product Manager/i);
  });

  it("allows an assigned product manager to delegate work items to an employee", () => {
    const parentTask = { id: "task-1", assignedPmUid: "pm-1" };
    expect(() => assertCanAssignWorkItem(pm1, parentTask, emp1)).not.toThrow();
  });

  it("blocks PM from assigning under another PM's task or assigning to a non-employee", () => {
    const parentTask = { id: "task-1", assignedPmUid: "pm-1" };
    expect(() => assertCanAssignWorkItem(pm2, parentTask, emp1)).toThrow(
      /not assigned to you/i
    );
    expect(() => assertCanAssignWorkItem(pm1, parentTask, manager)).toThrow(
      /assigned to an Employee/i
    );
  });

  it("allows an assigned employee to advance status todo -> in_progress -> done", () => {
    const itemTodo = { id: "wi-1", assignedToUid: "emp-1", status: "todo" };
    const itemInProgress = { id: "wi-1", assignedToUid: "emp-1", status: "in_progress" };

    expect(() =>
      assertCanUpdateWorkItemStatus(emp1, itemTodo, "in_progress")
    ).not.toThrow();
    expect(() =>
      assertCanUpdateWorkItemStatus(emp1, itemInProgress, "done")
    ).not.toThrow();
    expect(getNextWorkItemStatus("todo")).toBe("in_progress");
    expect(getNextWorkItemStatus("in_progress")).toBe("done");
    expect(getNextWorkItemStatus("done")).toBeNull();
  });

  it("blocks updating another employee's task or making an invalid status transition", () => {
    const itemTodo = { id: "wi-1", assignedToUid: "emp-1", status: "todo" };
    const itemDone = { id: "wi-2", assignedToUid: "emp-1", status: "done" };

    expect(() =>
      assertCanUpdateWorkItemStatus(emp2, itemTodo, "in_progress")
    ).toThrow(/only update your own/i);

    expect(() =>
      assertCanUpdateWorkItemStatus(emp1, itemTodo, "done")
    ).toThrow(/Invalid status transition/i);

    expect(() =>
      assertCanUpdateWorkItemStatus(emp1, itemDone, "todo")
    ).toThrow(/Invalid status transition/i);
  });

  it("sorts upcoming work items chronologically without mutating the original list", () => {
    const original = [
      { id: "b", title: "Later task", dueDate: "2026-12-25" },
      { id: "a", title: "Earlier task", dueDate: "2026-12-19" },
      { id: "c", title: "Mid task", dueDate: "2026-12-21" },
    ];
    const sorted = sortByUpcomingDueDate(original);
    expect(sorted.map((item) => item.id)).toEqual(["a", "c", "b"]);
    expect(original.map((item) => item.id)).toEqual(["b", "a", "c"]);
  });
});
