// frontend/src/lib/api.js
import { API_BASE_URL, TOKEN_KEY, EXPIRES_KEY } from "@/config";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/* ---------- token storage (browser only) ---------- */

export function getToken() {
  if (typeof window === "undefined") return null;
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const expires = localStorage.getItem(EXPIRES_KEY);
    if (token && expires && new Date(expires).getTime() < Date.now()) {
      clearToken();
      return null;
    }
    return token;
  } catch {
    return null;
  }
}

export function saveToken(token, expiresAt) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    if (expiresAt) localStorage.setItem(EXPIRES_KEY, expiresAt);
  } catch {
    /* storage blocked: the user will simply need to sign in again */
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(EXPIRES_KEY);
  } catch {
    /* ignore */
  }
}

/* ---------- friendly error messages ---------- */

// FastAPI returns {detail: "text"} or, for validation errors,
// {detail: [{msg: "..."}]}. Turn either into one plain sentence.
function messageFromDetail(detail, status) {
  if (typeof detail === "string" && detail.trim()) return detail;
  if (Array.isArray(detail) && detail.length) {
    return detail
      .map((d) => d?.msg)
      .filter(Boolean)
      .join(" ");
  }
  if (status === 401) return "Your sign-in has expired. Please sign in again.";
  if (status === 403) return "You are not allowed to do this.";
  if (status >= 500) return "Something went wrong on our side. Please try again.";
  return "Something went wrong. Please try again.";
}

/* ---------- main request helper ---------- */

export async function apiFetch(path, { method = "GET", body, auth = true, headers: extra = {} } = {}) {
  const headers = { Accept: "application/json", ...extra };
  // A FormData body (a file upload) sets its own content type.
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";

  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      "We could not reach the system. Please check your internet connection and try again.",
      0
    );
  }

  // Success with no content (change password, sign out)
  if (response.status === 204) return null;

  let data = null;
  try {
    data = await response.json();
  } catch {
    /* empty or non-JSON body */
  }

  if (!response.ok) {
    throw new ApiError(messageFromDetail(data?.detail, response.status), response.status);
  }
  return data;
}

/* ---------- file downloads (templates, error rows) ---------- */

// Fetch a file with the sign-in token and save it through the browser.
export async function apiDownload(path, fallbackName = "download") {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { headers });
  } catch {
    throw new ApiError("We could not reach the system. Please check your internet connection and try again.", 0);
  }
  if (!response.ok) {
    let data = null;
    try {
      data = await response.json();
    } catch {
      /* not JSON */
    }
    throw new ApiError(messageFromDetail(data?.detail, response.status), response.status);
  }

  const disposition = response.headers.get("content-disposition") || "";
  const named = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = named ? decodeURIComponent(named[1]) : fallbackName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}