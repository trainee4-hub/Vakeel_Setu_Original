import React from "react";
import {
  BsBookmark,
  BsBookmarkFill,
} from "react-icons/bs";

export default function SaveLawyerButton({
  isSaved,
  loading = false,
  saving = false,
  disabled = false,
  title,
  onClick,
  iconOnly = false,
  className = "",
}) {
  /*
   * `loading` = background status hydration.
   * It MUST NOT block interaction.
   *
   * `saving` = actual POST/DELETE mutation.
   */
  if (iconOnly) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled || saving}
        aria-label={isSaved ? "Remove from saved advocates" : "Save advocate"}
        aria-pressed={isSaved}
        aria-busy={saving}
        title={title || (isSaved ? "Saved" : "Save")}
        className={[
          "flex items-center justify-center p-2 rounded-full transition-all duration-200 active:scale-90",
          disabled || saving ? "cursor-not-allowed opacity-50" : "cursor-pointer",
          saving ? "cursor-wait" : "",
          isSaved
            ? "text-amber-500 hover:text-amber-600"
            : "text-slate-600 hover:text-amber-500",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {isSaved ? (
          <BsBookmarkFill
            className="size-6 shrink-0 transition-transform duration-200 scale-105"
            aria-hidden="true"
          />
        ) : (
          <BsBookmark
            className="size-6 shrink-0 transition-transform duration-200"
            aria-hidden="true"
          />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || saving}
      aria-label={
        isSaved
          ? "Remove from saved advocates"
          : "Save advocate"
      }
      aria-pressed={isSaved}
      aria-busy={saving}
      title={
        title ||
        (loading
          ? "Checking saved status in background"
          : undefined)
      }
      className={[
        "flex h-10 min-w-[88px] items-center justify-center gap-1.5 rounded-lg border px-3",
        "text-sm font-medium transition-all duration-200 active:scale-95",
        saving ? "cursor-wait" : "cursor-pointer",
        isSaved
          ? "border-amber-200 bg-amber-50 text-amber-700"
          : "border-slate-200 bg-white text-slate-600 hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700",
      ].join(" ")}
    >
      {isSaved ? (
        <BsBookmarkFill
          className="shrink-0 scale-110 text-[17px] transition-all duration-200"
          aria-hidden="true"
        />
      ) : (
        <BsBookmark
          className="shrink-0 scale-100 text-[17px] transition-all duration-200"
          aria-hidden="true"
        />
      )}

      <span>{isSaved ? "Saved" : "Save"}</span>
    </button>
  );
}