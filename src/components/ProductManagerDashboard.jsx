import React, { useState, useEffect } from "react";
import { ROLES } from "../domain/rbac.js";
import { CalendarIcon, PlusIcon, SearchIcon } from "./Icons.jsx";

export default function ProductManagerDashboard({
  user,
  users,
  managerTasks,
  workItems,
  taskService,
  onRefresh,
  onNotify,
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
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [error, setError] = useState("");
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

  const highPriorityCount = workItems.filter((w) => w.priority === "high").length;
  const doneCount = workItems.filter((w) => w.status === "done").length;

  const filteredWorkItems = workItems.filter((item) => {
    if (priorityFilter !== "all" && item.priority !== priorityFilter) {
      return false;
    }
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      (item.notes || "").toLowerCase().includes(q)
    );
  });

  async function handleAssignWorkItem(event) {
    event.preventDefault();
    setError("");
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
      onNotify?.("Work item delegated to Employee.");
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
            Translate assigned manager initiatives into actionable, prioritized employee work items.
          </p>
        </div>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <span className="stat-label">Assigned Initiatives</span>
          <span className="stat-value">{managerTasks.length}</span>
          <span className="stat-hint">From Managers</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Delegated Items</span>
          <span className="stat-value">{workItems.length}</span>
          <span className="stat-hint">{doneCount} completed</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">High Priority</span>
          <span className="stat-value">{highPriorityCount}</span>
          <span className="stat-hint">Needs close tracking</span>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <h2 style={{ marginTop: 0, marginBottom: "1rem", fontSize: "1.08rem" }}>
            Delegate Work Item
          </h2>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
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
                placeholder="Technical scope, edge cases, or links..."
              />
            </div>

            <div className="field-row">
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
              <PlusIcon size={15} />
              <span>{submitting ? "Assigning..." : "Assign to Employee"}</span>
            </button>
          </form>
        </div>

        <div className="form-stack" style={{ gap: "1.6rem" }}>
          <div>
            <h2 style={{ marginTop: 0, marginBottom: "0.75rem", fontSize: "1.08rem" }}>
              Tasks Assigned by Manager ({managerTasks.length})
            </h2>
            {managerTasks.length === 0 ? (
              <div className="empty-state">
                No initiatives assigned to you by a Manager yet.
              </div>
            ) : (
              <div className="task-list">
                {managerTasks.map((task) => {
                  const isSelected = task.id === parentTaskId;
                  return (
                    <article
                      key={task.id}
                      className={`task-card ${isSelected ? "selected" : ""}`}
                      onClick={() => setParentTaskId(task.id)}
                      style={{ cursor: "pointer" }}
                    >
                      <div className="task-card-header">
                        <h3>{task.title}</h3>
                        <span className={`badge badge-${task.status}`}>
                          {task.status.replace("_", " ")}
                        </span>
                      </div>
                      {task.description && (
                        <p className="task-desc">{task.description}</p>
                      )}
                      <div className="task-meta">
                        <span className="meta-item badge-mono">
                          <CalendarIcon size={13} /> Due {task.dueDate}
                        </span>
                        {isSelected && (
                          <span className="badge badge-role">
                            Selected for delegation
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <div className="toolbar">
              <h2 style={{ margin: 0, fontSize: "1.08rem" }}>
                Delegated Employee Work Items ({filteredWorkItems.length})
              </h2>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <div className="search-box" style={{ minWidth: 190 }}>
                  <SearchIcon size={15} />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search work items..."
                    aria-label="Search work items"
                  />
                </div>
                <select
                  aria-label="Filter items by urgency"
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  style={{
                    padding: "0.5rem 0.7rem",
                    borderRadius: 10,
                    border: "1px solid var(--border-strong)",
                    background: "var(--input-bg)",
                    color: "var(--text)",
                    font: "inherit",
                    fontSize: "0.85rem",
                  }}
                >
                  <option value="all">All Priorities</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>

            {filteredWorkItems.length === 0 ? (
              <div className="empty-state">
                No delegated work items match this filter.
              </div>
            ) : (
              <div className="task-list">
                {filteredWorkItems.map((item) => {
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
                      {item.notes && <p className="task-desc">{item.notes}</p>}
                      <div className="task-meta">
                        <span>
                          Employee: <strong>{emp ? emp.name : item.assignedToUid}</strong>
                        </span>
                        <span className="meta-item badge-mono">
                          <CalendarIcon size={13} /> {item.dueDate}
                        </span>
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
