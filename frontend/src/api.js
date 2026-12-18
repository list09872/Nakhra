const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function api(path, opts = {}) {
  const token = localStorage.getItem("token");
  const res = await fetch(BASE + "/api" + path, {
    method: opts.method || "GET",
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) { localStorage.removeItem("token"); location.reload(); }
    throw new Error(data.error || "Request failed");
  }
  return data;
}
export const rs = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
