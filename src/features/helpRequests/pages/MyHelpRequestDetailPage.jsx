import React, { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  FiAlertCircle,
  FiArrowLeft,
  FiCheck,
  FiClock,
  FiCopy,
  FiMessageSquare,
} from "react-icons/fi";

import { useAuth } from "@features/auth";
import { buildAuthRedirectUrl } from "@/utils/redirectUtils";
import HelpRequestStatusBadge from "../components/HelpRequestStatusBadge";
import {
  formatHelpDate,
  getMyHelpRequestDetail,
  mapHelpRequestError,
} from "../services/helpRequestsApi";

export default function MyHelpRequestDetailPage({
  basePath = "/help-requests",
  embedded = false,
}) {
  const { referenceId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoggedIn, authLoading, token } = useAuth();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!authLoading && !isLoggedIn) {
      navigate(
        buildAuthRedirectUrl("/login", location.pathname + location.search),
        { replace: true },
      );
    }
  }, [authLoading, isLoggedIn, navigate, location.pathname, location.search]);

  const fetchDetail = useCallback(async () => {
    if (authLoading || !isLoggedIn || !referenceId) return;

    setLoading(true);
    setError("");

    try {
      const data = await getMyHelpRequestDetail(referenceId, {
        token: token || undefined,
      });
      setRequest(data?.request || null);
    } catch (err) {
      if (err?.status === 401) {
        navigate(
          buildAuthRedirectUrl("/login", location.pathname + location.search),
          { replace: true },
        );
        return;
      }
      setError(mapHelpRequestError(err));
      setRequest(null);
    } finally {
      setLoading(false);
    }
  }, [
    authLoading,
    isLoggedIn,
    referenceId,
    token,
    navigate,
    location.pathname,
    location.search,
  ]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const handleCopyReferenceId = async () => {
    const idToCopy = request?.referenceId || referenceId;
    if (!idToCopy) return;
    try {
      await navigator.clipboard.writeText(idToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may fail in restricted contexts
    }
  };

  const wrapperClass = embedded
    ? "w-full max-w-5xl mx-auto px-4 pb-16 pt-5 sm:px-6 sm:pt-6 lg:px-8 space-y-6"
    : "mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8 space-y-6";

  return (
    <div className={embedded ? "w-full" : "min-h-[calc(100vh-5rem)] bg-slate-50"}>
      <div className={wrapperClass}>
        <button
          type="button"
          onClick={() => navigate(basePath)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 cursor-pointer"
        >
          <FiArrowLeft className="text-sm" />
          <span>Back to My Help Requests</span>
        </button>

        {loading ? (
          <div className="space-y-4">
            <div className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            <div className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-white px-6 py-12 text-center shadow-xs">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
              <FiAlertCircle className="text-2xl" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">{error}</h2>
            <button
              type="button"
              onClick={() => navigate(basePath)}
              className="mt-4 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              Return to List
            </button>
          </div>
        ) : request ? (
          <>
            {/* ================= HEADER CARD ================= */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="font-mono text-xl sm:text-2xl font-extrabold text-slate-900">
                      {request.referenceId}
                    </h1>

                    <button
                      type="button"
                      onClick={handleCopyReferenceId}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <FiCheck className="text-emerald-600" />
                          <span className="text-emerald-600">Copied</span>
                        </>
                      ) : (
                        <>
                          <FiCopy />
                          <span>Copy</span>
                        </>
                      )}
                    </button>

                    <HelpRequestStatusBadge
                      status={request.status}
                      label={request.statusLabel}
                    />
                  </div>

                  <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <FiClock className="text-slate-400" />
                    Submitted on {formatHelpDate(request.submittedAt)}
                  </p>
                </div>
              </div>
            </div>

            {/* ================= YOUR CONCERN ================= */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                Your concern
              </h2>
              <p className="mt-3 whitespace-pre-line text-sm sm:text-base leading-relaxed text-slate-700">
                {request.concern}
              </p>
            </div>

            {/* ================= STATUS TIMELINE ================= */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-5">
                Status timeline
              </h2>

              <ol className="relative space-y-6 border-l-2 border-slate-200 ml-3 pl-6">
                {(Array.isArray(request.timeline) ? request.timeline : []).map(
                  (step, idx) => {
                    const reached = Boolean(step.reached);
                    return (
                      <li key={step.status || idx} className="relative">
                        <span
                          className={`absolute -left-[33px] top-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                            reached
                              ? "border-emerald-500 bg-emerald-500 text-white"
                              : "border-slate-300 bg-white text-slate-300"
                          }`}
                        >
                          {reached && <FiCheck className="text-[11px] stroke-[3]" />}
                        </span>

                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                          <span
                            className={`text-sm font-bold ${
                              reached ? "text-slate-900" : "text-slate-400"
                            }`}
                          >
                            {step.label}
                          </span>

                          {reached && step.at && (
                            <span className="text-xs font-medium text-slate-500">
                              {formatHelpDate(step.at)}
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  },
                )}
              </ol>
            </div>

            {/* ================= RESPONSE FROM VAKEELSETU SUPPORT ================= */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
              <div className="flex items-center gap-2 mb-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-100">
                  <FiMessageSquare className="text-base" />
                </div>
                <h2 className="text-base font-bold text-slate-900">
                  Response from VakeelSetu Support
                </h2>
              </div>

              {request.response ? (
                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 space-y-2">
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800">
                    {request.response.message}
                  </p>
                  {request.response.respondedAt && (
                    <p className="text-xs font-medium text-slate-500">
                      Replied on {formatHelpDate(request.response.respondedAt)}
                    </p>
                  )}
                </div>
              ) : (
                <p className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-500">
                  Our team hasn&apos;t replied yet.
                </p>
              )}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
