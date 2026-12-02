import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FiAlertCircle,
  FiArrowRight,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiHelpCircle,
  FiMessageSquare,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiX,
} from "react-icons/fi";

import { useAuth } from "@features/auth";
import { buildAuthRedirectUrl } from "@/utils/redirectUtils";
import HelpRequestStatusBadge from "../components/HelpRequestStatusBadge";
import {
  formatHelpDate,
  getMyHelpRequests,
  HELP_STATUS_TABS,
  mapHelpRequestError,
} from "../services/helpRequestsApi";

export default function MyHelpRequestsPage({
  basePath = "/help-requests",
  embedded = false,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoggedIn, authLoading, token } = useAuth();

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  const [requests, setRequests] = useState([]);
  const [counts, setCounts] = useState({
    ALL: 0,
    RECEIVED: 0,
    IN_PROGRESS: 0,
    RESOLVED: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !isLoggedIn) {
      navigate(
        buildAuthRedirectUrl("/login", location.pathname + location.search),
        { replace: true },
      );
    }
  }, [authLoading, isLoggedIn, navigate, location.pathname, location.search]);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      const normalized = searchInput.trim().toUpperCase();
      setDebouncedSearch(normalized);
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchRequests = useCallback(async () => {
    if (authLoading || !isLoggedIn) return;

    setLoading(true);
    setError("");

    try {
      const data = await getMyHelpRequests({
        status: statusFilter,
        search: debouncedSearch,
        page,
        limit: 10,
        token: token || undefined,
      });

      setRequests(Array.isArray(data?.requests) ? data.requests : []);
      if (data?.counts) {
        setCounts({
          ALL: Number(data.counts.ALL) || 0,
          RECEIVED: Number(data.counts.RECEIVED) || 0,
          IN_PROGRESS: Number(data.counts.IN_PROGRESS) || 0,
          RESOLVED: Number(data.counts.RESOLVED) || 0,
        });
      }
      if (data?.pagination) {
        setPagination({
          page: Number(data.pagination.page) || 1,
          limit: Number(data.pagination.limit) || 10,
          total: Number(data.pagination.total) || 0,
          totalPages: Number(data.pagination.totalPages) || 1,
          hasNextPage: Boolean(data.pagination.hasNextPage),
        });
      }
    } catch (err) {
      if (err?.status === 401) {
        navigate(
          buildAuthRedirectUrl("/login", location.pathname + location.search),
          { replace: true },
        );
        return;
      }
      setError(mapHelpRequestError(err));
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, [
    authLoading,
    isLoggedIn,
    statusFilter,
    debouncedSearch,
    page,
    token,
    navigate,
    location.pathname,
    location.search,
  ]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleTabChange = (nextStatus) => {
    setStatusFilter(nextStatus);
    setPage(1);
  };

  const handleSearchChange = (e) => {
    setSearchInput(e.target.value.toUpperCase());
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setPage(1);
  };

  const wrapperClass = embedded
    ? "w-full max-w-6xl mx-auto px-4 pb-16 pt-5 sm:px-6 sm:pt-6 lg:px-8 space-y-6"
    : "mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 space-y-6";

  const newRequestPath = basePath.startsWith("/advocate")
    ? "/advocate/help-requests/new"
    : "/help";

  const hasActiveFilter = statusFilter !== "ALL" || Boolean(debouncedSearch);

  return (
    <div className={embedded ? "w-full" : "min-h-[calc(100vh-5rem)] bg-slate-50"}>
      <div className={wrapperClass}>
        {/* ================= HEADER ================= */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              My Help Requests
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Track your submitted support requests and view replies from VakeelSetu Support.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={fetchRequests}
              disabled={loading}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-50"
              title="Refresh list"
            >
              <FiRefreshCw className={`text-sm ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>

            <Link
              to={newRequestPath}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-amber-600 active:scale-95"
            >
              <FiPlus className="text-sm" />
              <span>New Request</span>
            </Link>
          </div>
        </div>

        {/* ================= TABS + SEARCH ================= */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
          {/* Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {HELP_STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.key;
              const count = counts[tab.key] ?? 0;

              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => handleTabChange(tab.key)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? "bg-slate-900 text-white shadow-xs"
                      : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                      active
                        ? "bg-white/15 text-white"
                        : "bg-white text-slate-500 border border-slate-200/80"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search */}
          <div className="relative">
            <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={handleSearchChange}
              placeholder="Search by reference ID (e.g. VSH-5SVQFS)"
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-10 text-sm font-medium text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-amber-400 focus:bg-white focus:ring-4 focus:ring-amber-500/10"
            />
            {searchInput && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <FiX className="text-base" />
              </button>
            )}
          </div>
        </div>

        {/* ================= ERROR BANNER ================= */}
        {error && (
          <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <FiAlertCircle className="mt-0.5 shrink-0 text-lg text-rose-500" />
            <div className="flex-1">
              <p className="font-semibold">{error}</p>
            </div>
          </div>
        )}

        {/* ================= LIST / LOADING / EMPTY ================= */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : requests.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-xs">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-600">
              <FiHelpCircle className="text-2xl" />
            </div>

            <h2 className="text-lg font-bold text-slate-900">
              {hasActiveFilter ? "No matching help requests" : "No help requests yet."}
            </h2>
            <p className="mt-1.5 max-w-sm text-sm text-slate-500">
              {hasActiveFilter
                ? "Try clearing your search or switching status tabs."
                : "Have a question or facing an issue? Submit a help request and track it here."}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("ALL");
                    handleClearSearch();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Clear Filters
                </button>
              )}

              <Link
                to={newRequestPath}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-amber-600"
              >
                <FiPlus className="text-sm" />
                <span>Go to Help Form</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {requests.map((req) => (
              <button
                key={req.referenceId}
                type="button"
                onClick={() => navigate(`${basePath}/${req.referenceId}`)}
                className="group w-full rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 text-left shadow-xs transition-all hover:border-amber-300 hover:shadow-md cursor-pointer"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm sm:text-base font-extrabold text-slate-900 group-hover:text-amber-700 transition-colors">
                        {req.referenceId}
                      </span>

                      <HelpRequestStatusBadge
                        status={req.status}
                        label={req.statusLabel}
                      />

                      {req.hasResponse && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          <FiMessageSquare className="text-[11px]" />
                          Reply received
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <FiClock className="text-slate-400" />
                        Submitted: {formatHelpDate(req.submittedAt)}
                      </span>

                      {req.lastUpdatedAt && (
                        <span>
                          Last updated: {formatHelpDate(req.lastUpdatedAt)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 shrink-0 self-end sm:self-center">
                    <span>View Details</span>
                    <FiArrowRight className="transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* ================= PAGINATION ================= */}
        {!loading && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FiChevronLeft />
              Previous
            </button>

            <span className="text-xs font-semibold text-slate-500">
              Page <span className="font-bold text-slate-900">{pagination.page}</span> of{" "}
              <span className="font-bold text-slate-900">{pagination.totalPages}</span>
            </span>

            <button
              type="button"
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <FiChevronRight />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
