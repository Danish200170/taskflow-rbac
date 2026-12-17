import React, { useState, useEffect } from "react";
import { ROLES } from "../domain/rbac.js";
import Modal from "./Modal.jsx";
import { CalendarIcon, EyeIcon, PlusIcon, SearchIcon } from "./Icons.jsx";

export default function ManagerDashboard({
  user,
  users,
  managerTasks,
  workItems,
  taskService,
  onRefresh,
  onNotify,
}) {
  const productManagers = users.filter((u) => u.role === ROLES.PRODUCT_MANAGER);
  const userMap = Object.fromEntries(users.map((u) => [u.uid, u]));

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("2026-12-28");
  const [assignedPmUid, setAssignedPmUid] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTask, setSelectedTask] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!assignedPmUid && productManagers.length > 0) {
      setAssignedPmUid(productManagers[0].uid);
    }
  }, [assignedPmUid, productManagers]);

  const completedWorkItems = workItems.filter((w) => w.status === "done").length;
  const completionPct =
    workItems.length > 0
      ? Math.round((completedWorkItems / workItems.length) * 100)
      : 0;

  const filteredTasks = managerTasks.filter((task) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      task.title.toLowerCase().includes(q) ||
      (task.description || "").toLowerCase().includes(q)
    );
  });

  async function handleCreateTask(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await taskService.createManagerTask(user, {
        title,
        description,
        dueDate,
        assignedPmUid,
      });
      setTitle("");
      setDescription("");
      onNotify?.("Initiative assigned to Product Manager.");
      await onRefresh();
    } catch (err) {
      setError(err.message || "Could not create manager task.");
    } finally {
      setSubmitting(false);
    }
  }

  const selectedTaskItems = selectedTask
    ? workItems.filter((w) => w.parentTaskId === selectedTask.id)
    : [];

  return (
    <section>
      <div className="section-header">
        <div>
          <h1>Manager Dashboard</h1>
          <p className="section-subtitle">
            Define strategic initiatives, assign them to Product Managers, and monitor live delivery progress.
          </p>
        </div>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <span className="stat-label">Initiatives</span>
          <span className="stat-value">{managerTasks.length}</span>
          <span className="stat-hint">Assigned to Product Managers</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Delegated Work Items</span>
          <span className="stat-value">{workItems.length}</span>
          <span className="stat-hint">Active across engineering</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Delivery Rate</span>
          <span className="stat-value">{completionPct}%</span>
          <span className="stat-hint">
            {completedWorkItems} of {workItems.length} completed
          </span>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <h2 style={{ marginTop: 0, marginBottom: "1rem", fontSize: "1.08rem" }}>
            New Strategic Initiative
          </h2>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <form className="form-stack" onSubmit={handleCreateTask} noValidate>
            <div className="field">
              <label htmlFor="mgr-task-title">Task Title</label>
              <input
                id="mgr-task-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Launch Billing Analytics"
              />
            </div>

            <div className="field">
              <label htmlFor="mgr-task-desc">Description</label>
              <textarea
                id="mgr-task-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Strategic goals, milestones, and acceptance criteria..."
              />
            </div>

            <div className="field">
              <label htmlFor="mgr-task-due">Due Date</label>
              <input
                id="mgr-task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="mgr-task-pm">Product Manager</label>
              <select
                id="mgr-task-pm"
                value={assignedPmUid}
                onChange={(e) => setAssignedPmUid(e.target.value)}
              >
                {productManagers.length === 0 ? (
                  <option value="">No Product Managers registered</option>
                ) : (
                  productManagers.map((pm) => (
                    <option key={pm.uid} value={pm.uid}>
                      {pm.name} ({pm.email})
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
              <span>
                {submitting ? "Assigning..." : "Assign to Product Manager"}
              </span>
            </button>
          </form>
        </div>

        <div>
          <div className="toolbar">
            <h2 style={{ margin: 0, fontSize: "1.08rem" }}>
              Assigned Initiatives ({filteredTasks.length})
            </h2>
            <div className="search-box" style={{ maxWidth: 260 }}>
              <SearchIcon size={15} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search initiatives..."
                aria-label="Search initiatives"
              />
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="empty-state">
              No manager tasks match your view. Assign an initiative to a Product Manager to begin.
            </div>
          ) : (
            <div className="task-list">
              {filteredTasks.map((task) => {
                const pm = userMap[task.assignedPmUid];
                const childItems = workItems.filter(
                  (w) => w.parentTaskId === task.id
                );
                const doneCount = childItems.filter(
                  (w) => w.status === "done"
                ).length;
                const taskPct =
                  childItems.length > 0
                    ? Math.round((doneCount / childItems.length) * 100)
                    : 0;

                return (
                  <article key={task.id} className="task-card">
                    <div className="task-card-header">
                      <h3>{task.title}</h3>
                      <span className={`badge badge-${task.status}`}>
                        {task.status.replace("_", " ")}
                      </span>
                    </div>

                    {task.description && (
                      <p className="task-desc">{task.description}</p>
                    )}

                    <div className="progress-track" aria-label={`Progress ${taskPct}%`}>
                      <div
                        className="progress-fill"
                        style={{ width: `${taskPct}%` }}
                      />
                    </div>

                    <div className="task-meta">
                      <span className="meta-item">
                        PM: <strong>{pm ? pm.name : task.assignedPmUid}</strong>
                      </span>
                      <span className="meta-item badge-mono">
                        <CalendarIcon size={13} /> {task.dueDate}
                      </span>
                      <span className="meta-item">
                        {doneCount}/{childItems.length} work items done ({taskPct}%)
                      </span>
                    </div>

                    <div className="task-actions">
                      <span className="badge badge-mode badge-mono">
                        {task.id}
                      </span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setSelectedTask(task)}
                      >
                        <EyeIcon size={14} />
                        <span>View Breakdown</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={Boolean(selectedTask)}
        title={selectedTask?.title || ""}
        subtitle={
          selectedTask
            ? `Due ${selectedTask.dueDate} · ${selectedTaskItems.length} delegated work item(s)`
            : ""
        }
        onClose={() => setSelectedTask(null)}
      >
        {selectedTask?.description && (
          <p className="task-desc">{selectedTask.description}</p>
        )}
        {selectedTaskItems.length === 0 ? (
          <div className="empty-state">
            The Product Manager has not broken this initiative into employee work items yet.
          </div>
        ) : (
          <div className="task-list">
            {selectedTaskItems.map((item) => {
              const emp = userMap[item.assignedToUid];
              return (
                <div key={item.id} className="task-card">
                  <div className="task-card-header">
                    <h3>{item.title}</h3>
                    <div style={{ display: "flex", gap: "0.35rem" }}>
                      <span className={`badge badge-${item.priority}`}>
                        {item.priority}
                      </span>
                      <span className={`badge badge-${item.status}`}>
                        {item.status.replace("_", " ")}
                      </span>
                    </div>
                  </div>
                  <div className="task-meta">
                    <span>Assignee: {emp ? emp.name : item.assignedToUid}</span>
                    <span className="badge-mono">Due {item.dueDate}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Modal>
    </section>
  );
}
