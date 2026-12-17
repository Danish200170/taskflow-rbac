import React, { useState, useEffect } from "react";
import { ROLES } from "../domain/rbac.js";

export default function ManagerDashboard({
  user,
  users,
  managerTasks,
  workItems,
  taskService,
  onRefresh,
}) {
  const productManagers = users.filter((u) => u.role === ROLES.PRODUCT_MANAGER);
  const userMap = Object.fromEntries(users.map((u) => [u.uid, u]));

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("2026-12-28");
  const [assignedPmUid, setAssignedPmUid] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!assignedPmUid && productManagers.length > 0) {
      setAssignedPmUid(productManagers[0].uid);
    }
  }, [assignedPmUid, productManagers]);

  async function handleCreateTask(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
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
      setSuccess("Task assigned to Product Manager.");
      await onRefresh();
    } catch (err) {
      setError(err.message || "Could not create manager task.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <div className="section-header">
        <div>
          <h1>Manager Dashboard</h1>
          <p className="section-subtitle">
            Assign strategic tasks to Product Managers and track downstream delivery.
          </p>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <h2 style={{ marginTop: 0, fontSize: "1.1rem" }}>
            Assign Task to Product Manager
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
                placeholder="Goals, constraints, and acceptance criteria..."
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
              {submitting ? "Assigning..." : "Assign to Product Manager"}
            </button>
          </form>
        </div>

        <div>
          <h2 style={{ marginTop: 0, fontSize: "1.1rem" }}>
            Assigned Initiatives ({managerTasks.length})
          </h2>

          {managerTasks.length === 0 ? (
            <div className="empty-state">
              No manager tasks yet. Assign your first initiative to a Product Manager.
            </div>
          ) : (
            <div className="task-list">
              {managerTasks.map((task) => {
                const pm = userMap[task.assignedPmUid];
                const childItems = workItems.filter(
                  (w) => w.parentTaskId === task.id
                );
                const doneCount = childItems.filter(
                  (w) => w.status === "done"
                ).length;

                return (
                  <article key={task.id} className="task-card">
                    <div className="task-card-header">
                      <h3>{task.title}</h3>
                      <span className={`badge badge-${task.status}`}>
                        {task.status.replace("_", " ")}
                      </span>
                    </div>
                    {task.description && (
                      <p style={{ margin: 0, color: "#334155", fontSize: "0.92rem" }}>
                        {task.description}
                      </p>
                    )}
                    <div className="task-meta">
                      <span>PM: {pm ? pm.name : task.assignedPmUid}</span>
                      <span>Due: {task.dueDate}</span>
                      <span>
                        Work Items: {doneCount}/{childItems.length} completed
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
