import axios from "axios";
import { endpoints } from "@/api/endpoints";

const baseURL = import.meta.env.VITE_API_URL || "/api/v1";
const unsafeMethods = new Set(["post", "put", "patch", "delete"]);
const publicMutationEndpoints = new Set([
  endpoints.auth.login,
  endpoints.auth.forgotPassword,
  endpoints.auth.resetPassword,
  endpoints.auth.acceptInvitation,
]);
const sessionExpiredListeners = new Set();
const forbiddenListeners = new Set();
const unavailableListeners = new Set();

let csrfToken = null;
let csrfRequest = null;
let sessionVersion = 0;
const requestSessionVersions = new WeakMap();

export class ApiError extends Error {
  constructor(message, { status = 0, code = null, fieldErrors = {}, data = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.data = data;
  }
}

const validationMessages = {
  too_short: "Значення занадто коротке",
  too_long: "Значення занадто довге",
  missing: "Обов’язкове поле",
};

function validationErrors(issues) {
  if (!Array.isArray(issues)) return {};

  return issues.reduce((errors, issue) => {
    const location = issue.location ?? issue.loc;
    const field = Array.isArray(location) ? location.at(-1) : null;
    const message = validationMessages[issue.type] || issue.msg || issue.message;
    if (field && field !== "body" && message && !errors[field]) errors[field] = message;
    return errors;
  }, {});
}

export function normalizeApiError(error) {
  if (error instanceof ApiError) return error;

  const status = error.response?.status || 0;
  const data = error.response?.data ?? null;
  const detail = data?.detail;
  const message = typeof detail === "string" ? detail : data?.message;

  return new ApiError(message || "Не вдалося виконати запит", {
    status,
    code: data?.reason || data?.code || null,
    fieldErrors: status === 422 ? validationErrors(data?.errors ?? detail) : {},
    data,
  });
}

function readCsrfToken(response) {
  return (
    response.data?.csrf_token ||
    response.data?.csrfToken ||
    response.data?.token ||
    response.headers?.["x-csrf-token"] ||
    null
  );
}

export function getCsrfToken() {
  return csrfToken;
}

export function clearCsrfToken() {
  csrfToken = null;
  csrfRequest = null;
}

export function clearApiSession() {
  sessionVersion += 1;
  clearCsrfToken();
}

export async function ensureCsrfToken({ force = false } = {}) {
  if (csrfToken && !force) return csrfToken;
  if (csrfRequest) return csrfRequest;

  const request = axios
    .get(`${baseURL}${endpoints.auth.csrf}`, { withCredentials: true })
    .then((response) => {
      const token = readCsrfToken(response);
      if (!token) throw new ApiError("Сервер не повернув CSRF-токен", { status: response.status });
      if (csrfRequest !== request) throw new axios.CanceledError();
      csrfToken = token;
      return token;
    })
    .catch((error) => {
      if (csrfRequest !== request) throw error;
      csrfToken = null;
      const normalizedError = normalizeApiError(error);
      if (normalizedError.status === 401) reportSessionExpired();
      throw normalizedError;
    })
    .finally(() => {
      if (csrfRequest === request) csrfRequest = null;
    });

  csrfRequest = request;
  return request;
}

export function onSessionExpired(listener) {
  sessionExpiredListeners.add(listener);
  return () => sessionExpiredListeners.delete(listener);
}

export function onForbidden(listener) {
  forbiddenListeners.add(listener);
  return () => forbiddenListeners.delete(listener);
}

export function onResourceUnavailable(listener) {
  unavailableListeners.add(listener);
  return () => unavailableListeners.delete(listener);
}

function reportSessionExpired() {
  clearCsrfToken();
  sessionExpiredListeners.forEach((listener) => listener());
}

function isPublicMutation(config) {
  return [...publicMutationEndpoints].some((endpoint) => config?.url?.endsWith(endpoint));
}

function isMeRequest(config) {
  return config?.url?.endsWith(endpoints.auth.me);
}

function isCsrfFailure(error) {
  const data = error.response?.data;
  const value = `${data?.code || ""} ${typeof data?.detail === "string" ? data.detail : ""}`.toLowerCase();
  return error.response?.headers?.["x-csrf-error"] === "true" || value.includes("csrf");
}

export const apiClient = axios.create({ baseURL, withCredentials: true });

apiClient.interceptors.request.use(async (config) => {
  requestSessionVersions.set(config, sessionVersion);
  const method = config.method?.toLowerCase();
  if (unsafeMethods.has(method) && !isPublicMutation(config)) {
    const token = await ensureCsrfToken();
    config.headers.set("X-CSRF-Token", token);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    if (requestSessionVersions.get(response.config) !== sessionVersion) throw new axios.CanceledError();
    return response;
  },
  async (error) => {
    const config = error.config;
    if (config && requestSessionVersions.get(config) !== sessionVersion) throw new axios.CanceledError();
    if (
      error.response?.status === 403 &&
      config &&
      unsafeMethods.has(config.method?.toLowerCase()) &&
      !isPublicMutation(config) &&
      !config._csrfRetried &&
      isCsrfFailure(error)
    ) {
      config._csrfRetried = true;
      clearCsrfToken();
      config.headers.set("X-CSRF-Token", await ensureCsrfToken({ force: true }));
      return apiClient(config);
    }

    if (error.response?.status === 401 && !isPublicMutation(config) && !isMeRequest(config)) {
      reportSessionExpired();
    }
    if (error.response?.status === 403 && !isCsrfFailure(error) && !isMeRequest(config)) {
      forbiddenListeners.forEach((listener) => listener());
    }
    if ([403, 404].includes(error.response?.status) && !isCsrfFailure(error) && !config?.url?.startsWith("/notifications")) {
      unavailableListeners.forEach((listener) => listener());
    }
    return Promise.reject(normalizeApiError(error));
  },
);
