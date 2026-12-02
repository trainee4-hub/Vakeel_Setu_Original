import React from "react";
import { useNavigate } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";
import HelpForm from "@features/marketing/components/HelpForm";

export default function AdvocateNewHelpRequestPage({
  backPath = "/advocate/help-requests",
}) {
  const navigate = useNavigate();

  return (
    <div className="w-full max-w-6xl mx-auto px-4 pb-16 pt-5 sm:px-6 sm:pt-6 lg:px-8 space-y-4">
      <button
        type="button"
        onClick={() => navigate(backPath)}
        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 cursor-pointer"
      >
        <FiArrowLeft className="text-sm" />
        <span>Back to My Help Requests</span>
      </button>

      <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 sm:px-8 shadow-xs">
        <HelpForm />
      </div>
    </div>
  );
}
