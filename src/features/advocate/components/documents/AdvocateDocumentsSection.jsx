import React, { useRef, useState } from "react";
import {
  FiAlertCircle,
  FiCheckCircle,
  FiEye,
  FiFileText,
  FiLock,
  FiRefreshCw,
  FiUploadCloud,
} from "react-icons/fi";
import advocateProfileApi from "../../services/advocateProfileApi";
import DocumentLightboxModal from "./DocumentLightboxModal";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const DOCUMENT_FIELDS = [
  {
    key: "barCouncilIdCard",
    label: "Bar Council ID card (photo)",
    missingText: "Please upload your Bar Council ID card",
    helper: "Clear photo of your Bar Council ID card (JPG, PNG, WEBP · max 5 MB)",
  },
  {
    key: "enrollmentCertificate",
    label: "Enrollment certificate (photo)",
    missingText: "Please upload your Enrollment certificate",
    helper: "Clear photo of your Bar Council Enrollment certificate (JPG, PNG, WEBP · max 5 MB)",
  },
];

function formatDocDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function isUrlExpired(expiresAt) {
  if (!expiresAt) return false;
  const exp = new Date(expiresAt).getTime();
  return Number.isFinite(exp) && Date.now() >= exp - 5000;
}

export default function AdvocateDocumentsSection({
  documents = null,
  onDocumentsUpdated,
  onRefreshDocuments,
  missingFields = [],
  readOnly = false,
  title = "Documents",
  subtitle = "Upload clear photos of both required documents (JPG, PNG, or WEBP · max 5 MB each). PDFs are not accepted.",
}) {
  const [uploadingKey, setUploadingKey] = useState(null);
  const [cardErrors, setCardErrors] = useState({});
  const [refreshingKey, setRefreshingKey] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const inputRefs = useRef({});

  const canChange = !readOnly && documents?.canChange !== false;
  const missingSet = new Set(Array.isArray(missingFields) ? missingFields : []);

  const handleFileSelected = async (key, event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setCardErrors((prev) => ({ ...prev, [key]: "" }));

    if (!ALLOWED_TYPES.has(file.type)) {
      setCardErrors((prev) => ({
        ...prev,
        [key]: "Only JPG, PNG, or WEBP image files are allowed (no PDF).",
      }));
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setCardErrors((prev) => ({
        ...prev,
        [key]: "File size must be 5 MB or less.",
      }));
      return;
    }

    setUploadingKey(key);
    try {
      const response = await advocateProfileApi.uploadDocuments({ [key]: file });
      if (response?.documents) {
        onDocumentsUpdated?.(response.documents);
      } else {
        await onRefreshDocuments?.();
      }
    } catch (err) {
      const message =
        err?.status === 409
          ? err?.data?.message || "Documents can't be changed after approval."
          : err?.data?.message || err?.message || "Failed to upload document.";
      setCardErrors((prev) => ({ ...prev, [key]: message }));
      if (err?.status === 409) {
        await onRefreshDocuments?.();
      }
    } finally {
      setUploadingKey(null);
    }
  };

  const handleOpenPreview = async (field, doc) => {
    if (!doc?.uploaded) return;

    let targetDoc = doc;
    if (!doc.viewUrl || isUrlExpired(doc.viewUrlExpiresAt)) {
      if (onRefreshDocuments) {
        setRefreshingKey(field.key);
        try {
          const freshDocs = await onRefreshDocuments();
          if (freshDocs?.[field.key]) {
            targetDoc = freshDocs[field.key];
          }
        } finally {
          setRefreshingKey(null);
        }
      }
    }

    if (targetDoc?.viewUrl) {
      setPreviewDoc({
        title: field.label,
        imageUrl: targetDoc.viewUrl,
        uploadedAt: targetDoc.uploadedAt,
      });
    }
  };

  const handleImageError = async (key) => {
    if (!onRefreshDocuments || refreshingKey === key) return;
    setRefreshingKey(key);
    try {
      await onRefreshDocuments();
    } finally {
      setRefreshingKey(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <FiFileText className="text-amber-500 shrink-0" />
            <span>{title}</span>
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
              {subtitle}
            </p>
          )}
        </div>

        {!readOnly && documents?.canChange === false && (
          <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            <FiLock className="text-xs" />
            Documents can&apos;t be changed after approval.
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {DOCUMENT_FIELDS.map((field) => {
          const doc = documents?.[field.key] || { uploaded: false };
          const isUploaded = Boolean(doc.uploaded && doc.viewUrl);
          const isUploading = uploadingKey === field.key;
          const isMissing = missingSet.has(field.key) && !doc.uploaded;
          const errorMsg =
            cardErrors[field.key] || (isMissing ? field.missingText : "");

          return (
            <div
              key={field.key}
              className={`flex h-full flex-col rounded-2xl border p-4 transition-all ${
                errorMsg
                  ? "border-rose-300 bg-rose-50/40"
                  : isUploaded
                    ? "border-emerald-200 bg-emerald-50/20"
                    : "border-slate-200 bg-slate-50/60"
              }`}
            >
              <div className="flex flex-1 flex-col">
                <div className="flex items-start justify-between gap-2 sm:min-h-[3.25rem]">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900">
                      {field.label}
                      {!readOnly && canChange && (
                        <span className="ml-1 text-rose-500">*</span>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                      {field.helper}
                    </p>
                  </div>

                  {doc.uploaded && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                      <FiCheckCircle className="text-xs" />
                      Uploaded
                    </span>
                  )}
                </div>

                {/* Thumbnail or Empty Placeholder */}
                <div className="mt-3">
                  {isUploaded ? (
                    <button
                      type="button"
                      onClick={() => handleOpenPreview(field, doc)}
                      className="group relative block h-40 w-full overflow-hidden rounded-xl border border-slate-200 bg-white cursor-pointer"
                      title="Click to enlarge"
                    >
                      <img
                        src={doc.viewUrl}
                        alt={field.label}
                        onError={() => handleImageError(field.key)}
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-slate-900/0 text-white opacity-0 transition group-hover:bg-slate-900/40 group-hover:opacity-100">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900/85 px-3 py-1.5 text-xs font-bold">
                          <FiEye />
                          View
                        </span>
                      </span>
                    </button>
                  ) : (
                    <div className="flex h-36 w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white/80 text-center px-3">
                      {canChange ? (
                        <FiUploadCloud className="text-2xl text-slate-400" />
                      ) : (
                        <FiFileText className="text-2xl text-slate-300" />
                      )}
                      <p className="mt-1.5 text-xs font-semibold text-slate-500">
                        {canChange ? "No photo uploaded yet" : "Not uploaded"}
                      </p>
                    </div>
                  )}
                </div>

                {doc.uploaded && doc.uploadedAt && (
                  <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <FiCheckCircle className="shrink-0" />
                    Uploaded on {formatDocDate(doc.uploadedAt)}
                  </p>
                )}

                {errorMsg && (
                  <p className="mt-2.5 flex items-start gap-1.5 text-xs font-semibold text-rose-600">
                    <FiAlertCircle className="mt-0.5 shrink-0" />
                    <span>{errorMsg}</span>
                  </p>
                )}
              </div>

              {/* Action Buttons (only rendered when there is at least one button) */}
              {(isUploaded || canChange) && (
                <div className="mt-3 flex flex-wrap items-center gap-2 pt-1">
                {isUploaded && (
                  <button
                    type="button"
                    onClick={() => handleOpenPreview(field, doc)}
                    disabled={refreshingKey === field.key}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-100 cursor-pointer"
                  >
                    {refreshingKey === field.key ? (
                      <FiRefreshCw className="animate-spin" />
                    ) : (
                      <FiEye />
                    )}
                    <span>View</span>
                  </button>
                )}

                {canChange && (
                  <>
                    <input
                      ref={(el) => {
                        inputRefs.current[field.key] = el;
                      }}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handleFileSelected(field.key, e)}
                      className="hidden"
                    />

                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => inputRefs.current[field.key]?.click()}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold shadow-2xs transition cursor-pointer disabled:opacity-60 ${
                        doc.uploaded
                          ? "border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                          : "bg-amber-500 text-white hover:bg-amber-600"
                      }`}
                    >
                      {isUploading ? (
                        <>
                          <FiRefreshCw className="animate-spin" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <FiUploadCloud />
                          <span>{doc.uploaded ? "Replace" : "Upload Photo"}</span>
                        </>
                      )}
                    </button>
                  </>
                )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <DocumentLightboxModal
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title}
        imageUrl={previewDoc?.imageUrl}
        uploadedAt={previewDoc?.uploadedAt}
      />
    </div>
  );
}
