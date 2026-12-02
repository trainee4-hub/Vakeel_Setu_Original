import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

// Keep Framer Motion recognized by ESLint configurations without JSX usage tracking.
void motion;
import {
  AlertCircle,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Clock3,
  Edit3,
  ExternalLink,
  Eye,
  Gavel,
  Globe2,
  IndianRupee,
  Languages,
  MapPin,
  Phone,
  RefreshCw,
  Scale,
  ShieldCheck,
  Star,
  Trophy,
  UserRound,
  Video,
  X,
} from "lucide-react";

import {
  advocateProfileApi,
  getAdvocateVerificationStatus,
} from "../index";
import OfficeLocationPicker from "../components/office/OfficeLocationPicker";
import AdvocateCredentialsCard from "../components/AdvocateProfile/sidebar/AdvocateCredentialsCard";
import AdvocateTestNoticeModal from "../components/AdvocateProfile/modals/AdvocateTestNoticeModal";
import AdvocateDocumentsSection from "../components/documents/AdvocateDocumentsSection";
import { getMediumImageUrl } from "@shared/utils/imageUtils";

/* =========================================================================
   HELPERS
============================================================================ */

const cleanText = (value) => {
  if (
    value === null ||
    value === undefined
  ) {
    return "";
  }

  return String(value).trim();
};

const getName = (advocate) =>
  cleanText(
    advocate?.fullName,
  ) ||
  cleanText(
    advocate?.name,
  ) ||
  "Advocate";

const getInitials = (
  name,
) => {
  const parts = cleanText(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (!parts.length) {
    return "AD";
  }

  return parts
    .map(
      (part) => part[0],
    )
    .join("")
    .toUpperCase();
};

const getList = (value) =>
  Array.isArray(value)
    ? value
      .map(cleanText)
      .filter((item) => Boolean(item) && item.toLowerCase() !== "no")
      .map((item) => item.charAt(0).toUpperCase() + item.slice(1))
    : [];

const _formatMoney = (
  value,
) => {
  const number =
    Number(value);

  if (
    !Number.isFinite(
      number,
    )
  ) {
    return "₹0";
  }

  return new Intl.NumberFormat(
    "en-IN",
    {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    },
  ).format(number);
};

const getLocation = (
  advocate,
) =>
  [
    advocate?.city,
    advocate?.state,
    advocate?.country,
  ]
    .map(cleanText)
    .filter(Boolean)
    .join(", ") ||
  "Location not added";

function extractChangedFieldKeys(profileChange) {
  if (!profileChange || typeof profileChange !== "object") return [];

  const source =
    profileChange.changes ||
    profileChange.requestedChanges ||
    profileChange.requested ||
    profileChange.changedFields ||
    profileChange.requestedFields ||
    profileChange.fields;

  if (!source) return [];

  const rawKeys = [];

  if (Array.isArray(source)) {
    source.forEach((item) => {
      if (typeof item === "string" && isNaN(item)) {
        rawKeys.push(item);
      } else if (item && typeof item === "object") {
        const fieldName =
          item.field ||
          item.key ||
          item.name ||
          item.fieldName ||
          item.fieldKey ||
          item.property;
        if (fieldName && isNaN(fieldName)) {
          rawKeys.push(String(fieldName));
        }
      }
    });
  } else if (typeof source === "object") {
    Object.keys(source).forEach((key) => {
      if (isNaN(key)) {
        rawKeys.push(key);
      } else {
        const val = source[key];
        if (typeof val === "string" && isNaN(val)) {
          rawKeys.push(val);
        } else if (val && typeof val === "object") {
          const fieldName =
            val.field || val.key || val.name || val.fieldName;
          if (fieldName && isNaN(fieldName)) rawKeys.push(String(fieldName));
        }
      }
    });
  }

  return Array.from(new Set(rawKeys));
}

const FIELD_META = {
  experienceYears: { label: "Experience", icon: "💼" },
  experience: { label: "Experience", icon: "💼" },
  yearsOfExperience: { label: "Experience", icon: "💼" },

  about: { label: "About", icon: "⚖️" },
  bio: { label: "About", icon: "⚖️" },
  biography: { label: "About", icon: "⚖️" },
  aboutYou: { label: "About", icon: "⚖️" },

  videoCallPricePer15Min: { label: "Video call price (15 min)", icon: "💰" },
  voiceCallPricePer15Min: { label: "Voice call price (15 min)", icon: "💰" },
  offlineVisitingFee: { label: "Office visit price", icon: "💰" },
  officeVisitDurationMinutes: { label: "Office visit duration", icon: "⏱️" },

  officeAddress: { label: "Office address", icon: "📍" },
  address: { label: "Office address", icon: "📍" },

  pincode: { label: "Office pincode", icon: "📍" },
  postalCode: { label: "Office pincode", icon: "📍" },
  zipCode: { label: "Office pincode", icon: "📍" },

  city: { label: "Office city", icon: "🏛️" },
  district: { label: "Office city", icon: "🏛️" },

  state: { label: "Office state", icon: "🏛️" },

  officeLocation: { label: "Office location", icon: "📍" },
  officeLatitude: { label: "Office location", icon: "📍" },
  officeLongitude: { label: "Office location", icon: "📍" },
  officeLat: { label: "Office location", icon: "📍" },
  officeLng: { label: "Office location", icon: "📍" },
  latitude: { label: "Office location", icon: "📍" },
  longitude: { label: "Office location", icon: "📍" },
  gps: { label: "Office location", icon: "📍" },
  location: { label: "Office location", icon: "📍" },

  officePhoto: { label: "Office photo", icon: "📷" },
  officePhotoUrl: { label: "Office photo", icon: "📷" },
  chamberPhoto: { label: "Office photo", icon: "📷" },

  profilePhoto: { label: "Profile photo", icon: "👤" },
  profilePhotoUrl: { label: "Profile photo", icon: "👤" },
  smallPhotoUrl: { label: "Profile photo", icon: "👤" },
  mediumPhotoUrl: { label: "Profile photo", icon: "👤" },
  photo: { label: "Profile photo", icon: "👤" },
  avatar: { label: "Profile photo", icon: "👤" },

  casesHandled: { label: "Cases handled", icon: "📁" },
  languagesSpoken: { label: "Languages", icon: "🌐" },
  languages: { label: "Languages", icon: "🌐" },
  practiceAreas: { label: "Practice areas", icon: "📚" },
  courtPractice: { label: "Court practice", icon: "🏛️" },
};

const getSubmittedItems = (profileChange) => {
  const keys = extractChangedFieldKeys(profileChange);
  const items = [];
  let hasLocation = false;

  keys.forEach((key) => {
    // Deduplicate GPS location fields
    if (
      key === "officeLocation" ||
      key === "officeLatitude" ||
      key === "officeLongitude" ||
      key === "officeLat" ||
      key === "officeLng" ||
      key === "latitude" ||
      key === "longitude" ||
      key === "gps" ||
      key === "location"
    ) {
      if (!hasLocation) {
        items.push({
          key: "officeLocation",
          label: "Office location",
          icon: "📍",
        });
        hasLocation = true;
      }
      return;
    }

    const meta = FIELD_META[key];
    if (meta) {
      if (!items.some((it) => it.label === meta.label)) {
        items.push({
          key,
          label: meta.label,
          icon: meta.icon,
        });
      }
    } else if (isNaN(key)) {
      const formatted = key
        .replace(/([A-Z])/g, " $1")
        .replace(/^./, (str) => str.toUpperCase())
        .trim();
      if (!items.some((it) => it.label === formatted)) {
        items.push({
          key,
          label: formatted,
          icon: "📋",
        });
      }
    }
  });

  return items;
};


/* =========================================================================
   SKELETON
============================================================================ */

const Skeleton = ({
  className = "",
}) => (
  <div
    className={`animate-pulse rounded-xl bg-slate-200/80 ${className}`}
  />
);

const ProfileSkeleton =
  () => (
    <main className="w-full max-w-none px-4 pb-16 pt-5 sm:px-5 sm:pt-6 lg:px-6 xl:px-8">
      <div className="w-full space-y-5 sm:space-y-6">
        <div className="rounded-[26px] border border-slate-200 bg-white p-6">
          <div className="flex gap-5">
            <Skeleton className="h-24 w-24 shrink-0 rounded-[24px]" />

            <div className="flex-1">
              <Skeleton className="h-7 w-64 max-w-full" />
              <Skeleton className="mt-3 h-4 w-80 max-w-full" />
              <Skeleton className="mt-3 h-4 w-52 max-w-full" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({
            length: 4,
          }).map(
            (_, index) => (
              <Skeleton
                key={index}
                className="h-28 rounded-[22px]"
              />
            ),
          )}
        </div>

        <div className="grid gap-5 xl:grid-cols-12">
          <Skeleton className="h-[520px] rounded-[26px] xl:col-span-8" />
          <Skeleton className="h-[520px] rounded-[26px] xl:col-span-4" />
        </div>
      </div>
    </main>
  );

/* =========================================================================
   STAT
============================================================================ */

const ProfileStat = ({
  Icon,
  label,
  value,
  tone,
}) => {
  void Icon; // ESLint: Icon is rendered dynamically as a JSX component.
  const tones = {
    amber:
      "border-amber-100 bg-amber-50/60 text-amber-600",

    blue:
      "border-blue-100 bg-blue-50/60 text-blue-600",

    emerald:
      "border-emerald-100 bg-emerald-50/60 text-emerald-600",

    violet:
      "border-violet-100 bg-violet-50/60 text-violet-600",
  };

  return (
    <motion.article
      whileHover={{
        y: -3,
      }}
      className={`rounded-[22px] border p-4 ${tones[tone] ||
        tones.amber
        }`}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm">
        <Icon size={18} />
      </div>

      <p className="mt-4 text-xs font-semibold text-slate-500">
        {label}
      </p>

      <p className="mt-1 text-xl font-extrabold tracking-tight text-slate-950">
        {value}
      </p>
    </motion.article>
  );
};

/* =========================================================================
   MAIN
============================================================================ */

export default function AdvocateMyProfile() {
  const navigate =
    useNavigate();


  const [
    advocate,
    setAdvocate,
  ] = useState(null);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");

  const [
    verificationStatus,
    setVerificationStatus,
  ] = useState(null);

  const [
    verificationLoading,
    setVerificationLoading,
  ] = useState(true);

  const [, setVerificationError] = useState("");

  const [, setPreviewMessage] = useState("");

  const [
  showPreviewApprovalPopup,
  setShowPreviewApprovalPopup,
] = useState(false);

  const [testNoticeData, setTestNoticeData] = useState(null);

  const [isPricingInlineEditing, setIsPricingInlineEditing] = useState(false);
  const [enlargedOfficePhoto, setEnlargedOfficePhoto] = useState(null);
  const [pricingForm, setPricingForm] = useState({
    voiceCallPricePer15Min: "",
    videoCallPricePer15Min: "",
    offlineVisitingFee: "",
    officeVisitDurationMinutes: "",
  });
  const [pricingErrors, setPricingErrors] = useState({});
  const [pricingSaving, setPricingSaving] = useState(false);
  const [pricingWithdrawing, setPricingWithdrawing] = useState(false);
  const [pricingApiError, setPricingApiError] = useState("");

  const fetchVerificationStatus =
    useCallback(
      async ({
        silent = false,
      } = {}) => {
        if (!silent) {
          setVerificationLoading(
            true,
          );
        }

        setVerificationError("");

        try {
          const response =
            await getAdvocateVerificationStatus();

          if (!response?.success) {
            throw new Error(
              response?.message ||
              "Unable to load verification status.",
            );
          }

          setVerificationStatus(
            response,
          );

          return response;
        } catch (requestError) {
          if (
            requestError?.status ===
            401
          ) {
            navigate(
              "/login",
              {
                replace: true,
              },
            );

            return null;
          }

          setVerificationError(
            requestError?.message ||
            "Unable to load verification status.",
          );

          return null;
        } finally {
          setVerificationLoading(
            false,
          );
        }
      },
      [navigate],
    );

  useEffect(() => {
    fetchVerificationStatus();
  }, [fetchVerificationStatus]);

  const fetchProfile =
    useCallback(
      async ({
        silent = false,
      } = {}) => {
        if (silent) {
          setRefreshing(
            true,
          );
        } else {
          setLoading(true);
        }

        setError("");

        try {
          const response =
            await advocateProfileApi.getProfile();

          const raw =
            response.advocate ||
            response.data?.advocate ||
            response.data ||
            {};
          const office = response.office || raw.office || null;
          const profileChange =
            response.profileChange ?? raw.profileChange ?? null;

          if (import.meta.env.DEV) {
            console.log("=== [advocateMyProfile] fetchProfile status ===", {
              status: profileChange?.status,
              submittedDropdownItems: getSubmittedItems(profileChange),
            });
          }

          const officeAddress =
            response.officeAddress ||
            raw.officeAddress ||
            office?.officeAddress ||
            "";
          const pincode =
            response.pincode || raw.pincode || office?.pincode || "";
          const city = response.city || raw.city || office?.city || "";
          const state = response.state || raw.state || office?.state || "";
          const country =
            response.country || raw.country || office?.country || "";
          const officePhotoUrl =
            office?.photoUrl ||
            office?.officePhotoUrl ||
            raw.officePhotoUrl ||
            null;
          const officeLatitude =
            office?.latitude ??
            office?.officeLatitude ??
            raw.officeLatitude ??
            null;
          const officeLongitude =
            office?.longitude ??
            office?.officeLongitude ??
            raw.officeLongitude ??
            null;
          const officeMapUrl =
            office?.officeMapUrl || raw.officeMapUrl || null;

          const documents =
            response.documents ?? raw.documents ?? null;

          setAdvocate({
            ...raw,
            office,
            profileChange,
            documents,
            officeAddress,
            pincode,
            city,
            state,
            country,
            officePhotoUrl,
            officeLatitude,
            officeLongitude,
            officeMapUrl,
          });
          return documents;
        } catch (
        requestError
        ) {
          if (
            requestError?.status ===
            401
          ) {
            navigate(
              "/login",
              {
                replace: true,
              },
            );

            return;
          }

          if (
            requestError?.status ===
            403
          ) {
            setError(
              "This page is available only to Advocate accounts.",
            );

            return;
          }

          setError(
            requestError?.message ||
            "Unable to load Advocate profile.",
          );
        } finally {
          setLoading(false);
          setRefreshing(
            false,
          );
        }
      },
      [navigate],
    );

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const practiceAreas =
    useMemo(
      () =>
        getList(
          advocate?.practiceAreas,
        ),
      [advocate],
    );

  const courts = useMemo(
    () =>
      getList(
        advocate?.courtPractice,
      ),
    [advocate],
  );

  const languages =
    useMemo(
      () =>
        getList(
          advocate?.languagesSpoken,
        ),
      [advocate],
    );

  const profileChange = advocate?.profileChange || null;

  const pendingKeys = useMemo(
    () => extractChangedFieldKeys(profileChange),
    [profileChange],
  );

  const requestedChanges = useMemo(() => {
    const rawChanges =
      profileChange?.requestedChanges ||
      profileChange?.changes ||
      profileChange?.requested;
    if (Array.isArray(rawChanges)) {
      const obj = {};
      rawChanges.forEach((item) => {
        if (item && typeof item === "object" && item.field) {
          obj[item.field] =
            item.requested !== undefined ? item.requested : item.value;
        }
      });
      return obj;
    }
    return rawChanges && typeof rawChanges === "object" ? rawChanges : {};
  }, [profileChange]);

  const pendingVoiceFee = requestedChanges.voiceCallPricePer15Min;
  const pendingVideoFee = requestedChanges.videoCallPricePer15Min;
  const pendingOfficeFee = requestedChanges.offlineVisitingFee;
  const pendingOfficeDuration = requestedChanges.officeVisitDurationMinutes;

  const hasPendingFeeChanges = useMemo(() => {
    return (
      pendingKeys.includes("videoCallPricePer15Min") ||
      pendingKeys.includes("voiceCallPricePer15Min") ||
      pendingKeys.includes("offlineVisitingFee") ||
      pendingKeys.includes("officeVisitDurationMinutes")
    );
  }, [pendingKeys]);

  if (loading) {
    return (
      <ProfileSkeleton />
    );
  }

  if (
    !advocate &&
    error
  ) {
    return (
      <main className="w-full max-w-none px-4 py-10 sm:px-5 lg:px-6 xl:px-8">
        <section className="rounded-[26px] border border-red-200 bg-white p-6 shadow-sm">
          <AlertCircle
            size={24}
            className="text-red-500"
          />

          <h1 className="mt-4 text-lg font-extrabold text-slate-950">
            Unable to load profile
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            {error}
          </p>

          <button
            type="button"
            onClick={() =>
              fetchProfile()
            }
            className="mt-5 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-bold text-white"
          >
            Retry
          </button>
        </section>
      </main>
    );
  }

  const name =
    getName(advocate);

  const photo =
    advocate?.mediumPhotoUrl ||
    advocate?.smallPhotoUrl ||
    advocate?.profilePhotoUrl ||
    "";

  const experience =
    Number(
      advocate?.experienceYears,
    ) || 0;

  const casesHandled =
    Number(
      advocate?.casesHandled,
    ) || 0;

  const advocateId =
    advocate?.id ||
    advocate?._id ||
    null;


  /*
   * Admin verification status comes ONLY from:
   * GET /advocate/profile/verification-status
   */
  const approvalStatus =
    String(
      verificationStatus?.status ||
      "",
    )
      .trim()
      .toUpperCase();

  const isAdminApproved =
    approvalStatus ===
    "APPROVED";

  const isProfilePending =
    approvalStatus ===
    "PENDING";

  const isProfileRejected =
    approvalStatus ===
    "REJECTED";



  /*
   * BLOCKED is an account/profile availability state,
   * not one of the verification-status endpoint states.
   */
  const accountStatus =
    String(
      advocate?.accountStatus ||
      advocate?.status ||
      "",
    )
      .trim()
      .toUpperCase();

  const isProfileBlocked =
    accountStatus ===
    "BLOCKED";

 const handlePreviewProfile = () => {
  setPreviewMessage("");

  if (
    isAdminApproved &&
    !isProfileBlocked &&
    advocateId
  ) {
    navigate(
      `/find-lawyer/${encodeURIComponent(
        advocateId,
      )}`,
    );

    return;
  }

  setShowPreviewApprovalPopup(true);
};


  const approvalMessage = (() => {
    if (isProfileBlocked) {
      return {
        title: "Profile blocked",
        message:
          "Your profile is currently blocked. Please contact support for more information.",
        wrapper:
          "border-red-200 bg-red-50",
        titleClass:
          "text-red-700",
        messageClass:
          "text-red-600",
      };
    }

    if (verificationLoading) {
      return {
        title:
          "Checking approval status",
        message:
          "Please wait while we check your profile verification status.",
        wrapper:
          "border-slate-200 bg-slate-50",
        titleClass:
          "text-slate-700",
        messageClass:
          "text-slate-500",
      };
    }

    if (isProfileRejected) {
      return {
        title:
          "Profile not approved",
        message:
          verificationStatus
            ?.rejectionReason ||
          verificationStatus
            ?.message ||
          "Your profile was rejected by the Admin.",
        wrapper:
          "border-red-200 bg-red-50",
        titleClass:
          "text-red-700",
        messageClass:
          "text-red-600",
      };
    }

    if (isProfilePending) {
      return {
        title:
          "Profile approval pending",
        message:
          verificationStatus
            ?.message ||
          "Your profile is pending Admin approval.",
        wrapper:
          "border-amber-200 bg-amber-50",
        titleClass:
          "text-amber-800",
        messageClass:
          "text-amber-700",
      };
    }

    if (isAdminApproved) {
      return {
        title:
          "Profile approved",
        message:
          verificationStatus
            ?.message ||
          "Your profile has been approved.",
        wrapper:
          "border-emerald-200 bg-emerald-50",
        titleClass:
          "text-emerald-700",
        messageClass:
          "text-emerald-600",
      };
    }

    return null;
  })();

  // const approvalMessage = (() => {
  //   if (isProfileRejected) {
  //     return {
  //       title:
  //         "Profile not approved",
  //       message:
  //         "Your profile was not approved by the admin. Please review your details and update your profile.",
  //       wrapper:
  //         "border-red-200 bg-red-50",
  //       titleClass:
  //         "text-red-700",
  //       messageClass:
  //         "text-red-600",
  //     };
  //   }

  //   if (isProfileBlocked) {
  //     return {
  //       title:
  //         "Profile unavailable",
  //       message:
  //         "Your profile is currently blocked. Please contact support for more information.",
  //       wrapper:
  //         "border-red-200 bg-red-50",
  //       titleClass:
  //         "text-red-700",
  //       messageClass:
  //         "text-red-600",
  //     };
  //   }

  //   return {
  //     title:
  //       "Profile approval pending",
  //     message:
  //       "Your public profile will be available after it is reviewed and approved by the admin.",
  //     wrapper:
  //       "border-amber-200 bg-amber-50",
  //     titleClass:
  //       "text-amber-800",
  //     messageClass:
  //       "text-amber-700",
  //   };
  // })();

  /* =========================================================================
     PRICING APPROVAL & EDIT WORKFLOW
  ========================================================================== */

  const isApprovedAdvocate =
    isAdminApproved ||
    String(advocate?.approvalStatus || "").trim().toUpperCase() === "APPROVED";

  const isProfileChangeSubmitted =
    isApprovedAdvocate && profileChange?.status === "SUBMITTED";

  const isVoicePending =
    isProfileChangeSubmitted && pendingKeys.includes("voiceCallPricePer15Min");
  const isVideoPending =
    isProfileChangeSubmitted && pendingKeys.includes("videoCallPricePer15Min");
  const isOfficePending =
    isProfileChangeSubmitted &&
    (pendingKeys.includes("offlineVisitingFee") ||
      pendingKeys.includes("officeVisitDurationMinutes"));

  const handleStartInlinePricingEdit = () => {
    setPricingApiError("");
    setPricingErrors({});

    const sourceChanges = requestedChanges;

    setPricingForm({
      voiceCallPricePer15Min:
        sourceChanges.voiceCallPricePer15Min !== undefined &&
        sourceChanges.voiceCallPricePer15Min !== null
          ? String(sourceChanges.voiceCallPricePer15Min)
          : advocate?.voiceCallPricePer15Min !== undefined &&
            advocate?.voiceCallPricePer15Min !== null
            ? String(advocate.voiceCallPricePer15Min)
            : "",
      videoCallPricePer15Min:
        sourceChanges.videoCallPricePer15Min !== undefined &&
        sourceChanges.videoCallPricePer15Min !== null
          ? String(sourceChanges.videoCallPricePer15Min)
          : advocate?.videoCallPricePer15Min !== undefined &&
            advocate?.videoCallPricePer15Min !== null
            ? String(advocate.videoCallPricePer15Min)
            : "",
      offlineVisitingFee:
        sourceChanges.offlineVisitingFee !== undefined &&
        sourceChanges.offlineVisitingFee !== null
          ? String(sourceChanges.offlineVisitingFee)
          : advocate?.offlineVisitingFee !== undefined &&
            advocate?.offlineVisitingFee !== null
            ? String(advocate.offlineVisitingFee)
            : "",
      officeVisitDurationMinutes:
        sourceChanges.officeVisitDurationMinutes !== undefined &&
        sourceChanges.officeVisitDurationMinutes !== null
          ? String(sourceChanges.officeVisitDurationMinutes)
          : advocate?.officeVisitDurationMinutes !== undefined &&
            advocate?.officeVisitDurationMinutes !== null
            ? String(advocate.officeVisitDurationMinutes)
            : "",
    });

    setIsPricingInlineEditing(true);
  };

  const handleCancelPricingRequest = async () => {
    if (pricingWithdrawing) return;
    const confirmed = window.confirm(
      "Cancel this request? Your submitted changes will be withdrawn.",
    );
    if (!confirmed) return;

    setPricingWithdrawing(true);
    setPricingApiError("");

    try {
      const res = await advocateProfileApi.withdrawProfileChange();
      if (!res?.success) {
        throw new Error(res?.message || "Failed to cancel change request.");
      }

      await fetchProfile({ silent: true });
      setIsPricingInlineEditing(false);
    } catch (err) {
      console.error("Cancel pricing request error:", err);
      setPricingApiError(
        err?.data?.message || err?.message || "Failed to cancel request.",
      );
    } finally {
      setPricingWithdrawing(false);
    }
  };

  const handleSavePricing = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (pricingSaving) return;

    if (isProfileChangeSubmitted) {
      setPricingApiError(
        "Your profile changes are currently submitted and under review. Please withdraw the request before making further edits.",
      );
      return;
    }

    const nextErrors = {};
    const rawVoice = pricingForm.voiceCallPricePer15Min.trim();
    const rawVideo = pricingForm.videoCallPricePer15Min.trim();
    const rawOffice = pricingForm.offlineVisitingFee.trim();
    const rawDuration = pricingForm.officeVisitDurationMinutes.trim();

    if (rawVoice !== "") {
      const vVoice = Number(rawVoice);
      if (!Number.isFinite(vVoice) || vVoice < 0) {
        nextErrors.voiceCallPricePer15Min = "Voice call price must be 0 or greater.";
      }
    }

    if (rawVideo !== "") {
      const vVideo = Number(rawVideo);
      if (!Number.isFinite(vVideo) || vVideo < 0) {
        nextErrors.videoCallPricePer15Min = "Video call price must be 0 or greater.";
      }
    }

    // Office visit duration and price go TOGETHER (both filled or both empty)
    if (rawOffice !== "" && rawDuration === "") {
      nextErrors.officeVisitDurationMinutes = "Office visit duration is required when price is set.";
    } else if (rawDuration !== "" && rawOffice === "") {
      nextErrors.offlineVisitingFee = "Office visit price is required when duration is set.";
    } else if (rawOffice !== "" && rawDuration !== "") {
      const vOffice = Number(rawOffice);
      const vDuration = Number(rawDuration);
      if (!Number.isFinite(vOffice) || vOffice < 0) {
        nextErrors.offlineVisitingFee = "Office visit fee must be 0 or greater.";
      }
      if (!Number.isInteger(vDuration) || vDuration < 1 || vDuration > 1440) {
        nextErrors.officeVisitDurationMinutes = "Duration must be a whole number between 1 and 1440 minutes.";
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setPricingErrors(nextErrors);
      return;
    }

    setPricingSaving(true);
    setPricingApiError("");

    try {
      const payload = {
        voiceCallPricePer15Min: rawVoice === "" ? null : Number(rawVoice),
        videoCallPricePer15Min: rawVideo === "" ? null : Number(rawVideo),
        offlineVisitingFee: rawOffice === "" ? null : Number(rawOffice),
        officeVisitDurationMinutes: rawDuration === "" ? null : Number(rawDuration),
      };

      // 1. Save via PATCH /api/advocate/profile
      const updateRes = await advocateProfileApi.updateProfile(payload);
      if (!updateRes?.success) {
        throw new Error(updateRes?.message || "Failed to update pricing.");
      }

      // 2. If advocate is approved, submit for approval
      if (isApprovedAdvocate) {
        const submitRes = await advocateProfileApi.submitForApproval();
        if (!submitRes?.success) {
          throw new Error(
            submitRes?.message || "Failed to submit request for approval.",
          );
        }
        if (submitRes?.test?.required) {
          setTestNoticeData(submitRes.test);
        }
      }

      // 3. Refresh profile & exit inline edit mode
      await fetchProfile({ silent: true });
      setIsPricingInlineEditing(false);
    } catch (err) {
      console.error("Save pricing error:", err);
      if (err?.status === 409) {
        setPricingApiError(
          err?.data?.message ||
            "Your profile changes are currently submitted and under review. Please withdraw the request before making further edits.",
        );
      } else {
        setPricingApiError(
          err?.data?.message || err?.message || "Failed to save pricing changes.",
        );
      }
    } finally {
      setPricingSaving(false);
    }
  };

  return (
    <>
      <main className="w-full max-w-none px-4 pb-16 pt-5 sm:px-5 sm:pt-6 lg:px-6 xl:px-8">
        <div className="w-full space-y-5 sm:space-y-6">
          {/* =====================================================
            HEADER
        ===================================================== */}

          <motion.section
            initial={{
              opacity: 0,
              y: 14,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            className="relative overflow-hidden rounded-[26px] border border-slate-200/70 bg-white p-5 shadow-[0_14px_45px_rgba(15,23,42,0.05)] sm:p-6"
          >
            <div className="pointer-events-none absolute right-0 top-0 h-full w-[420px] bg-gradient-to-l from-amber-50/90 to-transparent" />

            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:items-center">
                {photo ? (
                  <img
                    src={getMediumImageUrl(photo) || "/default-avatar.png"}
                    alt={name}
                    className="h-24 w-24 shrink-0 rounded-[24px] object-cover ring-4 ring-slate-100"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                      const fallback = e.currentTarget.nextElementSibling;
                      if (fallback) fallback.style.display = "flex";
                    }}
                  />
                ) : null}
                <div
                  style={{ display: photo ? "none" : "flex" }}
                  className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[24px] border border-amber-200 bg-amber-50 text-xl font-extrabold text-amber-700"
                >
                  {getInitials(
                    name,
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-[25px] font-extrabold tracking-[-0.035em] text-slate-950 sm:text-[30px]">
                      {name}
                    </h1>

                    {isAdminApproved &&
                      !isProfileBlocked && (
                        <BadgeCheck
                          size={21}
                          className="text-emerald-500"
                        />
                      )}

                  </div>

                  <p className="mt-1.5 text-sm font-semibold text-amber-700">
                    {cleanText(
                      advocate?.bestPracticeArea,
                    ) ||
                      "Professional Advocate"}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin
                        size={13}
                      />

                      {getLocation(
                        advocate,
                      )}
                    </span>

                    {advocate?.barCouncilId && (
                      <span className="inline-flex items-center gap-1.5">
                        <Scale
                          size={13}
                        />

                        {
                          advocate.barCouncilId
                        }
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1.5">
                      <BriefcaseBusiness
                        size={13}
                      />

                      {experience} Years Experience
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
  {verificationLoading ? (
    <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-500">
      <span className="size-3 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
      Checking Status
    </span>
  ) : isProfileBlocked ? (
    <span className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700">
      <AlertCircle size={13} />
      Blocked
    </span>
  ) : isAdminApproved ? (
    <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
      <ShieldCheck size={13} />
      Approved
    </span>
  ) : isProfileRejected ? (
    <span className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700">
      <AlertCircle size={13} />
      Rejected
    </span>
  ) : (
    <span className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700">
      <Clock3 size={13} />
      Pending
    </span>
  )}

  {advocate?.gender && (
    <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600">
      {advocate.gender}
    </span>
  )}
</div>
                </div>
              </div>

              <div className="flex w-full flex-col gap-2 lg:w-auto">
                {/* ACTION BUTTONS */}

                <div className="flex flex-col gap-2 sm:flex-row">
                  {/* PREVIEW PROFILE */}

                  <button
                    type="button"
                    onClick={handlePreviewProfile}
                    title="Preview your public profile"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 outline-none transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700 focus:outline-none focus-visible:outline-none"
                  >
                    <Eye size={16} />
                    Preview Profile
                  </button>

                  {/* EDIT PROFILE */}

                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        "/advocate/profile/edit",
                      )
                    }
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 text-sm font-extrabold text-white outline-none transition hover:bg-slate-800 focus:outline-none focus-visible:outline-none"
                  >
                    <Edit3 size={16} />
                    Edit Profile
                  </button>

                  {/* REFRESH */}

                  <button
                    type="button"
                    disabled={
                      refreshing ||
                      verificationLoading
                    }
                    onClick={async () => {
                      setPreviewMessage("");

                      await Promise.all([
                        fetchProfile({
                          silent: true,
                        }),
                        fetchVerificationStatus({
                          silent: true,
                        }),
                      ]);
                    }}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 outline-none transition hover:bg-slate-50 focus:outline-none focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                    aria-label="Refresh profile"
                  >
                    <RefreshCw
                      size={16}
                      className={
                        refreshing ||
                          verificationLoading
                          ? "animate-spin"
                          : ""
                      }
                    />
                  </button>
                </div>

                

                {/* ADMIN APPROVAL MESSAGE */}

                {!verificationLoading &&
                  approvalMessage &&
                  advocateId &&
                  (!isAdminApproved ||
                    isProfileBlocked) && (
                    <div
                      className={`rounded-xl border px-3.5 py-2.5 ${approvalMessage.wrapper}`}
                    >
                      <div className="flex items-start gap-2">
                        <AlertCircle
                          size={15}
                          className={`mt-0.5 shrink-0 ${approvalMessage.titleClass}`}
                        />

                        <div>
                          <p
                            className={`text-[11px] font-extrabold ${approvalMessage.titleClass}`}
                          >
                            {approvalMessage.title}
                          </p>

                          <p
                            className={`mt-0.5 max-w-[360px] text-[10px] leading-4 ${approvalMessage.messageClass}`}
                          >
                            {approvalMessage.message}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
              </div>
            </div>
          </motion.section>

          {!verificationLoading &&
  (!isAdminApproved ||
    isProfileBlocked) && (
    <motion.div
      initial={{
        opacity: 0,
        y: 6,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
        <AlertCircle
          size={18}
        />
      </div>

      <div>
        <p className="text-sm font-extrabold text-amber-900">
          Your profile is not approved by Admin.
        </p>

        <p className="mt-0.5 text-xs leading-5 text-amber-700">
          Your public profile and consultation availability will be enabled after Admin approval.
        </p>
      </div>
    </motion.div>
  )}

          {isAdminApproved &&
            advocate?.profileChange?.status &&
            advocate.profileChange.status !== "APPROVED" && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border p-4 ${
                  advocate.profileChange.status === "SUBMITTED"
                    ? "border-blue-200 bg-blue-50 text-blue-950"
                    : advocate.profileChange.status === "REJECTED"
                      ? "border-rose-200 bg-rose-50 text-rose-950"
                      : "border-amber-200 bg-amber-50 text-amber-950"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      advocate.profileChange.status === "SUBMITTED"
                        ? "bg-blue-100 text-blue-700"
                        : advocate.profileChange.status === "REJECTED"
                          ? "bg-rose-100 text-rose-700"
                          : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    <Clock3 size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold">
                      {advocate.profileChange.status === "SUBMITTED"
                        ? "Profile changes pending admin approval"
                        : advocate.profileChange.status === "REJECTED"
                          ? `Profile changes rejected: ${advocate.profileChange.rejectionReason || "Action required"}`
                          : "You have unsubmitted profile changes in draft"}
                    </p>
                    <p className="mt-0.5 text-xs opacity-85">
                      {advocate.profileChange.status === "SUBMITTED"
                        ? "Your current live profile remains active on public listings until approved."
                        : advocate.profileChange.status === "REJECTED"
                          ? "Please review the rejection reason, make corrections, and resubmit."
                          : "Review and submit your staged changes for administrator approval."}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={() => navigate("/advocate/profile/edit")}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white hover:bg-slate-800 transition shrink-0"
                  >
                    <Edit3 size={14} />
                    Review Changes
                  </button>
                </div>
              </motion.div>
            )}

          {/* =====================================================
            STATS
        ===================================================== */}

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <ProfileStat
              Icon={
                BriefcaseBusiness
              }
              label="Experience"
              value={`${experience} Years`}
              tone="amber"
            />

            <ProfileStat
              Icon={Trophy}
              label="Cases Handled"
              value={casesHandled}
              tone="emerald"
            />

            <ProfileStat
              Icon={Star}
              label="Rating"
              value={
                advocate?.averageRating ??
                "—"
              }
              tone="blue"
            />

            <ProfileStat
              Icon={Gavel}
              label="Practice Areas"
              value={
                practiceAreas.length
              }
              tone="violet"
            />
          </div>

          {/* =====================================================
            MAIN DETAILS
        ===================================================== */}

          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12 xl:gap-6">
            <div className="space-y-5 xl:col-span-8">
              {/* ACCOUNT */}

              <section className="rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.035)] sm:p-6">
                <SectionTitle
                  title="Account Information"
                  description="Verified registration information."
                />

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <InfoItem
                    Icon={UserRound}
                    label="Full Name"
                    value={
                      advocate?.fullName || advocate?.name
                    }
                  />

                  <InfoItem
                    Icon={Phone}
                    label="Mobile Number"
                    value={
                      advocate?.phone
                    }
                  />

                  <InfoItem
                    Icon={Globe2}
                    label="Email"
                    value={
                      advocate?.email
                    }
                  />

                  <InfoItem
                    Icon={Scale}
                    label="Bar Council ID"
                    value={
                      advocate?.barCouncilId || advocate?.barId
                    }
                  />

                  {advocate?.gender && (
                    <InfoItem
                      Icon={UserRound}
                      label="Gender"
                      value={advocate.gender}
                    />
                  )}

                  {advocate?.aadhaarVerified && (
                    <InfoItem
                      Icon={ShieldCheck}
                      label="Aadhaar Verification"
                      value="Verified Identity"
                    />
                  )}
                </div>
              </section>

              {/* DOCUMENTS */}

              <section className="rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.035)] sm:p-6">
                <AdvocateDocumentsSection
                  documents={advocate?.documents || null}
                  onDocumentsUpdated={(nextDocs) =>
                    setAdvocate((prev) =>
                      prev ? { ...prev, documents: nextDocs } : prev,
                    )
                  }
                  onRefreshDocuments={() => fetchProfile({ silent: true })}
                  subtitle="Bar Council ID card and Enrollment certificate photos on record."
                />
              </section>

              {/* ABOUT */}

              {cleanText(advocate?.about) && (
                <section className="rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.035)] sm:p-6">
                  <SectionTitle
                    title="Professional Biography"
                    description="Your professional introduction."
                  />

                  <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                    {cleanText(advocate.about)}
                  </p>
                </section>
              )}

              {/* PRACTICE AREAS */}

              <section className="rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.035)] sm:p-6">
                <SectionTitle
                  title="Practice Areas"
                  description="Areas of legal expertise."
                />

                {(() => {
                  const bestPracticeArea = String(
                    advocate?.bestPracticeArea || "",
                  ).trim();

                  const allPracticeAreas = [
                    ...(bestPracticeArea ? [bestPracticeArea] : []),
                    ...(Array.isArray(practiceAreas) ? practiceAreas : []),
                  ].filter((area, index, array) => {
                    const currentArea = String(area || "")
                      .trim()
                      .toLowerCase();

                    if (!currentArea) return false;

                    return (
                      array.findIndex(
                        (item) =>
                          String(item || "")
                            .trim()
                            .toLowerCase() === currentArea,
                      ) === index
                    );
                  });

                  const isBestPractice = (area) =>
                    Boolean(bestPracticeArea) &&
                    String(area || "").trim().toLowerCase() ===
                    bestPracticeArea.toLowerCase();

                  return allPracticeAreas.length > 0 ? (
                    <div className="mt-4 flex flex-wrap gap-2.5">
                      {allPracticeAreas.map((area, index) => {
                        const highlighted = isBestPractice(area);

                        return (
                          <span
                            key={`${area}-${index}`}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition ${highlighted
                                ? "border-amber-300 bg-amber-50 text-amber-700 shadow-sm"
                                : "border-slate-200 bg-slate-50 text-slate-600"
                              }`}
                          >
                            {highlighted && (
                              <span className="material-symbols-outlined text-[15px] text-amber-500">
                                workspace_premium
                              </span>
                            )}

                            {area}

                            {highlighted && (
                              <span className="ml-1 inline-flex items-center rounded border border-amber-400/80 bg-amber-100/60 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-amber-800 leading-none">
                                Best
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="mt-4 text-sm text-slate-500">
                      No practice areas added.
                    </p>
                  );
                })()}
              </section>

              {/* COURTS */}

              <section className="rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.035)] sm:p-6">
                <SectionTitle
                  title="Court Practice"
                  description="Courts and professional practice information."
                />

                {(() => {
                  const topCourt = String(
                    advocate?.topCourtPractised || "",
                  ).trim();

                  const remainingCourts = (
                    Array.isArray(courts) ? courts : []
                  ).filter(
                    (court, index, array) => {
                      const currentCourt = String(court || "")
                        .trim()
                        .toLowerCase();

                      if (!currentCourt) return false;

                      /* Remove Top Court duplicate */
                      if (
                        topCourt &&
                        currentCourt === topCourt.toLowerCase()
                      ) {
                        return false;
                      }

                      /* Remove other duplicates */
                      return (
                        array.findIndex(
                          (item) =>
                            String(item || "")
                              .trim()
                              .toLowerCase() === currentCourt,
                        ) === index
                      );
                    },
                  );

                  const hasCourts =
                    Boolean(topCourt) ||
                    remainingCourts.length > 0;

                  return hasCourts ? (
                    <div className="mt-4">
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
                        Courts Practised
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {/* TOP COURT — HIGHLIGHTED */}

                        {topCourt && (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 shadow-sm">
                            <span className="material-symbols-outlined text-[14px] text-emerald-500">
                              workspace_premium
                            </span>

                            {topCourt}

                            <span className="ml-1 inline-flex items-center rounded border border-emerald-400/80 bg-emerald-100/60 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-emerald-800 leading-none">
                              Top
                            </span>
                          </span>
                        )}

                        {/* OTHER COURTS — NORMAL */}

                        {remainingCourts.map((court, index) => (
                          <span
                            key={`${court}-${index}`}
                            className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600"
                          >
                            {court}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null;
                })()}
              </section>

              {/* OFFICE CHAMBER & LOCATION */}
              {Boolean(
                advocate?.officeAddress ||
                advocate?.officePhotoUrl ||
                (advocate?.officeLatitude && advocate?.officeLongitude) ||
                advocate?.officeMapUrl
              ) && (
                <section className="rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.035)] sm:p-6">
                  <SectionTitle
                    title="Office Chamber & Location"
                    description="Physical chamber location, live photo, and GPS navigation pin."
                  />

                  <div className="mt-5 space-y-4">
                    {advocate?.officeAddress && (
                      <InfoItem
                        Icon={MapPin}
                        label="Office Address"
                        value={advocate.officeAddress}
                      />
                    )}

                    {/* Live Office Photo */}
                    {advocate?.officePhotoUrl && (
                      <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                        <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
                          Chamber Entrance Photo
                        </p>
                        <div className="mt-3 flex items-center gap-4">
                          <button
                            type="button"
                            onClick={() => setEnlargedOfficePhoto(advocate.officePhotoUrl)}
                            className="group relative h-24 w-32 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-sm transition hover:ring-2 hover:ring-amber-500/50 cursor-pointer"
                            title="Click to enlarge"
                          >
                            <img
                              src={getMediumImageUrl(advocate.officePhotoUrl)}
                              alt="Office Chamber"
                              className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition group-hover:opacity-100">
                              <Eye size={18} className="text-white" />
                            </div>
                          </button>
                          <div className="text-xs text-slate-600">
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700 border border-emerald-200">
                              <ShieldCheck size={13} />
                              Chamber Photo Attached
                            </span>
                            <p className="mt-1.5 text-slate-400">Click photo thumbnail to view full image.</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* GPS Coordinates & Google Map */}
                    {advocate?.officeLatitude && advocate?.officeLongitude && (
                      <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
                          <div>
                            <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
                              GPS Coordinates
                            </p>
                            <p className="mt-1 font-mono text-xs font-bold text-slate-800">
                              {Number(advocate.officeLatitude).toFixed(6)}, {Number(advocate.officeLongitude).toFixed(6)}
                            </p>
                          </div>
                          {(advocate.officeMapUrl || (advocate.officeLatitude && advocate.officeLongitude)) && (
                            <a
                              href={
                                advocate.officeMapUrl ||
                                `https://www.google.com/maps?q=${advocate.officeLatitude},${advocate.officeLongitude}`
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-blue-600 shadow-xs hover:bg-slate-50 transition self-start sm:self-auto"
                            >
                              <span>Open in Google Maps</span>
                              <ExternalLink size={13} />
                            </a>
                          )}
                        </div>

                        <div className="h-44 w-full rounded-xl overflow-hidden border border-slate-200 shadow-xs">
                          <OfficeLocationPicker
                            initialLatitude={Number(advocate.officeLatitude)}
                            initialLongitude={Number(advocate.officeLongitude)}
                            showSaveButton={false}
                            showGoogleMapsLink={false}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* LANGUAGES */}

              <section className="rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.035)] sm:p-6">
                <SectionTitle
                  title="Languages"
                  description="Languages available for client consultations."
                />

                <div className="mt-4 flex flex-wrap gap-2">
                  {languages.length ? (
                    languages.map(
                      (language) => (
                        <span
                          key={
                            language
                          }
                          translate="no"
                          className="notranslate inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700"
                        >
                          <Languages
                            size={12}
                          />

                          {language}
                        </span>
                      ),
                    )
                  ) : (
                    <p className="text-sm text-slate-500">
                      No languages added.
                    </p>
                  )}
                </div>
              </section>
            </div>

            {/* =================================================
              PRICING SIDEBAR
          ================================================= */}

            <aside className="space-y-5 xl:sticky xl:top-6 xl:col-span-4">
              <section className="rounded-[26px] bg-slate-950 p-5 text-white shadow-[0_16px_45px_rgba(15,23,42,0.16)] sm:p-6">
                <div className="flex items-cente gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
                    <IndianRupee
                      size={20}
                    />
                  </div>
                <h2 className=" flex items-center text-lg font-extrabold text-white">
                  Consultation Pricing
                </h2>
                </div>


                <p className="mt-2 text-sm leading-6 text-slate-400">
                  {isProfileChangeSubmitted && hasPendingFeeChanges
                    ? "Requested charges are under review by administrator."
                    : isPricingInlineEditing
                      ? "Update your consultation charges below."
                      : "Your current consultation charges."}
                </p>

                {/* API Error Alert if any */}
                {pricingApiError && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
                    <AlertCircle size={15} className="shrink-0 mt-0.5 text-red-400" />
                    <p>{pricingApiError}</p>
                  </div>
                )}

                {/* STATE 1: PENDING ADMIN APPROVAL (LOCKED INPUTS) */}
                {isProfileChangeSubmitted && hasPendingFeeChanges ? (
                  <>
                    <div className="mt-6 space-y-3">
                      {/* Voice Call */}
                      <div className="relative rounded-2xl border border-white/[0.07] bg-white/[0.05] p-3.5">
                        {isVoicePending && (
                          <span className="absolute -top-2.5 right-3 inline-flex items-center rounded-full border border-amber-400/60 bg-slate-900 px-2 py-0.5 text-[10px] font-bold tracking-wide text-amber-300 shadow-xs">
                            Pending
                          </span>
                        )}
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.06] text-amber-400">
                              <Phone size={15} />
                            </div>
                            <span className="text-xs font-semibold text-slate-300">Voice Call:</span>
                          </div>
                          <div className="flex items-center gap-1 text-sm font-extrabold text-white">
                            <span className="text-amber-400">₹</span>
                            <input
                              type="text"
                              disabled
                              value={pendingVoiceFee ?? advocate?.voiceCallPricePer15Min ?? ""}
                              className="w-16 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-center font-bold text-amber-300 opacity-90 cursor-not-allowed"
                            />
                            <span className="text-xs font-normal text-slate-400">/ 15 min</span>
                          </div>
                        </div>
                      </div>

                      {/* Video Call */}
                      <div className="relative rounded-2xl border border-white/[0.07] bg-white/[0.05] p-3.5">
                        {isVideoPending && (
                          <span className="absolute -top-2.5 right-3 inline-flex items-center rounded-full border border-amber-400/60 bg-slate-900 px-2 py-0.5 text-[10px] font-bold tracking-wide text-amber-300 shadow-xs">
                            Pending
                          </span>
                        )}
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.06] text-amber-400">
                              <Video size={15} />
                            </div>
                            <span className="text-xs font-semibold text-slate-300">Video Call:</span>
                          </div>
                          <div className="flex items-center gap-1 text-sm font-extrabold text-white">
                            <span className="text-amber-400">₹</span>
                            <input
                              type="text"
                              disabled
                              value={pendingVideoFee ?? advocate?.videoCallPricePer15Min ?? ""}
                              className="w-16 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-center font-bold text-amber-300 opacity-90 cursor-not-allowed"
                            />
                            <span className="text-xs font-normal text-slate-400">/ 15 min</span>
                          </div>
                        </div>
                      </div>

                      {/* Office Visit */}
                      <div className="relative rounded-2xl border border-white/[0.07] bg-white/[0.05] p-3.5">
                        {isOfficePending && (
                          <span className="absolute -top-2.5 right-3 inline-flex items-center rounded-full border border-amber-400/60 bg-slate-900 px-2 py-0.5 text-[10px] font-bold tracking-wide text-amber-300 shadow-xs">
                            Pending
                          </span>
                        )}
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.06] text-amber-400">
                              <CalendarDays size={15} />
                            </div>
                            <span className="text-xs font-semibold text-slate-300">Office Visit:</span>
                          </div>
                          <div className="flex items-center gap-1 text-sm font-extrabold text-white">
                            <span className="text-amber-400">₹</span>
                            <input
                              type="text"
                              disabled
                              value={pendingOfficeFee ?? advocate?.offlineVisitingFee ?? ""}
                              className="w-16 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-center font-bold text-amber-300 opacity-90 cursor-not-allowed"
                            />
                            <span className="text-xs font-normal text-slate-400">
                              / {pendingOfficeDuration ?? advocate?.officeVisitDurationMinutes ?? 60} min
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <p className="mt-4 text-[11px] leading-5 text-amber-300/80">
                      New price goes live only after approval.
                    </p>

                    <button
                      type="button"
                      disabled={pricingWithdrawing}
                      onClick={handleCancelPricingRequest}
                      className="mt-6 min-h-[44px] w-full rounded-xl bg-rose-600 px-4 text-sm font-extrabold text-white transition hover:bg-rose-500 disabled:opacity-50"
                    >
                      {pricingWithdrawing ? "Cancelling..." : "Cancel request"}
                    </button>
                  </>
                ) : isPricingInlineEditing ? (
                  /* STATE 2: INLINE EDIT MODE (4 FIELDS) */
                  <>
                    <div className="mt-6 space-y-3">
                      {/* Voice Call */}
                      <div className="rounded-2xl border border-white/15 bg-white/[0.07] p-3.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/20 text-amber-400">
                              <Phone size={15} />
                            </div>
                            <label className="text-xs font-semibold text-slate-200">Voice Call:</label>
                          </div>
                          <div className="flex items-center gap-1.5 text-sm font-extrabold text-white">
                            <span className="text-amber-400 font-bold">₹</span>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              placeholder="Not offered"
                              value={pricingForm.voiceCallPricePer15Min}
                              onChange={(e) => {
                                setPricingForm((p) => ({ ...p, voiceCallPricePer15Min: e.target.value }));
                                if (pricingErrors.voiceCallPricePer15Min) {
                                  setPricingErrors((p) => ({ ...p, voiceCallPricePer15Min: "" }));
                                }
                              }}
                              className="w-24 rounded-lg border border-amber-400/40 bg-slate-900 px-2.5 py-1 text-center font-bold text-white outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                            />
                            <span className="text-xs font-normal text-slate-400">/ 15 min</span>
                          </div>
                        </div>
                        {pricingErrors.voiceCallPricePer15Min && (
                          <p className="mt-1.5 text-right text-[11px] text-red-400">{pricingErrors.voiceCallPricePer15Min}</p>
                        )}
                      </div>

                      {/* Video Call */}
                      <div className="rounded-2xl border border-white/15 bg-white/[0.07] p-3.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/20 text-amber-400">
                              <Video size={15} />
                            </div>
                            <label className="text-xs font-semibold text-slate-200">Video Call:</label>
                          </div>
                          <div className="flex items-center gap-1.5 text-sm font-extrabold text-white">
                            <span className="text-amber-400 font-bold">₹</span>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              placeholder="Not offered"
                              value={pricingForm.videoCallPricePer15Min}
                              onChange={(e) => {
                                setPricingForm((p) => ({ ...p, videoCallPricePer15Min: e.target.value }));
                                if (pricingErrors.videoCallPricePer15Min) {
                                  setPricingErrors((p) => ({ ...p, videoCallPricePer15Min: "" }));
                                }
                              }}
                              className="w-24 rounded-lg border border-amber-400/40 bg-slate-900 px-2.5 py-1 text-center font-bold text-white outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                            />
                            <span className="text-xs font-normal text-slate-400">/ 15 min</span>
                          </div>
                        </div>
                        {pricingErrors.videoCallPricePer15Min && (
                          <p className="mt-1.5 text-right text-[11px] text-red-400">{pricingErrors.videoCallPricePer15Min}</p>
                        )}
                      </div>

                      {/* Office Visit Fee */}
                      <div className="rounded-2xl border border-white/15 bg-white/[0.07] p-3.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/20 text-amber-400">
                              <CalendarDays size={15} />
                            </div>
                            <label className="text-xs font-semibold text-slate-200">Office Visit Fee:</label>
                          </div>
                          <div className="flex items-center gap-1.5 text-sm font-extrabold text-white">
                            <span className="text-amber-400 font-bold">₹</span>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              placeholder="0"
                              value={pricingForm.offlineVisitingFee}
                              onChange={(e) => {
                                setPricingForm((p) => ({ ...p, offlineVisitingFee: e.target.value }));
                                if (pricingErrors.offlineVisitingFee) {
                                  setPricingErrors((p) => ({ ...p, offlineVisitingFee: "" }));
                                }
                              }}
                              className="w-24 rounded-lg border border-amber-400/40 bg-slate-900 px-2.5 py-1 text-center font-bold text-white outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                            />
                            <span className="text-xs font-normal text-slate-400">total</span>
                          </div>
                        </div>
                        {pricingErrors.offlineVisitingFee && (
                          <p className="mt-1.5 text-right text-[11px] text-red-400">{pricingErrors.offlineVisitingFee}</p>
                        )}
                      </div>

                      {/* Office Visit Duration */}
                      <div className="rounded-2xl border border-white/15 bg-white/[0.07] p-3.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/20 text-amber-400">
                              <Clock3 size={15} />
                            </div>
                            <label className="text-xs font-semibold text-slate-200">Office Duration:</label>
                          </div>
                          <div className="flex items-center gap-1.5 text-sm font-extrabold text-white">
                            <input
                              type="number"
                              min="1"
                              max="1440"
                              step="1"
                              placeholder="60"
                              value={pricingForm.officeVisitDurationMinutes}
                              onChange={(e) => {
                                setPricingForm((p) => ({ ...p, officeVisitDurationMinutes: e.target.value }));
                                if (pricingErrors.officeVisitDurationMinutes) {
                                  setPricingErrors((p) => ({ ...p, officeVisitDurationMinutes: "" }));
                                }
                              }}
                              className="w-20 rounded-lg border border-amber-400/40 bg-slate-900 px-2.5 py-1 text-center font-bold text-white outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                            />
                            <span className="text-xs font-normal text-slate-400">minutes</span>
                          </div>
                        </div>
                        {pricingErrors.officeVisitDurationMinutes && (
                          <p className="mt-1.5 text-right text-[11px] text-red-400">{pricingErrors.officeVisitDurationMinutes}</p>
                        )}
                      </div>
                    </div>

                    <p className="mt-4 text-[11px] leading-5 text-amber-300/80">
                      New price goes live only after approval.
                    </p>

                    <div className="mt-6 flex items-center gap-2.5">
                      <button
                        type="button"
                        disabled={pricingSaving}
                        onClick={handleSavePricing}
                        className="min-h-[44px] flex-1 rounded-xl bg-amber-500 px-4 text-sm font-extrabold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
                      >
                        {pricingSaving ? "Requesting..." : "Request change"}
                      </button>
                      <button
                        type="button"
                        disabled={pricingSaving}
                        onClick={() => {
                          setIsPricingInlineEditing(false);
                          setPricingErrors({});
                          setPricingApiError("");
                        }}
                        className="min-h-[44px] rounded-xl border border-white/20 px-4 text-xs font-bold text-slate-300 hover:bg-white/10 transition disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </>
                ) : (
                  /* STATE 3: NORMAL READ-ONLY VIEW (RENDER FROM pricing OBJECT, HIDE NULL MODES) */
                  <>
                    <div className="mt-6 space-y-3">
                      {advocate?.pricing?.voiceCall?.price != null && (
                        <PricingItem
                          Icon={Phone}
                          label="Voice Call"
                          value={
                            advocate.pricing.voiceCall.label ||
                            `₹${Number(advocate.pricing.voiceCall.price).toLocaleString("en-IN")} / 15 min`
                          }
                        />
                      )}

                      {advocate?.pricing?.videoCall?.price != null && (
                        <PricingItem
                          Icon={Video}
                          label="Video Call"
                          value={
                            advocate.pricing.videoCall.label ||
                            `₹${Number(advocate.pricing.videoCall.price).toLocaleString("en-IN")} / 15 min`
                          }
                        />
                      )}

                      {advocate?.pricing?.officeVisit?.price != null && (
                        <PricingItem
                          Icon={CalendarDays}
                          label="Office Visit"
                          value={
                            advocate.pricing.officeVisit.label ||
                            `₹${Number(advocate.pricing.officeVisit.price).toLocaleString("en-IN")} / ${
                              advocate.pricing.officeVisit.durationMinutes || advocate.officeVisitDurationMinutes || 60
                            } min`
                          }
                        />
                      )}

                      {/* If no pricing modes are configured */}
                      {!advocate?.pricing?.voiceCall?.price &&
                        !advocate?.pricing?.videoCall?.price &&
                        !advocate?.pricing?.officeVisit?.price && (
                          <p className="text-xs text-slate-400 py-2">
                            No consultation pricing currently active. Click &quot;Edit charges&quot; to set your rates.
                          </p>
                        )}
                    </div>

                    <p className="mt-4 text-[11px] leading-5 text-slate-400">
                      New fees apply to bookings made after admin approval.
                    </p>

                    <button
                      type="button"
                      onClick={handleStartInlinePricingEdit}
                      className="mt-6 min-h-[44px] w-full rounded-xl bg-amber-500 px-4 text-sm font-extrabold text-slate-950 transition hover:bg-amber-400"
                    >
                      Manage Price
                    </button>
                  </>
                )}
              </section>

              <section className="rounded-[26px] border border-slate-200 bg-white p-5">
                <SectionTitle
                  title="Location"
                  description="Professional location details."
                />

                <div className="mt-4 space-y-3">
                  {advocate?.country && (
                    <MiniInfo
                      label="Country"
                      value={
                        advocate.country
                      }
                    />
                  )}

                  {advocate?.state && (
                    <MiniInfo
                      label="State"
                      value={
                        advocate.state
                      }
                    />
                  )}

                  {advocate?.city && (
                    <MiniInfo
                      label="City"
                      value={
                        advocate.city
                      }
                    />
                  )}

                  {advocate?.pincode && (
                    <MiniInfo
                      label="Pincode"
                      value={
                        advocate.pincode
                      }
                    />
                  )}
                </div>
              </section>

              {/* OFFICIAL CREDENTIALS & DOWNLOADS CARD */}
              <AdvocateCredentialsCard advocate={advocate} />

              {/* SERVICE & AVAILABILITY (SHOW ONLY IF REAL VALUES RETURNED) */}
              {(advocate?.callAvailability !== undefined || advocate?.isOnline !== undefined) && (
                <section className="rounded-[26px] border border-slate-200 bg-white p-5">
                  <SectionTitle
                    title="Service & Availability"
                    description="Consultation channel settings."
                  />
                  <div className="mt-4 space-y-3">
                    {advocate?.callAvailability !== undefined && (
                      <MiniInfo
                        label="Instant Calling"
                        value={advocate.callAvailability ? "Enabled" : "Disabled"}
                      />
                    )}
                    {advocate?.isOnline !== undefined && (
                      <MiniInfo
                        label="Online Status"
                        value={advocate.isOnline ? "Online" : "Offline"}
                      />
                    )}
                  </div>
                </section>
              )}
            </aside>
          </div>
        </div>
      </main>
      {showPreviewApprovalPopup && (
  <div
    className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/45 px-4 backdrop-blur-[2px]"
    onClick={() =>
      setShowPreviewApprovalPopup(
        false,
      )
    }
  >
    <motion.div
      initial={{
        opacity: 0,
        scale: 0.96,
        y: 8,
      }}
      animate={{
        opacity: 1,
        scale: 1,
        y: 0,
      }}
      onClick={(event) =>
        event.stopPropagation()
      }
      className="w-full max-w-sm rounded-[24px] border border-slate-200 bg-white p-6 shadow-[0_24px_70px_rgba(15,23,42,0.22)]"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
        <AlertCircle
          size={23}
        />
      </div>

      <h3 className="mt-5 text-lg font-extrabold tracking-tight text-slate-950">
        Profile Preview Unavailable
      </h3>

      <p className="mt-2 text-sm leading-6 text-slate-600">
        Your profile is not approved by Admin.
      </p>

      <button
        type="button"
        onClick={() =>
          setShowPreviewApprovalPopup(
            false,
          )
        }
        className="mt-6 min-h-[44px] w-full rounded-xl bg-slate-950 px-4 text-sm font-extrabold text-white outline-none transition hover:bg-slate-800 focus:outline-none focus-visible:outline-none"
      >
        Okay
      </button>
    </motion.div>
  </div>
)}

      {/* ENLARGED OFFICE PHOTO MODAL */}
      {enlargedOfficePhoto && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          onClick={() => setEnlargedOfficePhoto(null)}
        >
          <div
            className="relative max-w-2xl w-full rounded-2xl overflow-hidden bg-slate-900 p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setEnlargedOfficePhoto(null)}
              className="absolute top-4 right-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/70 text-white hover:bg-slate-950 transition"
            >
              <X size={18} />
            </button>
            <img
              src={getMediumImageUrl(enlargedOfficePhoto)}
              alt="Office Chamber Full"
              className="w-full max-h-[75vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}


      {/* Test Notice Modal */}
      <AdvocateTestNoticeModal
        isOpen={Boolean(testNoticeData)}
        onClose={() => setTestNoticeData(null)}
        testData={testNoticeData}
      />
    </>
  );
}

/* =========================================================================
   SMALL COMPONENTS
============================================================================ */

function SectionTitle({
  title,
  description,
}) {
  return (
    <div>
      <h2 className="text-[17px] font-extrabold tracking-tight text-slate-950">
        {title}
      </h2>

      {description && (
        <p className="mt-1 text-xs leading-5 text-slate-500">
          {description}
        </p>
      )}
    </div>
  );
}

function InfoItem({
  Icon,
  label,
  value,
}) {
  const text = cleanText(value);
  if (!text) return null;
  void Icon; // JSX component reference.
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-amber-600 shadow-sm">
          <Icon size={16} />
        </div>

        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
            {label}
          </p>

          <p className="mt-1.5 break-words text-sm font-bold leading-6 text-slate-700">
            {text}
          </p>
        </div>
      </div>
    </div>
  );
}

function MiniInfo({
  label,
  value,
}) {
  const text = cleanText(value);
  if (!text) return null;
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3">
      <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
        {label}
      </p>

      <p className="mt-1 text-sm font-bold text-slate-700">
        {text}
      </p>
    </div>
  );
}

function PricingItem({
  Icon,
  label,
  value,
}) {
  void Icon; // JSX component reference.
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.05] p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.06] text-amber-400">
          <Icon size={16} />
        </div>

        <p className="text-xs font-semibold text-slate-300">
          {label}
        </p>
      </div>

      <p className="text-sm font-extrabold text-white">
        {value}
      </p>
    </div>
  );
}