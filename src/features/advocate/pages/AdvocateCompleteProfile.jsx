import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "@shared/services/apiClient";

import { useAuth } from "../../auth";
import {
  markAdvocateProfileSynced,
  patchAdvocateProfile,
  uploadAdvocateProfilePhoto,
  validateAdvocatePhoto,
} from "../index";
import { advocateProfileApi } from "../services/advocateProfileApi";
import AdvocateDocumentsSection from "../components/documents/AdvocateDocumentsSection";
import AdvocateTestNoticeModal from "../components/AdvocateProfile/modals/AdvocateTestNoticeModal";
import { getMediumImageUrl } from "@shared/utils/imageUtils";

import {
  getAdvocateProfileCompletion,
  isAdvocateProfileComplete,
  normalizeAdvocate,
} from "@/utils/advocateProfile";

import {
  ABOUT_MAX_WORDS,
  ABOUT_MIN_WORDS,
  buildAdvocateProfilePatch,
  buildFormStateFromAdvocate,
  countWords,
  getOfficeVisitDurationOptions,
  mapServerFieldErrors,
  sameTag,
  validateAdvocateProfileForm,
} from "@/utils/advocateProfileFormUtils";
import { formatDurationHuman } from "@/shared/utils/formatDuration";

/* =========================================================================
   ADVOCATE COMPLETE PROFILE

   This page uses the advocate already synced into auth/Redux by the
   AdvocateProfileGuard.

   PATCH /advocate/profile sends only changed fields.
   ========================================================================= */

/* -------------------------------------------------------------------------
   FIELD
------------------------------------------------------------------------- */

function Field({
  label,
  required,
  error,
  hint,
  children,
}) {
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <label className="text-sm font-bold text-slate-800">
          {label}

          {required && (
            <span className="ml-1 text-amber-600">
              *
            </span>
          )}
        </label>

        {hint && (
          <span className="text-xs font-medium text-slate-400">
            {hint}
          </span>
        )}
      </div>

      {children}

      {error && (
        <p className="mt-1.5 text-xs font-semibold text-red-500">
          {error}
        </p>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------
   COMMON INPUT CLASS
------------------------------------------------------------------------- */

const inputClass = (hasError) =>
  [
    "w-full rounded-xl border bg-white px-4 py-3 text-sm font-medium text-slate-900",
    "outline-none transition-all placeholder:text-slate-400",
    "focus:bg-white focus:outline-none focus-visible:outline-none focus:ring-2",
    hasError
      ? "border-red-300 focus:border-red-400 focus:ring-red-500/10"
      : "border-slate-200 focus:border-amber-500 focus:ring-amber-500/10",
  ].join(" ");

/* -------------------------------------------------------------------------
   TAG HELPERS
------------------------------------------------------------------------- */

const getTagOptions = (value) => {
  if (Array.isArray(value)) {
    return value
      .map((item) =>
        String(item).trim(),
      )
      .filter(Boolean);
  }

  return String(value || "")
    .split(",")
    .map((item) =>
      item.trim(),
    )
    .filter(Boolean);
};

/* -------------------------------------------------------------------------
   TAG INPUT

   Dropdown with Add Custom tags.
------------------------------------------------------------------------- */

const DEFAULT_PRACTICE_AREAS = [
  "Criminal Law",
  "Civil Law",
  "Family Law",
  "Constitutional Law",
  "Corporate Law",
  "Taxation Law",
  "Property / Real Estate",
  "Labor & Employment",
  "Cyber Law",
  "Intellectual Property (IPR)",
  "Banking & Finance",
  "Consumer Protection",
  "Environmental Law",
  "Immigration Law",
  "Arbitration & Dispute Resolution",
  "Education Law",
];

const DEFAULT_COURTS = [
  "Supreme Court of India",
  "Delhi High Court",
  "Bombay High Court",
  "Calcutta High Court",
  "Madras High Court",
  "Allahabad High Court",
  "Punjab & Haryana High Court",
  "Karnataka High Court",
  "District & Sessions Court",
  "Family Court",
  "Consumer Disputes Redressal Commission",
  "National Company Law Tribunal (NCLT)",
  "Debt Recovery Tribunal (DRT)",
  "Central Administrative Tribunal (CAT)",
  "Labour Court / Industrial Tribunal",
];

function DropdownTagSelect({
  value = [],
  onChange,
  options = [],
  placeholder = "Select an option...",
  customPlaceholder = "Add custom...",
  error,
}) {
  const [customDraft, setCustomDraft] = useState("");

  const tags = Array.isArray(value) ? value : getTagOptions(value);

  const add = (entry) => {
    const trimmed = entry.trim();
    if (!trimmed) return;
    const exists = tags.some((item) => sameTag(item, trimmed));
    if (!exists) {
      onChange([...tags, trimmed]);
    }
  };

  const remove = (entry) => {
    onChange(tags.filter((item) => !sameTag(item, entry)));
  };

  const handleAddCustom = () => {
    if (!customDraft.trim()) return;
    add(customDraft);
    setCustomDraft("");
  };

  const availableOptions = options.filter(
    (opt) => !tags.some((tag) => sameTag(tag, opt)),
  );

  return (
    <div className="space-y-2.5">
      {/* Selected Chips */}
      {tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
          {tags.map((entry) => (
            <span
              key={entry}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 shadow-2xs"
            >
              <span>{entry}</span>
              <button
                type="button"
                aria-label={`Remove ${entry}`}
                onClick={() => remove(entry)}
                className="flex items-center justify-center text-amber-600 transition-colors hover:text-amber-900 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[15px]">close</span>
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Dropdown + Add Custom Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1">
          <select
            value=""
            onChange={(e) => {
              if (e.target.value) {
                add(e.target.value);
              }
            }}
            className={`${inputClass(Boolean(error))} appearance-none pr-10`}
          >
            <option value="">{placeholder}</option>
            {availableOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          <span className="material-symbols-outlined pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[19px] text-slate-400">
            expand_more
          </span>
        </div>

        <div className="flex items-center gap-2 sm:w-72">
          <input
            type="text"
            value={customDraft}
            placeholder={customPlaceholder}
            onChange={(e) => setCustomDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddCustom();
              }
            }}
            className={inputClass(Boolean(error))}
          />
          <button
            type="button"
            onClick={handleAddCustom}
            disabled={!customDraft.trim()}
            className="shrink-0 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer"
          >
            Add custom
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------
   READ ONLY ROW
------------------------------------------------------------------------- */

function ReadOnlyRow({
  label,
  value,
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 py-3 last:border-b-0">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </span>

      <span className="text-right text-sm font-semibold text-slate-800">
        {value || "—"}
      </span>
    </div>
  );
}

/* -------------------------------------------------------------------------
   CARD
------------------------------------------------------------------------- */

function Card({
  title,
  description,
  children,
}) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6 border-b border-slate-100 pb-4">
        <h2 className="text-lg font-bold text-slate-950">
          {title}
        </h2>

        {description && (
          <p className="mt-1 text-sm text-slate-500">
            {description}
          </p>
        )}
      </div>

      <div className="space-y-7">
        {children}
      </div>
    </section>
  );
}

/* =========================================================================
   COMPONENT
============================================================================ */

export default function AdvocateCompleteProfile() {
  const navigate = useNavigate();

  const {
    user,
    updateProfile,
  } = useAuth();

  /*
   * Snapshot used as PATCH diff baseline.
   */
  const originalRef =
    useRef(user);

  const [form, setForm] =
    useState(() =>
      buildFormStateFromAdvocate(
        user,
      ),
    );

  const [errors, setErrors] =
    useState({});

  const [
    submitError,
    setSubmitError,
  ] = useState(null);

  const [
    isSubmitting,
    setIsSubmitting,
  ] = useState(false);

  const [
    photoUploading,
    setPhotoUploading,
  ] = useState(false);

  const [photoError, setPhotoError] = useState("");

  const fileInputRef = useRef(null);

  const [availablePracticeAreas, setAvailablePracticeAreas] = useState(DEFAULT_PRACTICE_AREAS);
  const [availableCourts, setAvailableCourts] = useState(DEFAULT_COURTS);

  // Approval Status & Qualification Test Modal
  const [approvalStatus, setApprovalStatus] = useState("NOT_SUBMITTED");
  const [testNoticeData, setTestNoticeData] = useState(null);
  const [documents, setDocuments] = useState(user?.documents || null);
  const [missingDocFields, setMissingDocFields] = useState([]);
  const documentsSectionRef = useRef(null);

  const refreshDocuments = useCallback(async () => {
    try {
      const res = await advocateProfileApi.getProfile();
      const freshDocs = res?.documents || res?.advocate?.documents || null;
      if (freshDocs) {
        setDocuments(freshDocs);
      }
      return freshDocs;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await advocateProfileApi.getProfile();
        const freshDocs = res?.documents || res?.advocate?.documents || null;
        if (active && freshDocs) {
          setDocuments(freshDocs);
        }
      } catch {
        // Fallback
      }

      try {
        const res = await apiRequest("/advocate/profile/approval-status");
        if (active && res?.status) {
          setApprovalStatus(res.status);
        }
      } catch {
        // Fallback default NOT_SUBMITTED
      }

      try {
        const res = await apiRequest("/practice-areas");
        const list = Array.isArray(res?.practiceAreas) ? res.practiceAreas : [];
        const names = list
          .map((item) => (typeof item === "string" ? item : item?.name || item?.id))
          .filter(Boolean);
        if (active && names.length > 0) {
          setAvailablePracticeAreas(names);
        }
      } catch {
        // Fallback default list remains
      }

      try {
        const res = await apiRequest("/courts");
        const list = Array.isArray(res?.courts) ? res.courts : [];
        const names = list
          .map((item) => (typeof item === "string" ? item : item?.name || item?.id))
          .filter(Boolean);
        if (active && names.length > 0) {
          setAvailableCourts(names);
        }
      } catch {
        // Fallback default list remains
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  /* -----------------------------------------------------------------------
     FORM DERIVED VALUES
  ----------------------------------------------------------------------- */

  const practiceAreaOptions =
    getTagOptions(
      form.practiceAreas,
    );

  const courtOptions =
    getTagOptions(
      form.courtPractice,
    );

  const aboutWordCount =
    countWords(
      form.about,
    );

  const isAboutInvalid =
    aboutWordCount <
    ABOUT_MIN_WORDS ||
    aboutWordCount >
    ABOUT_MAX_WORDS;

  /* -----------------------------------------------------------------------
     SET FIELD
  ----------------------------------------------------------------------- */

  const setField = useCallback(
    (field, value) => {
      setForm(
        (previous) => ({
          ...previous,
          [field]: value,
        }),
      );

      setErrors(
        (previous) => {
          if (
            !previous[field]
          ) {
            return previous;
          }

          const next = {
            ...previous,
          };

          delete next[field];

          return next;
        },
      );
    },
    [],
  );

  /* -----------------------------------------------------------------------
     COMPLETION
  ----------------------------------------------------------------------- */

  const completion = useMemo(
    () =>
      getAdvocateProfileCompletion({
        ...user,
        ...form,
      }),
    [user, form],
  );

  /* -----------------------------------------------------------------------
     PHOTO
  ----------------------------------------------------------------------- */

  const handlePhotoSelect =
    async (event) => {
      const file =
        event.target.files?.[0];

      event.target.value = "";

      if (!file) {
        return;
      }

      const validationError =
        validateAdvocatePhoto(
          file,
        );

      setPhotoError(
        validationError,
      );

      if (validationError) {
        return;
      }

      setPhotoUploading(true);

      try {
        const {
          advocate,
        } =
          await uploadAdvocateProfilePhoto(
            file,
          );

        if (advocate) {
          const normalized =
            normalizeAdvocate(
              advocate,
            );

          originalRef.current =
            normalized;

          updateProfile(
            normalized,
          );

          markAdvocateProfileSynced();
        }
      } catch (error) {
        setPhotoError(
          error?.message ||
          "We couldn't upload your photo.",
        );
      } finally {
        setPhotoUploading(
          false,
        );
      }
    };

  /* -----------------------------------------------------------------------
     SUBMIT
  ----------------------------------------------------------------------- */

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const validationErrors =
      validateAdvocateProfileForm(form);

    setErrors(validationErrors);
    setSubmitError(null);

    if (
      Object.keys(validationErrors).length > 0
    ) {
      return;
    }

    const payload =
      buildAdvocateProfilePatch(
        form,
        originalRef.current,
      );

    /* Nothing changed, but current form is complete */
    if (
      Object.keys(payload).length === 0
    ) {
      if (
        isAdvocateProfileComplete({
          ...user,
          ...form,
        })
      ) {
        setIsSubmitting(true);
        try {
          const submitRes = await advocateProfileApi.submitForApproval();
          if (submitRes?.test?.required) {
            setTestNoticeData(submitRes.test);
            setApprovalStatus("PENDING");
            return;
          }
        } catch (submitErr) {
          console.error("SUBMIT FOR APPROVAL ERROR:", submitErr);
          const serverMissing = Array.isArray(submitErr?.data?.missingFields)
            ? submitErr.data.missingFields
            : [];
          const docMissing = serverMissing.filter(
            (f) => f === "barCouncilIdCard" || f === "enrollmentCertificate",
          );
          if (docMissing.length > 0) {
            setMissingDocFields(docMissing);
            documentsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
          }
          const missing = serverMissing.length > 0
            ? ` (Missing: ${serverMissing.join(", ")})`
            : "";
          setSubmitError(
            (submitErr?.data?.message || submitErr?.message || "Failed to submit profile for approval.") + missing,
          );
          return;
        } finally {
          setIsSubmitting(false);
        }

        navigate(
          "/advocate/dashboard",
          { replace: true },
        );

        return;
      }

      setSubmitError(
        "Some required details are still missing. Please review the highlighted sections.",
      );

      return;
    }

    setIsSubmitting(true);

    try {
      const advocate =
        await patchAdvocateProfile(
          payload,
        );

      /*
       * IMPORTANT:
       * Do not validate only the PATCH response.
       *
       * Some APIs return only changed fields.
       * Merge:
       * old user + current form + backend response
       */
      const normalized =
        normalizeAdvocate({
          ...user,
          ...form,
          ...(advocate || {}),
        });

      originalRef.current =
        normalized;

      updateProfile(
        normalized,
      );

      markAdvocateProfileSynced();

      if (
        isAdvocateProfileComplete(
          normalized,
        )
      ) {
        try {
          const submitRes = await advocateProfileApi.submitForApproval();
          if (submitRes?.test?.required) {
            setTestNoticeData(submitRes.test);
            setApprovalStatus("PENDING");
            return;
          }
        } catch (submitErr) {
          console.error("SUBMIT FOR APPROVAL ERROR:", submitErr);
          const serverMissing = Array.isArray(submitErr?.data?.missingFields)
            ? submitErr.data.missingFields
            : [];
          const docMissing = serverMissing.filter(
            (f) => f === "barCouncilIdCard" || f === "enrollmentCertificate",
          );
          if (docMissing.length > 0) {
            setMissingDocFields(docMissing);
            documentsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
          }
          const missing = serverMissing.length > 0
            ? ` (Missing: ${serverMissing.join(", ")})`
            : "";
          setSubmitError(
            (submitErr?.data?.message || submitErr?.message || "Failed to submit profile for approval.") + missing,
          );
          return;
        }

        navigate(
          "/advocate/dashboard",
          { replace: true },
        );

        return;
      }

      setSubmitError(
        "Some required details are still missing. Please review the highlighted sections.",
      );
    } catch (error) {
      console.error(
        "PROFILE SAVE ERROR:",
        error,
      );

      const fieldErrors =
        mapServerFieldErrors(
          error?.data,
        );

      if (
        Object.keys(fieldErrors).length > 0
      ) {
        setErrors((prev) => ({
          ...prev,
          ...fieldErrors,
        }));
      }

      const missing = Array.isArray(error?.data?.missingFields) && error.data.missingFields.length > 0
        ? ` (Missing: ${error.data.missingFields.join(", ")})`
        : "";

      setSubmitError(
        (error?.message || "We couldn't save your profile. Please try again.") + missing,
      );
    } finally {
      setIsSubmitting(false);
    }
  };
  /* =========================================================================
     JSX
  ========================================================================= */

  return (
    <div className="min-h-screen bg-[#f6f8fb] pb-24">
      <meta
        name="robots"
        content="noindex,nofollow"
      />

      <div className="mx-auto max-w-4xl px-4 pt-10 sm:px-6 lg:px-8">
        {/* ---------------- HEADER ---------------- */}

        <header className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-600">
            One last step
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Complete your advocate profile
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Your account is created. Add the professional details clients see
            before your dashboard unlocks.
          </p>
        </header>

        {/* ---------------- PROGRESS ---------------- */}

        <div className="mb-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-3 flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-slate-900">
                Profile completion
              </p>

              <p className="mt-0.5 text-xs text-slate-500">
                {completion.completed} of{" "}
                {completion.total} required
                details added
              </p>
            </div>

            <span className="text-2xl font-bold text-slate-950">
              {completion.percentage}%
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500 transition-all duration-500"
              style={{
                width: `${completion.percentage}%`,
              }}
            />
          </div>
        </div>

        {/* ---------------- SUBMIT ERROR ---------------- */}

        {submitError && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4">
            <p className="text-sm font-semibold text-red-700">
              {submitError}
            </p>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-6"
        >
          {/* =============================================================
              ACCOUNT DETAILS
          ============================================================= */}

          <Card
            title="Account details"
            description="Collected during registration. Contact support to change these."
          >
            <div className="flex items-center gap-5">
              <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                {user?.mediumPhotoUrl || user?.smallPhotoUrl || user?.profilePhotoUrl ? (
                  <img
                    src={
                      getMediumImageUrl(user?.mediumPhotoUrl || user?.smallPhotoUrl || user?.profilePhotoUrl) || "/default-avatar.png"
                    }
                    alt={
                      user?.fullName ||
                      "Advocate"
                    }
                    className="size-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                      const fallback = e.currentTarget.nextElementSibling;
                      if (fallback) fallback.style.display = "flex";
                    }}
                  />
                ) : null}
                <div
                  style={{
                    display: (user?.mediumPhotoUrl || user?.smallPhotoUrl || user?.profilePhotoUrl)
                      ? "none"
                      : "flex",
                  }}
                  className="size-full items-center justify-center"
                >
                  <span className="material-symbols-outlined text-3xl text-slate-300">
                    account_circle
                  </span>
                </div>
              </div>

              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() =>
                    fileInputRef.current?.click()
                  }
                  disabled={
                    photoUploading
                  }
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 outline-none transition-colors hover:bg-slate-50 focus:outline-none focus-visible:outline-none disabled:opacity-60"
                >
                  {photoUploading
                    ? "Uploading..."
                    : "Change photo"}
                </button>

                <p className="mt-2 text-xs text-slate-400">
                  JPG, PNG or WEBP.
                  Max 5MB.
                </p>

                {photoError && (
                  <p className="mt-1.5 text-xs font-medium text-red-500">
                    {photoError}
                  </p>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                className="hidden"
                onChange={
                  handlePhotoSelect
                }
              />
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50/60 px-5 py-1">
              <ReadOnlyRow
                label="Full name"
                value={
                  user?.fullName
                }
              />

              <ReadOnlyRow
                label="Email"
                value={user?.email}
              />

              <ReadOnlyRow
                label="Phone"
                value={user?.phone}
              />

              <ReadOnlyRow
                label="Gender"
                value={user?.gender}
              />

              <ReadOnlyRow
                label="Bar Council ID"
                value={
                  user?.barCouncilId
                }
              />

              <ReadOnlyRow
                label="Languages"
                value={
                  <span className="notranslate" translate="no">
                    {(user?.languagesSpoken || [])
                      .filter((l) => Boolean(l) && l.toLowerCase() !== "no")
                      .map((l) => l.charAt(0).toUpperCase() + l.slice(1))
                      .join(", ") || "—"}
                  </span>
                }
              />

              <ReadOnlyRow
                label="Location"
                value={[
                  user?.city,
                  user?.state,
                ]
                  .filter(Boolean)
                  .join(", ")}
              />
            </div>
          </Card>

          {/* =============================================================
              PROFESSIONAL BACKGROUND
          ============================================================= */}

          <Card
            title="Professional background"
            description="Your experience and areas of practice."
          >
            {/* YEARS + CASES */}

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field
                label="Years of experience"
                required
                error={
                  errors.experienceYears
                }
              >
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={
                    form.experienceYears
                  }
                  onChange={(event) =>
                    setField(
                      "experienceYears",
                      event.target.value,
                    )
                  }
                  placeholder="e.g. 5"
                  className={inputClass(
                    Boolean(
                      errors.experienceYears,
                    ),
                  )}
                />
              </Field>

              <Field
                label="Cases Handled"
                required
                error={
                  errors.casesHandled
                }
              >
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={
                    form.casesHandled
                  }
                  onChange={(event) =>
                    setField(
                      "casesHandled",
                      event.target.value,
                    )
                  }
                  placeholder="e.g. 120"
                  className={inputClass(
                    Boolean(
                      errors.casesHandled,
                    ),
                  )}
                />
              </Field>
            </div>

            {/* PRACTICE AREAS */}

            <Field
              label="Practice areas"
              required
              error={
                errors.practiceAreas
              }
              hint="Select from dropdown or add custom practice area"
            >
              <DropdownTagSelect
                value={
                  form.practiceAreas
                }
                options={availablePracticeAreas}
                placeholder="Select a practice area..."
                customPlaceholder="Add custom practice area..."
                error={
                  errors.practiceAreas
                }
                onChange={(value) => {
                  setField(
                    "practiceAreas",
                    value,
                  );

                  /*
                   * If currently-selected best area has
                   * been removed, clear the selection.
                   */
                  if (
                    form.bestPracticeArea &&
                    !value.some(
                      (area) =>
                        sameTag(
                          area,
                          form.bestPracticeArea,
                        ),
                    )
                  ) {
                    setField(
                      "bestPracticeArea",
                      "",
                    );
                  }
                }}
              />
            </Field>

            {/* BEST PRACTICE AREA */}

            <Field
              label="Best Practice area"
              required
              error={
                errors.bestPracticeArea
              }
              hint="Select one from your practice areas"
            >
              <div className="relative">
                <select
                  value={
                    form.bestPracticeArea ||
                    ""
                  }
                  onChange={(event) =>
                    setField(
                      "bestPracticeArea",
                      event.target.value,
                    )
                  }
                  disabled={
                    practiceAreaOptions.length ===
                    0
                  }
                  className={`${inputClass(
                    Boolean(
                      errors.bestPracticeArea,
                    ),
                  )} appearance-none pr-11 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400`}
                >
                  <option value="">
                    {practiceAreaOptions.length >
                      0
                      ? "Select from practice areas"
                      : "Add practice areas first"}
                  </option>

                  {practiceAreaOptions.map(
                    (area) => (
                      <option
                        key={area}
                        value={area}
                      >
                        {area}
                      </option>
                    ),
                  )}
                </select>

                <span className="material-symbols-outlined pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[19px] text-slate-400">
                  expand_more
                </span>
              </div>
            </Field>

            {/* COURTS */}

            <Field
              label="Courts practised"
              required
              error={
                errors.courtPractice
              }
              hint="Select from dropdown or add custom court"
            >
              <DropdownTagSelect
                value={
                  form.courtPractice
                }
                options={availableCourts}
                placeholder="Select a court..."
                customPlaceholder="Add custom court..."
                error={
                  errors.courtPractice
                }
                onChange={(value) => {
                  setField(
                    "courtPractice",
                    value,
                  );

                  /*
                   * If currently-selected best court has
                   * been removed, clear the selection.
                   */
                  if (
                    form.topCourtPractised &&
                    !value.some(
                      (court) =>
                        sameTag(
                          court,
                          form.topCourtPractised,
                        ),
                    )
                  ) {
                    setField(
                      "topCourtPractised",
                      "",
                    );
                  }
                }}
              />
            </Field>

            {/* BEST COURT */}

            <Field
              label="Best Courts practised"
              required
              error={
                errors.topCourtPractised
              }
              hint="Select one from courts practised in"
            >
              <div className="relative">
                <select
                  value={
                    form.topCourtPractised ||
                    ""
                  }
                  onChange={(event) =>
                    setField(
                      "topCourtPractised",
                      event.target.value,
                    )
                  }
                  disabled={
                    courtOptions.length ===
                    0
                  }
                  className={`${inputClass(
                    Boolean(
                      errors.topCourtPractised,
                    ),
                  )} appearance-none pr-11 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400`}
                >
                  <option value="">
                    {courtOptions.length >
                      0
                      ? "Select from courts practised in"
                      : "Add courts practised first"}
                  </option>

                  {courtOptions.map(
                    (court) => (
                      <option
                        key={court}
                        value={court}
                      >
                        {court}
                      </option>
                    ),
                  )}
                </select>

                <span className="material-symbols-outlined pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[19px] text-slate-400">
                  expand_more
                </span>
              </div>
            </Field>

            {/* PROFESSIONAL BIO */}

            <Field
              label="Professional bio"
              required
              error={errors.about}
              hint={`Minimum ${ABOUT_MIN_WORDS} words, maximum ${ABOUT_MAX_WORDS} words`}
            >
              <textarea
                rows={7}
                value={
                  form.about
                }
                onChange={(event) =>
                  setField(
                    "about",
                    event.target.value,
                  )
                }
                placeholder="Describe your legal experience, areas of expertise, professional achievements and approach towards clients..."
                className={`${inputClass(
                  Boolean(
                    errors.about ||
                    isAboutInvalid,
                  ),
                )} min-h-[170px] resize-y leading-6`}
              />

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <p
                  className={`text-xs font-bold ${isAboutInvalid
                      ? "text-red-600"
                      : "text-emerald-600"
                    }`}
                >
                  {aboutWordCount}/
                  {ABOUT_MAX_WORDS}{" "}
                  words
                </p>

                <div
                  className={`flex items-center gap-1.5 text-xs font-semibold ${isAboutInvalid
                      ? "text-red-600"
                      : "text-emerald-600"
                    }`}
                >
                  {!isAboutInvalid && (
                    <span className="material-symbols-outlined text-[17px]">
                      check_circle
                    </span>
                  )}

                  <span>
                    {aboutWordCount <
                      ABOUT_MIN_WORDS
                      ? `${ABOUT_MIN_WORDS -
                      aboutWordCount
                      } more word${ABOUT_MIN_WORDS -
                        aboutWordCount ===
                        1
                        ? ""
                        : "s"
                      } required`
                      : aboutWordCount >
                        ABOUT_MAX_WORDS
                        ? `${aboutWordCount -
                        ABOUT_MAX_WORDS
                        } word${aboutWordCount -
                          ABOUT_MAX_WORDS ===
                          1
                          ? ""
                          : "s"
                        } over the limit`
                        : "Word count is valid"}
                  </span>
                </div>
              </div>
            </Field>
          </Card>



          {/* =============================================================
              PRICING
          ============================================================= */}

          <Card
            title="Consultation pricing"
            description="Set a fee for each consultation mode you offer (leave empty if not offered)."
          >
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <Field
                label={
                  String(form.voiceCallPricePer15Min ?? "").trim()
                    ? `Voice Call — ₹${String(form.voiceCallPricePer15Min).trim()} / 15 minutes`
                    : "Voice Call (₹ / 15 minutes)"
                }
                error={errors.voiceCallPricePer15Min}
              >
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={form.voiceCallPricePer15Min ?? ""}
                  onChange={(event) =>
                    setField(
                      "voiceCallPricePer15Min",
                      event.target.value,
                    )
                  }
                  placeholder="500"
                  className={inputClass(
                    Boolean(errors.voiceCallPricePer15Min),
                  )}
                />
              </Field>

              <Field
                label={
                  String(form.videoCallPricePer15Min ?? "").trim()
                    ? `Video Call — ₹${String(form.videoCallPricePer15Min).trim()} / 15 minutes`
                    : "Video Call (₹ / 15 minutes)"
                }
                error={errors.videoCallPricePer15Min}
              >
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={form.videoCallPricePer15Min ?? ""}
                  onChange={(event) =>
                    setField(
                      "videoCallPricePer15Min",
                      event.target.value,
                    )
                  }
                  placeholder="800"
                  className={inputClass(
                    Boolean(errors.videoCallPricePer15Min),
                  )}
                />
              </Field>

              <Field
                label={
                  String(form.offlineVisitingFee ?? "").trim()
                    ? `Office Visit — ₹${String(form.offlineVisitingFee).trim()}${
                        formatDurationHuman(form.officeVisitDurationMinutes || 60)
                          ? ` / ${formatDurationHuman(form.officeVisitDurationMinutes || 60)}`
                          : ""
                      }`
                    : "Office Visit (₹)"
                }
                error={errors.offlineVisitingFee}
              >
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={form.offlineVisitingFee ?? ""}
                  onChange={(event) =>
                    setField(
                      "offlineVisitingFee",
                      event.target.value,
                    )
                  }
                  placeholder="1000 rupees"
                  className={inputClass(
                    Boolean(errors.offlineVisitingFee),
                  )}
                />
              </Field>

              <Field
                label="Office Consultation Duration"
                error={errors.officeVisitDurationMinutes}
                hint="Minimum 30 min, in 15-min steps"
              >
                <select
                  value={
                    form.officeVisitDurationMinutes !== null &&
                    form.officeVisitDurationMinutes !== undefined
                      ? String(form.officeVisitDurationMinutes)
                      : ""
                  }
                  onChange={(event) =>
                    setField(
                      "officeVisitDurationMinutes",
                      event.target.value,
                    )
                  }
                  className={inputClass(
                    Boolean(errors.officeVisitDurationMinutes),
                  )}
                >
                  <option value="">Select duration</option>
                  {getOfficeVisitDurationOptions(
                    form.officeVisitDurationMinutes,
                  ).map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </Card>

          {/* =============================================================
              DOCUMENTS
          ============================================================= */}

          <div
            ref={documentsSectionRef}
            className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8"
          >
            <AdvocateDocumentsSection
              documents={documents}
              onDocumentsUpdated={(nextDocs) => {
                setDocuments(nextDocs);
                setMissingDocFields((prev) =>
                  prev.filter((f) => !nextDocs?.[f]?.uploaded),
                );
              }}
              onRefreshDocuments={refreshDocuments}
              missingFields={missingDocFields}
            />
          </div>

          {/* =============================================================
              SUBMIT
          ============================================================= */}

          <div className="sticky bottom-4 rounded-3xl border border-slate-200 bg-white/95 p-5 shadow-lg backdrop-blur">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-0.5">
                <p className="text-sm text-slate-500">
                  {approvalStatus === "PENDING"
                    ? "Your profile has been submitted and is under review."
                    : completion.percentage === 100
                    ? "Everything looks good."
                    : `${
                        completion.total - completion.completed
                      } required detail${
                        completion.total - completion.completed === 1 ? "" : "s"
                      } remaining.`}
                </p>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || approvalStatus === "PENDING"}
                className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-7 py-3 text-sm font-bold text-white outline-none shadow-sm transition-all hover:bg-amber-600 focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/20 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    Submitting...
                  </>
                ) : approvalStatus === "PENDING" ? (
                  <>
                    <span className="material-symbols-outlined text-[18px]">
                      pending
                    </span>
                    Under Review
                  </>
                ) : (
                  <>
                    Submit for Approval

                    <span className="material-symbols-outlined text-[18px]">
                      arrow_forward
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Qualification Test Notice Modal */}
      <AdvocateTestNoticeModal
        isOpen={Boolean(testNoticeData)}
        testData={testNoticeData}
        onClose={() => {
          setTestNoticeData(null);
          navigate("/advocate/dashboard", { replace: true });
        }}
      />
    </div>
  );
}