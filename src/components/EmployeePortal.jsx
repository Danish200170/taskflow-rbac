import React, { useState } from "react";
import { getNextWorkItemStatus } from "../domain/rbac.js";
import Modal from "./Modal.jsx";
import {
  ArrowRightIcon,
  CalendarIcon,
  CheckCircleIcon,
  EyeIcon,
  SearchIcon,
} from "./Icons.jsx";

const STATUS_LABELS = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

const ACTION_LABELS = {
  in_progress: "Start Task",
  done: "Mark Done",
};

const STEP_LABELS = {
  todo: "1. Queued",
  in_progress: "2. Active",
  done: "3. Shipped",
};

const STEP_ORDER = ["todo", "in_progress", "done"];

export default function EmployeePortal({
  user,
  workItems,
  taskService,
  onRefresh,
  onNotify,
}) {
  const [filter, setFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItem, setSelectedItem] = useState(null);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const todoCount = workItems.filter((i) => i.status === "todo").length;
  const inProgressCount = workItems.filter(
    (i) => i.status === "in_progress"
  ).length;
  const doneCount = workItems.filter((i) => i.status === "done").length;
  const completionPct =
    workItems.length > 0 ? Math.round((doneCount / workItems.length) * 100) : 0;

  const visibleItems = workItems.filter((item) => {
    if (filter !== "all" && item.status !== filter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      (item.notes || "").toLowerCase().includes(q)
    );
  });

  async function handleAdvance(item) {
    const nextStatus = getNextWorkItemStatus(item.status);
    if (!nextStatus) return;
    setError("");
    setUpdatingId(item.id);
    try {
      await taskService.updateWorkItemStatus(user, item.id, nextStatus);
      onNotify?.(
        nextStatus === "done"
          ? `Completed "${item.title}".`
          : `Started "${item.title}".`
      );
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
            Your upcoming assigned tasks, ordered chronologically by due date.
          </p>
        </div>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-label">Upcoming (To Do)</div>
          <div className="stat-value">{todoCount}</div>
          <div className="stat-hint">Ready to start</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{inProgressCount}</div>
          <div className="stat-hint">Currently active</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed</div>
          <div className="stat-value">{doneCount}</div>
          <div className="stat-hint">{completionPct}% completion rate</div>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="panel-section">
        <div className="toolbar">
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

          <div className="search-box" style={{ maxWidth: 280 }}>
            <SearchIcon size={15} />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search upcoming tasks..."
              aria-label="Search upcoming tasks"
            />
          </div>
        </div>

        {visibleItems.length === 0 ? (
          <div className="empty-state">
            No upcoming tasks match this view. Check back when your Product Manager assigns new work.
          </div>
        ) : (
          <div className="task-list">
            {visibleItems.map((item) => {
              const nextStatus = getNextWorkItemStatus(item.status);
              const currentIdx = STEP_ORDER.indexOf(item.status);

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

                  {item.notes && <p className="task-desc">{item.notes}</p>}

                  <div className="status-stepper" aria-label="Task progress stages">
                    {STEP_ORDER.map((step, idx) => {
                      const cls =
                        item.status === "done"
                          ? "step-pill completed"
                          : idx <= currentIdx
                          ? "step-pill reached"
                          : "step-pill";
                      return (
                        <span key={step} className={cls}>
                          {STEP_LABELS[step]}
                        </span>
                      );
                    })}
                  </div>

                  <div className="task-meta">
                    <span className="meta-item badge-mono">
                      <CalendarIcon size={13} /> Due {item.dueDate}
                    </span>
                  </div>

                  <div className="task-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSelectedItem(item)}
                    >
                      <EyeIcon size={14} />
                      <span>Details</span>
                    </button>

                    {nextStatus ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={updatingId === item.id}
                        onClick={() => handleAdvance(item)}
                      >
                        <span>
                          {updatingId === item.id
                            ? "Updating..."
                            : ACTION_LABELS[nextStatus]}
                        </span>
                        {nextStatus === "done" ? (
                          <CheckCircleIcon size={14} />
                        ) : (
                          <ArrowRightIcon size={14} />
                        )}
                      </button>
                    ) : (
                      <span className="badge badge-done">
                        <CheckCircleIcon size={13} /> Completed
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(selectedItem)}
        title={selectedItem?.title || ""}
        subtitle={
          selectedItem
            ? `Due ${selectedItem.dueDate} · Priority: ${selectedItem.priority}`
            : ""
        }
        onClose={() => setSelectedItem(null)}
      >
        {selectedItem && (
          <>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <span className={`badge badge-${selectedItem.priority}`}>
                Priority: {selectedItem.priority}
              </span>
              <span className={`badge badge-${selectedItem.status}`}>
                Status: {STATUS_LABELS[selectedItem.status] || selectedItem.status}
              </span>
            </div>
            <div>
              <h3 style={{ margin: "0 0 0.35rem", fontSize: "0.9rem" }}>
                Implementation Notes
              </h3>
              <p className="task-desc">
                {selectedItem.notes || "No additional notes provided."}
              </p>
            </div>
            <div className="task-meta">
              <span className="badge-mono">ID: {selectedItem.id}</span>
              <span className="badge-mono">Due: {selectedItem.dueDate}</span>
            </div>
          </>
        )}
      </Modal>
    </section>
  );
}
