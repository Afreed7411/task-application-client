import { useCallback, useEffect, useState } from "react";
import { API_BASE_URL, api } from "./api.js";

const INITIAL_FORM = {
  title: "",
  course: "",
  priority: "medium",
  dueDate: "",
};

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [health, setHealth] = useState({ status: "checking", database: "checking" });
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");

  const checkHealth = useCallback(async () => {
    try {
      const data = await api.getHealth();
      setHealth({
        status: data.ok ? "online" : "degraded",
        database: data.database,
        environment: data.environment,
      });
    } catch {
      setHealth({ status: "offline", database: "unreachable" });
    }
  }, []);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.getTasks({
        status: statusFilter,
        priority: priorityFilter,
        search,
      });
      setTasks(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, search]);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  async function handleCreate(e) {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSubmitting(true);
    setError("");
    try {
      const created = await api.createTask({
        title: form.title.trim(),
        course: form.course.trim() || "General",
        priority: form.priority,
        dueDate: form.dueDate,
      });
      setTasks((prev) => [created, ...prev]);
      setForm(INITIAL_FORM);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(task) {
    setError("");
    try {
      const updated = await api.updateTask(task._id, {
        completed: !task.completed,
      });
      setTasks((prev) => prev.map((t) => (t._id === task._id ? updated : t)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSaveEdit(taskId) {
    if (!editTitle.trim()) return;
    setError("");
    try {
      const updated = await api.updateTask(taskId, { title: editTitle.trim() });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? updated : t)));
      setEditingId(null);
      setEditTitle("");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(taskId) {
    setError("");
    try {
      await api.deleteTask(taskId);
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
    } catch (err) {
      setError(err.message);
    }
  }

  const completedCount = tasks.filter((t) => t.completed).length;
  const activeCount = tasks.length - completedCount;

  return (
    <div className="page">
      <header className="header">
        <div>
          <p className="eyebrow">MERN Stack Deployment Demo</p>
          <h1>StudyBoard</h1>
          <p className="subtitle">
            React + Vite (Vercel) &rarr; Express API (Render) &rarr; MongoDB Atlas
          </p>
        </div>

        <div className="status-card">
          <div className="status-row">
            <span className={`dot dot-${health.status}`} />
            <span>
              API: <strong>{health.status}</strong>
            </span>
          </div>
          <div className="status-meta">
            Atlas DB: <strong>{health.database}</strong>
          </div>
          <div className="status-url" title={API_BASE_URL}>
            {API_BASE_URL}
          </div>
          <button
            type="button"
            className="btn-link"
            onClick={() => {
              checkHealth();
              loadTasks();
            }}
          >
            Refresh status
          </button>
        </div>
      </header>

      <main className="main">
        <section className="card">
          <h2>Add Study Task</h2>
          <form className="task-form" onSubmit={handleCreate}>
            <input
              type="text"
              placeholder="Task title (e.g., Deploy backend to Render)"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
              maxLength={120}
            />
            <input
              type="text"
              placeholder="Course / Topic (e.g., Cloud 101)"
              value={form.course}
              onChange={(e) => setForm({ ...form, course: e.target.value })}
              maxLength={50}
            />
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              aria-label="Priority"
            >
              <option value="low">Low priority</option>
              <option value="medium">Medium priority</option>
              <option value="high">High priority</option>
            </select>
            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              aria-label="Due date"
            />
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : "Add Task"}
            </button>
          </form>
        </section>

        <section className="toolbar">
          <div className="stats">
            <span>Total: {tasks.length}</span>
            <span>Active: {activeCount}</span>
            <span>Completed: {completedCount}</span>
          </div>

          <div className="filters">
            <input
              type="search"
              placeholder="Search title or course..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
            </select>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label="Filter by priority"
            >
              <option value="all">All priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </section>

        {error && (
          <div className="alert">
            <strong>Error:</strong> {error}
          </div>
        )}

        <section className="task-list">
          {loading ? (
            <div className="empty">
              Loading tasks... (Note: Render free tier may take ~30s to wake up on first request)
            </div>
          ) : tasks.length === 0 ? (
            <div className="empty">
              No tasks found. Add your first task above to test MongoDB Atlas persistence!
            </div>
          ) : (
            tasks.map((task) => (
              <article
                key={task._id}
                className={`task-item ${task.completed ? "is-done" : ""}`}
              >
                <div className="task-left">
                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => handleToggle(task)}
                    aria-label={`Mark "${task.title}" completed`}
                  />

                  <div className="task-body">
                    {editingId === task._id ? (
                      <div className="edit-row">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleSaveEdit(task._id);
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          autoFocus
                        />
                        <button
                          type="button"
                          className="btn-small"
                          onClick={() => handleSaveEdit(task._id)}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <h3>{task.title}</h3>
                    )}

                    <div className="task-meta">
                      <span className="badge badge-course">{task.course}</span>
                      <span className={`badge badge-${task.priority}`}>
                        {task.priority}
                      </span>
                      {task.dueDate && (
                        <span className="due-date">Due: {task.dueDate}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="task-actions">
                  {editingId !== task._id && (
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => {
                        setEditingId(task._id);
                        setEditTitle(task.title);
                      }}
                    >
                      Edit
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={() => handleDelete(task._id)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
