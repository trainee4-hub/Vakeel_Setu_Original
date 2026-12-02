import React from "react";

const STATUS_STYLES = {
  RECEIVED: "border-sky-200 bg-sky-50 text-sky-700",
  IN_PROGRESS: "border-amber-200 bg-amber-50 text-amber-700",
  RESOLVED: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

const DOT_STYLES = {
  RECEIVED: "bg-sky-500",
  IN_PROGRESS: "bg-amber-500",
  RESOLVED: "bg-emerald-500",
};

export default function HelpRequestStatusBadge({ status, label }) {
  const normalized = String(status || "RECEIVED").toUpperCase();
  const styleClass = STATUS_STYLES[normalized] || STATUS_STYLES.RECEIVED;
  const dotClass = DOT_STYLES[normalized] || DOT_STYLES.RECEIVED;
  const displayLabel =
    label ||
    (normalized === "IN_PROGRESS"
      ? "In progress"
      : normalized === "RESOLVED"
        ? "Resolved"
        : "Received");

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${styleClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dotClass}`} />
      {displayLabel}
    </span>
  );
}
