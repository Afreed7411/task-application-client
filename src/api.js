const rawApiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";
export const API_BASE_URL = rawApiUrl.replace(/\/+$/, "");

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getHealth: () => request("/api/health"),
  getTasks: ({ status = "all", priority = "all", search = "" } = {}) => {
    const params = new URLSearchParams();
    if (status !== "all") params.set("status", status);
    if (priority !== "all") params.set("priority", priority);
    if (search.trim()) params.set("search", search.trim());
    const qs = params.toString();
    return request(`/api/tasks${qs ? `?${qs}` : ""}`);
  },
  createTask: (payload) =>
    request("/api/tasks", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateTask: (id, payload) =>
    request(`/api/tasks/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteTask: (id) =>
    request(`/api/tasks/${id}`, {
      method: "DELETE",
    }),
};
