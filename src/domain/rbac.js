export const ROLES = Object.freeze({
  MANAGER: "manager",
  PRODUCT_MANAGER: "product_manager",
  EMPLOYEE: "employee",
});

export const VALID_ROLES = Object.freeze([
  ROLES.MANAGER,
  ROLES.PRODUCT_MANAGER,
  ROLES.EMPLOYEE,
]);

export const PRIORITIES = Object.freeze(["low", "medium", "high"]);

export const WORK_ITEM_STATUSES = Object.freeze([
  "todo",
  "in_progress",
  "done",
]);

const ROLE_LABELS = Object.freeze({
  [ROLES.MANAGER]: "Manager",
  [ROLES.PRODUCT_MANAGER]: "Product Manager",
  [ROLES.EMPLOYEE]: "Employee",
});

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const DUE_DATE_REGEX = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export class AppError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "AppError";
    this.code = code;
  }
}

export function isValidRole(role) {
  return typeof role === "string" && VALID_ROLES.includes(role);
}

export function getRoleLabel(role) {
  return ROLE_LABELS[role] ?? "Unknown";
}

export function getPermissionsForRole(role) {
  switch (role) {
    case ROLES.MANAGER:
      return {
        canCreateManagerTask: true,
        canAssignToProductManager: true,
        canCreateWorkItem: false,
        canAssignToEmployee: false,
        canViewUpcomingWorkItems: false,
        canUpdateWorkItemStatus: false,
      };
    case ROLES.PRODUCT_MANAGER:
      return {
        canCreateManagerTask: false,
        canAssignToProductManager: false,
        canCreateWorkItem: true,
        canAssignToEmployee: true,
        canViewUpcomingWorkItems: false,
        canUpdateWorkItemStatus: false,
      };
    case ROLES.EMPLOYEE:
      return {
        canCreateManagerTask: false,
        canAssignToProductManager: false,
        canCreateWorkItem: false,
        canAssignToEmployee: false,
        canViewUpcomingWorkItems: true,
        canUpdateWorkItemStatus: true,
      };
    default:
      return {
        canCreateManagerTask: false,
        canAssignToProductManager: false,
        canCreateWorkItem: false,
        canAssignToEmployee: false,
        canViewUpcomingWorkItems: false,
        canUpdateWorkItemStatus: false,
      };
  }
}

export function validateCredentials({ email, password }) {
  const normalizedEmail = typeof email === "string" ? email.trim() : "";
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw new AppError("VALIDATION_ERROR", "Please enter a valid email address.");
  }
  if (typeof password !== "string" || password.length < 6) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Password must be at least 6 characters long."
    );
  }
}

function validateDueDate(dueDate) {
  if (typeof dueDate !== "string" || !DUE_DATE_REGEX.test(dueDate)) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Due date must follow the YYYY-MM-DD format."
    );
  }
}

export function validateManagerTaskInput({
  title,
  description = "",
  dueDate,
  assignedPmUid,
}) {
  const trimmedTitle = typeof title === "string" ? title.trim() : "";
  if (!trimmedTitle) {
    throw new AppError("VALIDATION_ERROR", "Task title is required.");
  }
  if (trimmedTitle.length > 200) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Task title must be 200 characters or fewer."
    );
  }
  if (typeof description !== "string" || description.length > 2000) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Task description must be 2000 characters or fewer."
    );
  }
  validateDueDate(dueDate);
  if (typeof assignedPmUid !== "string" || !assignedPmUid.trim()) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Please select a Product Manager to assign this task."
    );
  }
}

export function validateWorkItemInput({
  parentTaskId,
  title,
  notes = "",
  priority,
  dueDate,
  assignedToUid,
}) {
  if (typeof parentTaskId !== "string" || !parentTaskId.trim()) {
    throw new AppError("VALIDATION_ERROR", "A parent manager task is required.");
  }
  const trimmedTitle = typeof title === "string" ? title.trim() : "";
  if (!trimmedTitle) {
    throw new AppError("VALIDATION_ERROR", "Work item title is required.");
  }
  if (trimmedTitle.length > 200) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Work item title must be 200 characters or fewer."
    );
  }
  if (typeof notes !== "string" || notes.length > 2000) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Work item notes must be 2000 characters or fewer."
    );
  }
  if (!PRIORITIES.includes(priority)) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Priority must be one of: low, medium, or high."
    );
  }
  validateDueDate(dueDate);
  if (typeof assignedToUid !== "string" || !assignedToUid.trim()) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Please select an Employee to assign this work item."
    );
  }
}

export function validateSplitWorkItemInput({
  parentTaskId,
  title,
  notes = "",
  priority,
  dueDate,
  assignedToUids,
}) {
  const uniqueUids = Array.isArray(assignedToUids)
    ? [...new Set(assignedToUids.filter((u) => typeof u === "string" && u.trim()))]
    : [];
  if (uniqueUids.length === 0) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Please select at least one Employee to assign this work item."
    );
  }
  validateWorkItemInput({
    parentTaskId,
    title,
    notes,
    priority,
    dueDate,
    assignedToUid: uniqueUids[0],
  });
  return uniqueUids;
}

export function assertCanAssignManagerTask(actor, targetUser) {
  if (!actor || actor.role !== ROLES.MANAGER) {
    throw new AppError(
      "FORBIDDEN_ROLE",
      "Only managers can create and assign strategic tasks."
    );
  }
  if (!targetUser || targetUser.role !== ROLES.PRODUCT_MANAGER) {
    throw new AppError(
      "INVALID_ASSIGNEE_ROLE",
      "Manager tasks can only be assigned to a Product Manager."
    );
  }
}

export function assertCanAssignWorkItem(actor, parentTask, targetUser) {
  if (!actor || actor.role !== ROLES.PRODUCT_MANAGER) {
    throw new AppError(
      "FORBIDDEN_ROLE",
      "Only Product Managers can delegate work items to employees."
    );
  }
  if (!parentTask) {
    throw new AppError("NOT_FOUND", "The selected parent task does not exist.");
  }
  if (parentTask.assignedPmUid !== actor.uid) {
    throw new AppError(
      "NOT_PARENT_TASK_OWNER",
      "You cannot delegate work under a manager task that is not assigned to you."
    );
  }
  if (!targetUser || targetUser.role !== ROLES.EMPLOYEE) {
    throw new AppError(
      "INVALID_ASSIGNEE_ROLE",
      "Work items can only be assigned to an Employee."
    );
  }
}

export function getNextWorkItemStatus(currentStatus) {
  if (currentStatus === "todo") return "in_progress";
  if (currentStatus === "in_progress") return "done";
  return null;
}

export function assertCanUpdateWorkItemStatus(actor, workItem, nextStatus) {
  if (!actor || actor.role !== ROLES.EMPLOYEE) {
    throw new AppError(
      "FORBIDDEN_ROLE",
      "Only employees can update work item execution status."
    );
  }
  if (!workItem) {
    throw new AppError("NOT_FOUND", "Work item not found.");
  }
  if (workItem.assignedToUid !== actor.uid) {
    throw new AppError(
      "FORBIDDEN_RESOURCE",
      "You can only update your own assigned work items."
    );
  }
  const expectedNext = getNextWorkItemStatus(workItem.status);
  if (!expectedNext || nextStatus !== expectedNext) {
    throw new AppError(
      "INVALID_STATUS_TRANSITION",
      `Invalid status transition from "${workItem.status}" to "${nextStatus}".`
    );
  }
}

export function sortByUpcomingDueDate(items) {
  return [...items].sort((a, b) => {
    const dateCompare = String(a.dueDate).localeCompare(String(b.dueDate));
    if (dateCompare !== 0) return dateCompare;
    return String(a.title).localeCompare(String(b.title));
  });
}
