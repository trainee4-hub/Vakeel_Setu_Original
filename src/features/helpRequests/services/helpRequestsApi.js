import { apiRequest } from "@shared/services/apiClient";

export const HELP_STATUS_TABS = [
  { key: "ALL", label: "All" },
  { key: "RECEIVED", label: "Received" },
  { key: "IN_PROGRESS", label: "In progress" },
  { key: "RESOLVED", label: "Resolved" },
];

export function formatHelpDate(value, withTime = true) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  if (!withTime) {
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function mapHelpRequestError(error) {
  const status = error?.status;
  switch (status) {
    case 400:
      return "Please enter a valid reference ID.";
    case 403:
      return "Available for user and advocate accounts only.";
    case 404:
      return "Request not found.";
    case 429:
      return "Too many attempts. Please try again in a minute.";
    default:
      return error?.message || "Something went wrong. Please try again.";
  }
}

export async function getMyHelpRequests({
  status = "ALL",
  search = "",
  page = 1,
  limit = 10,
  token,
} = {}) {
  const params = new URLSearchParams();
  params.set("status", status || "ALL");
  const normalizedSearch = String(search || "").trim().toUpperCase();
  if (normalizedSearch) {
    params.set("search", normalizedSearch);
  }
  params.set("page", String(Math.max(1, Number(page) || 1)));
  params.set("limit", String(Math.min(50, Math.max(1, Number(limit) || 10))));

  return apiRequest(`/help/my-requests?${params.toString()}`, {
    method: "GET",
    token,
    cache: false,
  });
}

export async function getMyHelpRequestDetail(referenceId, { token } = {}) {
  const normalizedId = String(referenceId || "").trim().toUpperCase();
  return apiRequest(`/help/my-requests/${encodeURIComponent(normalizedId)}`, {
    method: "GET",
    token,
    cache: false,
  });
}
