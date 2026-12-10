// Single fetch wrapper. Every page calls the named helpers below, never
// fetch() directly, so the backend base URL is a one-line env var change
// (ISSUES.md #20 acceptance criteria).
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const TOKEN_KEY = "dsa_portal_token";
const USER_KEY = "dsa_portal_user";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function setSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

class ApiError extends Error {
  constructor(message, status, body) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

async function request(path, { method = "GET", body, isForm = false } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (body && !isForm) headers["Content-Type"] = "application/json";

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const errBody = await res.json();
      detail = errBody.detail || detail;
    } catch {
      // response wasn't JSON; keep statusText
    }
    throw new ApiError(detail, res.status, null);
  }
  if (res.status === 204) return null;
  return res.json();
}

// ---------- auth ----------
export const signup = (payload) => request("/signup", { method: "POST", body: payload });
export const login = (payload) => request("/login", { method: "POST", body: payload });
export const getMe = () => request("/me");

// ---------- assignments ----------
export const getAssignments = () => request("/assignments");

export const createAssignment = ({ title, deadline, pdf }) => {
  const form = new FormData();
  form.append("title", title);
  form.append("deadline", deadline);
  if (pdf) form.append("pdf", pdf);
  return request("/assignments", { method: "POST", body: form, isForm: true });
};

export const getQuestions = (assignmentId) => request(`/assignments/${assignmentId}/questions`);

export const addQuestion = (assignmentId, { number, description, aiReference }) => {
  const form = new FormData();
  form.append("number", number);
  form.append("description", description);
  form.append("ai_reference", aiReference);
  return request(`/assignments/${assignmentId}/questions`, { method: "POST", body: form, isForm: true });
};

// ---------- submissions ----------
export const uploadSubmission = (questionId, { file, language = "cpp" }) => {
  const form = new FormData();
  form.append("file", file);
  form.append("language", language);
  return request(`/questions/${questionId}/submissions`, { method: "POST", body: form, isForm: true });
};

export const getMySubmission = (questionId) => request(`/questions/${questionId}/submissions/me`);

// ---------- flags ----------
export const runAnalysis = (questionId) => request(`/questions/${questionId}/run-analysis`, { method: "POST" });
export const getFlags = (questionId) => request(`/questions/${questionId}/flags`);
export const updateFlagStatus = (flagId, status) =>
  request(`/flags/${flagId}`, { method: "PATCH", body: { status } });
export const getDiff = (flagId, against = "peer") => request(`/flags/${flagId}/diff?against=${against}`);

export { ApiError };
