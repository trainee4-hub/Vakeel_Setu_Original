import React, { useEffect } from "react";
import { FiX } from "react-icons/fi";

export default function DocumentLightboxModal({
  isOpen,
  onClose,
  title,
  imageUrl,
  uploadedAt,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !imageUrl) return null;

  const formattedDate = uploadedAt
    ? new Date(uploadedAt).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title || "Document preview"}
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-white">
              {title || "Document"}
            </h3>
            {formattedDate && (
              <p className="text-xs text-slate-400">
                Uploaded on {formattedDate}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close document preview"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-slate-300 transition hover:bg-slate-700 hover:text-white cursor-pointer"
          >
            <FiX className="text-lg" />
          </button>
        </div>

        <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-950 p-4">
          <img
            src={imageUrl}
            alt={title || "Document"}
            className="max-h-[75vh] w-auto max-w-full rounded-lg object-contain"
          />
        </div>
      </div>
    </div>
  );
}
