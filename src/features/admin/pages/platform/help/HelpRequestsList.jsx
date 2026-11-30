import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PageHeader from "@shared/components/ui/PageHeader";
import ResourceTable from "@shared/components/ui/ResourceTable";
import Pagination from "@shared/components/ui/Pagination";
import { EmptyState } from "@shared/components/feedback/EmptyState";
import { ErrorState } from "@shared/components/feedback/ErrorState";
import { TableSkeleton } from "@shared/components/feedback/LoadingSkeleton";
import { Button, Icon } from "@shared/components/ui/Button";
import { getHelpRequests } from "../../../services/platform/adminHelpApi";
import { ADMIN_PATHS, formatDate } from "../../../utils/adminUtils";

export function HelpStatusBadge({ status }) {
  const s = String(status || "").toUpperCase();
  if (s === "OPEN") {
    return (
      <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/20 whitespace-nowrap">
        Open
      </span>
    );
  }
  if (s === "IN_PROGRESS") {
    return (
      <span className="inline-flex items-center rounded-md bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-700 ring-1 ring-inset ring-sky-600/20 whitespace-nowrap">
        In Progress
      </span>
    );
  }
  if (s === "RESOLVED") {
    return (
      <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20 whitespace-nowrap">
        Resolved
      </span>
    );
  }
  if (s === "CLOSED") {
    return (
      <span className="inline-flex items-center rounded-md bg-slate-50 px-2 py-0.5 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-600/20 whitespace-nowrap">
        Closed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md bg-slate-50 px-2 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-inset ring-slate-500/10 whitespace-nowrap">
      {status || "—"}
    </span>
  );
}

export function HelpSourceBadge({ concern }) {
  const raw = concern || "";
  const match = raw.match(/^\[(?:Service|Category):\s*([^\]]+)\]\s*\n?/i);
  const serviceName = match ? match[1].trim() : null;

  if (serviceName) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/20 whitespace-nowrap max-w-[130px] truncate"
        title={`Service: ${serviceName}`}
      >
        <span className="text-[10px] uppercase font-bold text-amber-600">Service:</span>
        <span className="truncate">{serviceName}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-500/20 whitespace-nowrap">
      <span className="text-[10px] uppercase font-bold text-indigo-500">Page:</span>
      Home Help
    </span>
  );
}

const STATUS_TABS = [
  { id: "", label: "All", countKey: "total", icon: "inbox" },
  { id: "OPEN", label: "Open", countKey: "OPEN", icon: "pending_actions" },
  { id: "IN_PROGRESS", label: "In Progress", countKey: "IN_PROGRESS", icon: "sync" },
  { id: "RESOLVED", label: "Resolved", countKey: "RESOLVED", icon: "check_circle" },
  { id: "CLOSED", label: "Closed", countKey: "CLOSED", icon: "lock" },
];

export default function HelpRequestsList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentStatus = searchParams.get("status") || "";
  const currentPage = Math.max(1, Number(searchParams.get("page") || 1));
  const searchTerm = searchParams.get("search") || "";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState({ items: [], pagination: {}, counts: null });
  const [reloadTrigger, setReloadTrigger] = useState(0);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getHelpRequests({
        page: currentPage,
        limit: 20,
        status: currentStatus,
        search: searchTerm,
      });
      setData(result);
    } catch (err) {
      setError(err?.message || "Failed to load help requests.");
    } finally {
      setLoading(false);
    }
  }, [currentPage, currentStatus, searchTerm]);

  useEffect(() => {
    loadData();
  }, [loadData, reloadTrigger]);

  const handleStatusTabChange = (statusValue) => {
    const next = new URLSearchParams(searchParams);
    if (statusValue) {
      next.set("status", statusValue);
    } else {
      next.delete("status");
    }
    next.delete("page");
    setSearchParams(next);
  };

  const handlePageChange = (newPage) => {
    const next = new URLSearchParams(searchParams);
    next.set("page", String(newPage));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const value = form.elements.search?.value || "";
    const next = new URLSearchParams(searchParams);
    if (value.trim()) {
      next.set("search", value.trim());
    } else {
      next.delete("search");
    }
    next.delete("page");
    setSearchParams(next);
  };

  const handleClearSearch = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("search");
    next.delete("page");
    setSearchParams(next);
  };

  const counts = data.counts || {};

  const getTabCount = (tab) => {
    if (data.counts) {
      if (tab.id === "") {
        return counts.total ?? counts.ALL ?? null;
      }
      return counts[tab.countKey] ?? counts[tab.id] ?? null;
    }
    // Fallback if backend does not supply counts object
    if (data.items && Array.isArray(data.items)) {
      if (tab.id === "") return data.pagination?.total ?? data.items.length;
      return data.items.filter((i) => i.status === tab.id).length;
    }
    return null;
  };

  return (
    <div className="space-y-6 max-w-full">
      <PageHeader
        title="Help Requests"
        description="Review and respond to citizen support inquiries and assistance requests."
      />

      {/* Status Filter Tabs */}
      <div className="border-b border-slate-200 overflow-x-auto scrollbar-none">
        <nav
          className="-mb-px flex space-x-2 sm:space-x-6 min-w-max pb-0.5"
          aria-label="Help status tabs"
        >
          {STATUS_TABS.map((tab) => {
            const active = currentStatus === tab.id;
            const count = getTabCount(tab);
            return (
              <button
                key={tab.id || "all"}
                type="button"
                onClick={() => handleStatusTabChange(tab.id)}
                className={`flex items-center gap-2 border-b-2 py-3 px-2 sm:px-1 text-sm font-medium transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-t-lg ${
                  active
                    ? "border-amber-500 text-amber-600 font-semibold"
                    : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700"
                }`}
              >
                <Icon
                  name={tab.icon}
                  className={`text-[18px] transition ${
                    active ? "text-amber-500" : "text-slate-400 group-hover:text-slate-500"
                  }`}
                />
                <span>{tab.label}</span>
                {count !== null && count !== undefined ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums transition ${
                      active
                        ? "bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-600/20"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Search Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <form onSubmit={handleSearch} className="flex items-center w-full sm:max-w-md md:max-w-lg gap-2">
          <div className="relative flex-1 min-w-0">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
              <Icon name="search" className="text-[18px]" />
            </div>
            <input
              name="search"
              type="text"
              defaultValue={searchTerm}
              placeholder="Search by name, email, phone, ID…"
              className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-24 md:pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500 shadow-xs transition [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
            />
            {/* Embedded button for Phone & Tablet (<md) */}
            <div className="absolute inset-y-1 right-1 flex items-center gap-1 md:hidden">
              {searchTerm ? (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="rounded-lg p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
                  title="Clear search"
                >
                  <Icon name="close" className="text-[16px]" />
                </button>
              ) : null}
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500 hover:bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <span>Search</span>
              </button>
            </div>
          </div>

          {/* Desktop/Web external buttons (>=md) - exactly like before */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <Button type="submit" variant="secondary" className="justify-center">
              Search
            </Button>
            {searchTerm ? (
              <Button
                type="button"
                variant="tertiary"
                onClick={handleClearSearch}
                className="justify-center"
              >
                Clear
              </Button>
            ) : null}
          </div>
        </form>
      </div>

      {/* Content States */}
      {loading ? (
        <TableSkeleton rows={6} cols={8} />
      ) : error ? (
        <ErrorState
          title="Could not load help requests"
          message={error}
          actionLabel="Retry"
          onAction={() => setReloadTrigger((k) => k + 1)}
        />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon="contact_support"
          title="No help requests found."
          message={
            searchTerm
              ? "No help requests match your search query."
              : currentStatus
                ? `No requests recorded under status "${currentStatus}".`
                : "No help requests recorded in the system."
          }
        />
      ) : (
        <div className="space-y-4 min-w-0">
          {/* Table Container: enables horizontal scrolling on tablet/small screens without double borders */}
          <div className="w-full [&>div]:!overflow-x-auto [&>div]:!overflow-y-hidden">
            <ResourceTable
              data={data.items}
              keyField="id"
              columns={[
                {
                  key: "referenceId",
                  header: "Reference ID",
                  primary: true,
                  className: "whitespace-nowrap font-mono text-xs w-[110px] !px-2 lg:!px-3.5 !text-center",
                  render: (row) => (
                    <div className="flex md:justify-center justify-start">
                      <Link
                        to={ADMIN_PATHS.help.detail(row.id)}
                        className="font-mono font-bold text-amber-600 hover:text-amber-700 hover:underline whitespace-nowrap text-sm tracking-tight"
                      >
                        {row.referenceId || "—"}
                      </Link>
                    </div>
                  ),
                },
                {
                  key: "name",
                  header: "Name",
                  className: "whitespace-nowrap font-medium text-slate-900 w-[120px] !px-2 lg:!px-3.5 !text-center",
                  render: (row) => (
                    <div className="flex md:justify-center justify-start">
                      <Link
                        to={ADMIN_PATHS.help.detail(row.id)}
                        className="truncate block max-w-[130px] font-semibold text-slate-900 hover:text-amber-600 transition text-left md:text-center text-xs"
                        title={row.name}
                      >
                        {row.name || "—"}
                      </Link>
                    </div>
                  ),
                },
                {
                  key: "phoneNumber",
                  header: "Phone",
                  className: "font-mono text-xs text-slate-700 whitespace-nowrap w-[100px] !px-2 lg:!px-3.5 !text-center",
                  render: (row) => (
                    <div className="text-left md:text-center font-mono text-xs text-slate-800">
                      {row.phoneNumber || row.phone || "—"}
                    </div>
                  ),
                },
                {
                  key: "source",
                  header: "Source",
                  className: "whitespace-nowrap w-[130px] !px-2 lg:!px-3.5 !text-center",
                  render: (row) => (
                    <div className="flex md:justify-center justify-start">
                      <HelpSourceBadge concern={row.concern} />
                    </div>
                  ),
                },
                {
                  key: "status",
                  header: "Status",
                  className: "whitespace-nowrap w-[90px] !px-2 lg:!px-3.5 !text-center",
                  render: (row) => (
                    <div className="flex md:justify-center justify-end">
                      <HelpStatusBadge status={row.status} />
                    </div>
                  ),
                },
                {
                  key: "concern",
                  header: "Concern",
                  className: "text-xs text-slate-700 max-w-[180px] lg:max-w-[240px] !px-2 lg:!px-3.5 !text-center",
                  render: (row) => {
                    const raw = row.concern || "—";
                    const text =
                      raw
                        .replace(/^\[(?:Service|Category):\s*[^\]]+\]\s*\n?/i, "")
                        .trim() || raw;
                    return (
                      <div className="flex md:justify-center justify-start">
                        <span
                          className="text-xs text-slate-700 block max-w-full md:max-w-[180px] lg:max-w-[240px] line-clamp-2 md:truncate md:text-center text-left"
                          title={text}
                        >
                          {text}
                        </span>
                      </div>
                    );
                  },
                },
                {
                  key: "createdAt",
                  header: "Received",
                  className: "whitespace-nowrap text-xs text-slate-500 w-[95px] !px-2 lg:!px-3.5 !text-center",
                  render: (row) => (
                    <div className="text-left md:text-center text-xs text-slate-600">
                      {formatDate(row.createdAt)}
                    </div>
                  ),
                },
                {
                  key: "respondedAt",
                  header: "Resolved Date",
                  className: "whitespace-nowrap text-xs text-slate-600 w-[105px] !px-2 lg:!px-3.5 !text-center",
                  render: (row) => {
                    if (!row.respondedAt) return <div className="text-left md:text-center text-slate-400 text-xs">—</div>;
                    return (
                      <div className="text-left md:text-center font-medium text-slate-700 whitespace-nowrap text-xs">
                        {formatDate(row.respondedAt)}
                      </div>
                    );
                  },
                },
                {
                  key: "action",
                  header: "Actions",
                  className: "whitespace-nowrap w-[130px] !px-2 lg:!px-3.5 !text-center",
                  render: (row) => (
                    <div className="flex md:justify-center justify-stretch w-full">
                      <Link
                        to={ADMIN_PATHS.help.detail(row.id)}
                        className="inline-flex w-full md:w-auto items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 md:bg-white px-3 py-2 md:py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 transition"
                      >
                        <span>View Details</span>
                        <Icon name="arrow_forward" className="text-[14px]" />
                      </Link>
                    </div>
                  ),
                },
              ]}
            />
          </div>

          <Pagination
            pagination={data.pagination}
            onPageChange={handlePageChange}
          />
        </div>
      )}
    </div>
  );
}
