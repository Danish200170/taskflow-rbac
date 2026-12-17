import React, { useState, useEffect } from "react";
import { ROLES } from "../domain/rbac.js";

export default function ProductManagerDashboard({
  user,
  users,
  managerTasks,
  workItems,
  taskService,
  onRefresh,
}) {
  const employees = users.filter((u) => u.role === ROLES.EMPLOYEE);
  const userMap = Object.fromEntries(users.map((u) => [u.uid, u]));
  const taskMap = Object.fromEntries(managerTasks.map((t) => [t.id, t]));

  const [parentTaskId, setParentTaskId] = useState("");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [priority, setPriority] = useState("medium");
  const [dueDate, setDueDate] = useState("2026-12-25");
  const [assignedToUid, setAssignedToUid] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!parentTaskId && managerTasks.length > 0) {
      setParentTaskId(managerTasks[0].id);
    }
  }, [parentTaskId, managerTasks]);

  useEffect(() => {
    if (!assignedToUid && employees.length > 0) {
      setAssignedToUid(employees[0].uid);
    }
  }, [assignedToUid, employees]);

  async function handleAssignWorkItem(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      await taskService.createWorkItem(user, {
        parentTaskId,
        title,
        notes,
        priority,
        dueDate,
        assignedToUid,
      });
      setTitle("");
      setNotes("");
      setSuccess("Work item delegated to Employee.");
      await onRefresh();
    } catch (err) {
      setError(err.message || "Could not delegate work item.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <div className="section-header">
        <div>
          <h1>Product Manager Workspace</h1>
          <p className="section-subtitle">
            Review manager initiatives assigned to you and delegate actionable tasks to Employees.
          </p>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <h2 style={{ marginTop: 0, fontSize: "1.1rem" }}>
            Delegate Work Item to Employee
          </h2>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}
          {success && (
            <div className="alert alert-success" role="status">
              {success}
            </div>
          )}

          <form className="form-stack" onSubmit={handleAssignWorkItem} noValidate>
            <div className="field">
              <label htmlFor="pm-parent-task">Manager Task</label>
              <select
                id="pm-parent-task"
                value={parentTaskId}
                onChange={(e) => setParentTaskId(e.target.value)}
              >
                {managerTasks.length === 0 ? (
                  <option value="">No manager tasks assigned yet</option>
                ) : (
                  managerTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} (Due {t.dueDate})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="field">
              <label htmlFor="pm-item-title">Work Item Title</label>
              <input
                id="pm-item-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Build CSV export endpoint"
              />
            </div>

            <div className="field">
              <label htmlFor="pm-item-notes">Notes</label>
              <textarea
                id="pm-item-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Implementation details or acceptance notes..."
              />
            </div>

            <div className="field">
              <label htmlFor="pm-item-priority">Priority</label>
              <select
                id="pm-item-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="pm-item-due">Due Date</label>
              <input
                id="pm-item-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="pm-item-employee">Assign Employee</label>
              <select
                id="pm-item-employee"
                value={assignedToUid}
                onChange={(e) => setAssignedToUid(e.target.value)}
              >
                {employees.length === 0 ? (
                  <option value="">No Employees registered</option>
                ) : (
                  employees.map((emp) => (
                    <option key={emp.uid} value={emp.uid}>
                      {emp.name} ({emp.email})
                    </option>
                  ))
                )}
              </select>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? "Assigning..." : "Assign to Employee"}
            </button>
          </form>
        </div>

        <div className="form-stack" style={{ gap: "1.5rem" }}>
          <div>
            <h2 style={{ marginTop: 0, fontSize: "1.1rem" }}>
              Tasks Assigned by Manager ({managerTasks.length})
            </h2>
            {managerTasks.length === 0 ? (
              <div className="empty-state">
                No initiatives assigned to you by a Manager yet.
              </div>
            ) : (
              <div className="task-list">
                {managerTasks.map((task) => (
                  <article key={task.id} className="task-card">
                    <div className="task-card-header">
                      <h3>{task.title}</h3>
                      <span className={`badge badge-${task.status}`}>
                        {task.status.replace("_", " ")}
                      </span>
                    </div>
                    {task.description && (
                      <p style={{ margin: 0, color: "#334155", fontSize: "0.9rem" }}>
                        {task.description}
                      </p>
                    )}
                    <div className="task-meta">
                      <span>Due: {task.dueDate}</span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 style={{ marginTop: 0, fontSize: "1.1rem" }}>
              Delegated Employee Work Items ({workItems.length})
            </h2>
            {workItems.length === 0 ? (
              <div className="empty-state">
                No employee work items delegated yet.
              </div>
            ) : (
              <div className="task-list">
                {workItems.map((item) => {
                  const emp = userMap[item.assignedToUid];
                  const parent = taskMap[item.parentTaskId];
                  return (
                    <article key={item.id} className="task-card">
                      <div className="task-card-header">
                        <h3>{item.title}</h3>
                        <div style={{ display: "flex", gap: "0.4rem" }}>
                          <span className={`badge badge-${item.priority}`}>
                            {item.priority}
                          </span>
                          <span className={`badge badge-${item.status}`}>
                            {item.status.replace("_", " ")}
                          </span>
                        </div>
                      </div>
                      <div className="task-meta">
                        <span>Employee: {emp ? emp.name : item.assignedToUid}</span>
                        <span>Due: {item.dueDate}</span>
                        {parent && <span>Initiative: {parent.title}</span>}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
