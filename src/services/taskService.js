import {
  ROLES,
  validateManagerTaskInput,
  validateWorkItemInput,
  validateSplitWorkItemInput,
  assertCanAssignManagerTask,
  assertCanAssignWorkItem,
  assertCanUpdateWorkItemStatus,
  sortByUpcomingDueDate,
} from "../domain/rbac.js";

export function createTaskService(taskRepo) {
  return {
    async listUsers() {
      return taskRepo.listUsers();
    },

    async listManagerTasks(actor) {
      if (!actor) return [];
      if (actor.role === ROLES.MANAGER) {
        const tasks = await taskRepo.listManagerTasksByCreator(actor.uid);
        return sortByUpcomingDueDate(tasks);
      }
      if (actor.role === ROLES.PRODUCT_MANAGER) {
        const tasks = await taskRepo.listManagerTasksByPm(actor.uid);
        return sortByUpcomingDueDate(tasks);
      }
      return [];
    },

    async createManagerTask(actor, input) {
      validateManagerTaskInput(input);
      const targetUser = await taskRepo.getUserById(input.assignedPmUid);
      assertCanAssignManagerTask(actor, targetUser);

      const record = {
        title: input.title.trim(),
        description: (input.description || "").trim(),
        dueDate: input.dueDate,
        createdByUid: actor.uid,
        assignedPmUid: targetUser.uid,
        status: "assigned",
        createdAt: new Date().toISOString(),
      };
      return taskRepo.createManagerTask(record);
    },

    async listWorkItems(actor) {
      if (!actor) return [];
      if (actor.role === ROLES.EMPLOYEE) {
        const items = await taskRepo.listWorkItemsByEmployee(actor.uid);
        return sortByUpcomingDueDate(items);
      }
      if (actor.role === ROLES.PRODUCT_MANAGER) {
        const items = await taskRepo.listWorkItemsByPm(actor.uid);
        return sortByUpcomingDueDate(items);
      }
      if (actor.role === ROLES.MANAGER) {
        const myTasks = await taskRepo.listManagerTasksByCreator(actor.uid);
        const ids = myTasks.map((t) => t.id);
        const items = await taskRepo.listWorkItemsByParentIds(ids);
        return sortByUpcomingDueDate(items);
      }
      return [];
    },

    async createWorkItem(actor, input) {
      validateWorkItemInput(input);
      const parentTask = await taskRepo.getManagerTaskById(input.parentTaskId);
      const targetUser = await taskRepo.getUserById(input.assignedToUid);
      assertCanAssignWorkItem(actor, parentTask, targetUser);

      const now = new Date().toISOString();
      const record = {
        parentTaskId: parentTask.id,
        title: input.title.trim(),
        notes: (input.notes || "").trim(),
        priority: input.priority,
        dueDate: input.dueDate,
        assignedByPmUid: actor.uid,
        assignedToUid: targetUser.uid,
        status: "todo",
        createdAt: now,
        updatedAt: now,
      };
      return taskRepo.createWorkItem(record);
    },

    async createWorkItemsForEmployees(actor, input) {
      const uniqueUids = validateSplitWorkItemInput(input);
      const parentTask = await taskRepo.getManagerTaskById(input.parentTaskId);
      const targets = await Promise.all(
        uniqueUids.map((uid) => taskRepo.getUserById(uid))
      );

      // Validate all assignees before persisting any document (all-or-nothing guard).
      targets.forEach((targetUser) => {
        assertCanAssignWorkItem(actor, parentTask, targetUser);
      });

      const created = [];
      for (const targetUser of targets) {
        const now = new Date().toISOString();
        const record = {
          parentTaskId: parentTask.id,
          title: input.title.trim(),
          notes: (input.notes || "").trim(),
          priority: input.priority,
          dueDate: input.dueDate,
          assignedByPmUid: actor.uid,
          assignedToUid: targetUser.uid,
          status: "todo",
          createdAt: now,
          updatedAt: now,
        };
        created.push(await taskRepo.createWorkItem(record));
      }
      return created;
    },

    async updateWorkItemStatus(actor, itemId, nextStatus) {
      const workItem = await taskRepo.getWorkItemById(itemId);
      assertCanUpdateWorkItemStatus(actor, workItem, nextStatus);
      return taskRepo.updateWorkItemStatus(
        itemId,
        nextStatus,
        new Date().toISOString()
      );
    },
  };
}
