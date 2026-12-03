// Thin wrapper around the JSON API.
export class ApiError extends Error {
  constructor(message, code, status) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function call(method, path, body) {
  let res;
  try {
    res = await fetch("/api" + path, {
      method,
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Can't reach the center. Check that run.py is still running.", "offline", 0);
  }
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) throw new ApiError(data?.message || `Something went wrong (${res.status}).`, data?.error, res.status);
  return data;
}

const id = encodeURIComponent;

export const api = {
  state: () => call("GET", "/state"),
  nextId: () => call("GET", "/next-id"),
  search: (q = "", minIntelligence = "") =>
    call("GET", `/monsters?q=${id(q)}${minIntelligence !== "" ? `&min_intelligence=${id(minIntelligence)}` : ""}`),
  register: (body) => call("POST", "/monsters", body),
  feed: (ref, amount) => call("POST", `/monsters/${id(ref)}/feed`, { amount }),
  train: (ref) => call("POST", `/monsters/${id(ref)}/train`),
  heal: (ref) => call("POST", `/monsters/${id(ref)}/heal`),
  skin: (ref, skin) => call("PUT", `/monsters/${id(ref)}/skin`, { skin }),
  battle: (a, b) => call("POST", "/battle", { a, b }),
  newDay: () => call("POST", "/new-day"),
  saves: () => call("GET", "/saves"),
  save: () => call("POST", "/save"),
  load: () => call("POST", "/load"),
  reset: () => call("POST", "/reset"),
};
