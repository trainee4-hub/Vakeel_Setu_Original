import { Link } from "react-router-dom";
import { Icon } from "./Button";

/**
 * Responsive management list: a table from md up, stacked cards on mobile.
 * columns: [{ key, header, render(item), className?, primary? }]
 * actions(item) → [{ key, label, icon, to?, href?, onClick?, tone? } | false]
 */
export default function ResourceTable({
  items,
  data,
  columns,
  keyField,
  getKey = (item) => (keyField && item?.[keyField] ? item[keyField] : (item?.id ?? item?._id)),
  actions,
  caption,
  busy = false,
  compactActions = true,
  renderMobileCard,
}) {
  const rows = items ?? data ?? [];
  const primary = columns.find((column) => column.primary) ?? columns[0];
  const actionColumn = columns.find((column) => column.key === "action" || column.key === "actions");
  const statusColumn = columns.find(
    (column) =>
      column.key === "status" ||
      column.key === "approvalStatus" ||
      column.key === "accountStatus" ||
      column.key === "state" ||
      column.key === "testStatus"
  );
  const secondary = columns.filter(
    (column) =>
      column !== primary &&
      column !== actionColumn &&
      (statusColumn ? column !== statusColumn : true)
  );

  return (
    <div
      className={`transition-opacity ${
        busy ? "opacity-60" : ""
      }`}
      aria-busy={busy || undefined}
    >
      {/* Desktop Table View */}
      <div className="hidden md:block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
            <tr>
              {columns.map((column) => (
                <th key={column.key} scope="col" className={`px-3.5 py-3 sm:px-4 ${column.className ?? ""}`}>
                  {column.header}
                </th>
              ))}
              {actions ? (
                <th scope="col" className="px-3.5 py-3 sm:px-4 text-right">
                  Actions
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((item) => (
              <tr
                key={getKey(item)}
                className={`align-middle ${item.__isNew ? "bg-emerald-50/70" : "hover:bg-slate-50/60"}`}
              >
                {columns.map((column) => (
                  <td key={column.key} className={`px-3.5 py-3 sm:px-4 sm:py-3.5 text-slate-600 ${column.className ?? ""}`}>
                    {column === primary && item.__isNew ? <NewBadge /> : null}
                    {column.render(item)}
                  </td>
                ))}
                {actions ? (
                  <td className="px-3.5 py-3 sm:px-4 sm:py-3.5 text-right">
                    <RowActions actions={actions(item)} compact={compactActions} />
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Card View */}
      <div className="space-y-3 md:hidden" aria-label={caption}>
        {rows.map((item) => {
          if (renderMobileCard) {
            return (
              <div key={getKey(item)}>
                {renderMobileCard(item, { primary, secondary, statusColumn, actionColumn, actions })}
              </div>
            );
          }
          return (
            <div
              key={getKey(item)}
              className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3.5 transition ${
                item.__isNew ? "bg-emerald-50/70" : ""
              }`}
            >
              {/* Card Header: Primary Identifier + Status */}
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  {item.__isNew ? <NewBadge /> : null}
                  <div className="min-w-0 font-medium text-slate-900">{primary?.render(item)}</div>
                </div>
                {statusColumn ? (
                  <div className="shrink-0">{statusColumn.render(item)}</div>
                ) : null}
              </div>

              {/* Card Body: Secondary Details */}
              {secondary.length ? (
                <dl className="grid grid-cols-2 gap-x-3.5 gap-y-3 text-xs">
                  {secondary.map((column, idx) => {
                    const isWide =
                      column.key === "concern" ||
                      column.key === "message" ||
                      column.key === "description" ||
                      column.key === "notes" ||
                      column.key === "reason" ||
                      (secondary.length % 2 !== 0 && idx === secondary.length - 1);
                    return (
                      <div
                        key={column.key}
                        className={`min-w-0 flex flex-col ${isWide ? "col-span-2 pt-0.5" : ""}`}
                      >
                        <dt className="text-slate-400 font-semibold text-[10px] uppercase tracking-wider mb-1">
                          {column.header}
                        </dt>
                        <dd
                          className={`text-slate-800 break-words font-medium ${
                            isWide && (column.key === "concern" || column.key === "message" || column.key === "description")
                              ? "rounded-xl bg-slate-50/80 border border-slate-200/60 p-2.5 text-xs text-slate-700 leading-relaxed"
                              : "text-xs"
                          }`}
                        >
                          {column.render(item)}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              ) : null}

              {/* Card Footer: Action Buttons (Right Aligned) */}
              {actionColumn ? (
                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-end gap-2 w-full">
                  {actionColumn.render(item)}
                </div>
              ) : actions ? (
                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-end gap-2 w-full">
                  <RowActions actions={actions(item)} />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function NewBadge() {
  return (
    <span className="mb-1.5 inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
      Just added
    </span>
  );
}

const ACTION_CLASS =
  "inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500";

function RowActions({ actions, compact = false }) {
  const visible = actions.filter(Boolean);
  if (!visible.length) return null;

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${compact ? "justify-end" : "justify-end w-full"}`}>
      {visible.map((action) => {
        const tone =
          action.tone === "danger"
            ? "text-red-600 hover:bg-red-50 border border-red-200 bg-red-50/50"
            : "text-slate-700 bg-white hover:bg-slate-50 hover:text-slate-900 border border-slate-200 shadow-2xs";
        const content = (
          <>
            <Icon name={action.icon} className="text-[15px]" />
            <span className={compact ? "sr-only" : ""}>{action.label}</span>
          </>
        );
        const common = {
          className: `${ACTION_CLASS} ${tone}`,
          title: action.label,
          "aria-label": compact ? action.label : undefined,
        };

        if (action.href) {
          return (
            <a key={action.key} href={action.href} target="_blank" rel="noopener noreferrer" {...common}>
              {content}
            </a>
          );
        }
        if (action.to) {
          return (
            <Link key={action.key} to={action.to} {...common}>
              {content}
            </Link>
          );
        }
        return (
          <button key={action.key} type="button" onClick={action.onClick} {...common}>
            {content}
          </button>
        );
      })}
    </div>
  );
}
