import React, { useState } from "react";
import { getNextWorkItemStatus } from "../domain/rbac.js";

const STATUS_LABELS = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

const ACTION_LABELS = {
  in_progress: "Start Task",
  done: "Mark Done",
};

export default function EmployeePortal({
  user,
  workItems,
  taskService,
  onRefresh,
}) {
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const visibleItems =
    filter === "all"
      ? workItems
      : workItems.filter((item) => item.status === filter);

  const todoCount = workItems.filter((i) => i.status === "todo").length;
  const inProgressCount = workItems.filter(
    (i) => i.status === "in_progress"
  ).length;
  const doneCount = workItems.filter((i) => i.status === "done").length;

  async function handleAdvance(item) {
    const nextStatus = getNextWorkItemStatus(item.status);
    if (!nextStatus) return;
    setError("");
    setUpdatingId(item.id);
    try {
      await taskService.updateWorkItemStatus(user, item.id, nextStatus);
      await onRefresh();
    } catch (err) {
      setError(err.message || "Could not update task status.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <section>
      <div className="section-header">
        <div>
          <h1>Employee Task Portal</h1>
          <p className="section-subtitle">
            Your upcoming assigned tasks, ordered by due date.
          </p>
        </div>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-label">Upcoming (To Do)</div>
          <div className="stat-value">{todoCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{inProgressCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed</div>
          <div className="stat-value">{doneCount}</div>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="filter-bar" role="group" aria-label="Filter tasks by status">
        {[
          { key: "all", label: "All" },
          { key: "todo", label: "To Do" },
          { key: "in_progress", label: "In Progress" },
          { key: "done", label: "Done" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`btn btn-sm ${
              filter === tab.key ? "btn-primary" : "btn-secondary"
            }`}
            onClick={() => setFilter(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {visibleItems.length === 0 ? (
        <div className="empty-state">
          No upcoming tasks match this view. Check back when your Product Manager assigns new work.
        </div>
      ) : (
        <div className="task-list">
          {visibleItems.map((item) => {
            const nextStatus = getNextWorkItemStatus(item.status);
            return (
              <article key={item.id} className="task-card">
                <div className="task-card-header">
                  <h3>{item.title}</h3>
                  <div style={{ display: "flex", gap: "0.4rem" }}>
                    <span className={`badge badge-${item.priority}`}>
                      {item.priority}
                    </span>
                    <span className={`badge badge-${item.status}`}>
                      {STATUS_LABELS[item.status] || item.status}
                    </span>
                  </div>
                </div>

                {item.notes && (
                  <p style={{ margin: 0, color: "#334155", fontSize: "0.92rem" }}>
                    {item.notes}
                  </p>
                )}

                <div className="task-meta">
                  <span>Due: {item.dueDate}</span>
                </div>

                {nextStatus && (
                  <div className="task-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={updatingId === item.id}
                      onClick={() => handleAdvance(item)}
                    >
                      {updatingId === item.id
                        ? "Updating..."
                        : ACTION_LABELS[nextStatus]}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
