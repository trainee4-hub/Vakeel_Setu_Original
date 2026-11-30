import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { formatDurationHuman } from "@/shared/utils/formatDuration";
import { getSmallImageUrl } from "@shared/utils/imageUtils";

const MotionSection = motion.section;
import {
  AlertCircle,
  ArrowLeft,
  BriefcaseBusiness,
  CalendarCheck2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Copy,
  IndianRupee,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  User,
  Users,
  Video,
  X,
} from "lucide-react";

import {
  getAdvocateAppointments,
  completeAdvocateAppointment,
} from "../services/advocateBookingApi";
import CallPhoneButton from "../components/CallPhoneButton";

/* =========================================================================
   ADVOCATE BOOKINGS
   Real endpoint: GET /api/advocate/appointments?status=...
   Tabs: ALL, UPCOMING, PAST_DUE, COMPLETED, REFUNDED
============================================================================ */

const cleanText = (value) => {
  if (value === null || value === undefined) {
    return "";
  }
  return String(value).trim();
};

function BookingRefButton({ reference, className = "" }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleCopy = async (e) => {
    e.stopPropagation();
    if (!reference) return;

    let successful = false;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(reference);
        successful = true;
      } else {
        throw new Error("Clipboard API unavailable");
      }
    } catch {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = reference;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        successful = document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch {
        successful = false;
      }
    }

    if (successful) {
      setCopied(true);
      setFailed(false);
      setTimeout(() => setCopied(false), 2000);
    } else {
      setFailed(true);
      setCopied(false);
      setTimeout(() => setFailed(false), 2000);
    }
  };

  if (!reference) return null;

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? "Copied to clipboard" : failed ? "Failed to copy" : "Click to copy booking reference"}
      aria-label={`Copy booking reference ${reference}`}
      className={`group/ref inline-flex items-center gap-1 font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border transition cursor-pointer select-all focus:outline-none focus:ring-1 focus:ring-amber-500 ${
        copied
          ? "border-emerald-300 bg-emerald-50 text-emerald-700"
          : failed
          ? "border-rose-300 bg-rose-50 text-rose-700"
          : "border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200 hover:border-slate-300"
      } ${className}`}
    >
      {copied ? (
        <>
          <Check size={10} className="text-emerald-600 shrink-0" />
          <span>Copied</span>
        </>
      ) : failed ? (
        <>
          <AlertCircle size={10} className="text-rose-600 shrink-0" />
          <span>Failed</span>
        </>
      ) : (
        <>
          <Copy size={10} className="text-slate-400 group-hover/ref:text-slate-600 shrink-0" />
          <span>{reference}</span>
        </>
      )}
    </button>
  );
}

const getBookingId = (booking) =>
  booking?.bookingId ||
  booking?.id ||
  booking?._id ||
  null;

const getClient = (booking) =>
  booking?.user ||
  booking?.client ||
  null;

const getClientName = (booking) => {
  const client = getClient(booking);
  return (
    cleanText(client?.name) ||
    cleanText(client?.fullName) ||
    "Client"
  );
};

const getInitials = (name) => {
  const parts = cleanText(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (!parts.length) {
    return "CL";
  }

  return parts
    .map((part) => part[0])
    .join("")
    .toUpperCase();
};

const formatISTDate = (isoString) => {
  if (!isoString) return "—";
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return String(isoString);
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(d);
  } catch {
    return String(isoString);
  }
};

const formatISTStartTime = (startAt) => {
  if (!startAt) return "—";
  try {
    const start = new Date(startAt);
    if (Number.isNaN(start.getTime())) return "—";
    const startStr = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(start);
    return startStr;
  } catch {
    return "—";
  }
};

const formatISTTimeRange = (startAt, endAt, durationMinutes) => {
  if (!startAt) return "—";
  try {
    const start = new Date(startAt);
    if (Number.isNaN(start.getTime())) return "—";
    let end = endAt ? new Date(endAt) : null;
    if (!end && durationMinutes) {
      end = new Date(start.getTime() + Number(durationMinutes) * 60000);
    }

    const startStr = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(start);

    let endStr = "";
    if (end && !Number.isNaN(end.getTime())) {
      endStr = new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }).format(end);
    }

    const durationSuffix = durationMinutes ? ` · ${formatDurationHuman(durationMinutes, { subHourUnit: "min" })}` : "";
    return endStr ? `${startStr} – ${endStr}${durationSuffix}` : `${startStr}${durationSuffix}`;
  } catch {
    return "—";
  }
};

/**
 * Derived consultation state matching user side ("Pending" / "Completed")
 * and admin ("Consultation Pending" / "Consultation Completed").
 */
const getDerivedStatus = (booking) => {
  const isCompleted = Boolean(
    booking?.completedAt ||
    booking?.status === "COMPLETED" ||
    booking?.callStatus === "COMPLETED"
  );
  const isConfirmedOrPaid = ["CONFIRMED", "PAID"].includes(booking?.status);

  if (isCompleted) {
    return {
      label: "Completed",
      className: "border-emerald-200 bg-emerald-50 text-emerald-700",
      tone: "emerald",
    };
  }

  if (booking?.status === "REFUNDED" || booking?.status === "REFUND_PENDING") {
    return {
      label: "Refunded",
      className: "border-purple-200 bg-purple-50 text-purple-700",
      tone: "purple",
    };
  }

  if (booking?.status === "CANCELLED") {
    return {
      label: "Cancelled",
      className: "border-red-200 bg-red-50 text-red-600",
      tone: "red",
    };
  }

  if (isConfirmedOrPaid) {
    const isSlotPast = booking?.startAt
      ? new Date(booking.startAt).getTime() < Date.now()
      : false;

    if (isSlotPast) {
      return {
        label: "Past Due",
        className: "border-amber-200 bg-amber-50 text-amber-800",
        tone: "amber",
      };
    }

    return {
      label: "Upcoming",
      className: "border-blue-200 bg-blue-50 text-blue-700",
      tone: "blue",
    };
  }

  return {
    label: cleanText(booking?.status) || "Upcoming",
    className: "border-slate-200 bg-slate-50 text-slate-700",
    tone: "slate",
  };
};

/**
 * Check if booking can be marked complete:
 * 1. Paid/confirmed
 * 2. Not already completed
 * 3. Slot time has started or passed (never on bookings still in the future)
 */
const canMarkComplete = (booking) => {
  if (!booking) return false;
  const isPaidOrConfirmed = ["CONFIRMED", "PAID"].includes(booking?.status);
  const isNotCompleted =
    !booking?.completedAt &&
    booking?.status !== "COMPLETED" &&
    booking?.callStatus !== "COMPLETED";
  const slotStartedOrPassed = booking?.startAt
    ? new Date(booking.startAt).getTime() <= Date.now()
    : false;

  return isPaidOrConfirmed && isNotCompleted && slotStartedOrPassed;
};

const getMode = (booking) => {
  const raw = cleanText(
    booking?.consultationMode ||
    booking?.mode ||
    booking?.consultationType
  ).toUpperCase();

  if (raw.includes("VIDEO")) {
    return {
      type: "video",
      label: "Video Call",
      fullLabel: "Online Video Call",
      shortBadge: "Video",
      Icon: Video,
      badgeClass: "border-sky-300 bg-sky-50 text-sky-800 shadow-2xs font-extrabold",
      iconColor: "text-sky-600",
      avatarBg: "bg-sky-50 border-sky-200 text-sky-800",
      avatarBadgeBg: "bg-sky-500 text-white",
      cardBorder: "border-sky-200/90 bg-sky-50/50",
      detailIconBox: "border border-sky-200 bg-sky-100 text-sky-700",
      detailCardBg: "border-sky-200/80 bg-sky-50/60",
    };
  }

  if (raw.includes("PHONE") || raw.includes("VOICE") || raw.includes("CALL")) {
    return {
      type: "call",
      label: "Voice Call",
      fullLabel: "Direct Voice Call",
      shortBadge: "Voice",
      Icon: Phone,
      badgeClass: "border-purple-300 bg-purple-50 text-purple-800 shadow-2xs font-extrabold",
      iconColor: "text-purple-600",
      avatarBg: "bg-purple-50 border-purple-200 text-purple-800",
      avatarBadgeBg: "bg-purple-600 text-white",
      cardBorder: "border-purple-200/90 bg-purple-50/50",
      detailIconBox: "border border-purple-200 bg-purple-100 text-purple-700",
      detailCardBg: "border-purple-200/80 bg-purple-50/60",
    };
  }

  return {
    type: "in_person",
    label: "Personal Meeting",
    fullLabel: "In-Person Office Visit",
    shortBadge: "In-Person",
    Icon: BriefcaseBusiness,
    badgeClass: "border-emerald-300 bg-emerald-50 text-emerald-900 shadow-2xs font-black",
    iconColor: "text-emerald-700",
    avatarBg: "bg-emerald-50 border-emerald-200 text-emerald-800",
    avatarBadgeBg: "bg-emerald-600 text-white",
    cardBorder: "border-emerald-200/90 bg-emerald-50/50",
    detailIconBox: "border border-emerald-200 bg-emerald-100 text-emerald-800",
    detailCardBg: "border-emerald-200/80 bg-emerald-50/60",
  };
};

/* =========================================================================
   SKELETON
============================================================================ */

const Skeleton = ({ className = "" }) => (
  <div className={`animate-pulse rounded-xl bg-slate-200/80 ${className}`} />
);

const AdvocateBookingsSkeleton = () => (
  <main className="w-full max-w-none px-4 pb-16 pt-5 sm:px-5 sm:pt-6 lg:px-6 xl:px-8">
    <div className="w-full space-y-5 sm:space-y-6">
      <div className="rounded-[26px] border border-slate-200/70 bg-white p-6">
        <Skeleton className="h-6 w-36" />
        <Skeleton className="mt-4 h-8 w-72 max-w-full" />
        <Skeleton className="mt-3 h-4 w-[430px] max-w-full" />

        <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28 rounded-[20px]" />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 xl:gap-6">
        <div className="xl:col-span-5">
          <div className="rounded-[26px] border border-slate-200 bg-white p-4">
            <Skeleton className="h-11 w-full" />
            <div className="mt-4 space-y-3">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-28 rounded-2xl" />
              ))}
            </div>
          </div>
        </div>

        <div className="xl:col-span-7">
          <div className="min-h-[600px] rounded-[26px] border border-slate-200 bg-white p-6">
            <Skeleton className="h-14 w-14 rounded-2xl" />
            <Skeleton className="mt-5 h-6 w-52" />
            <Skeleton className="mt-3 h-4 w-72" />
            <Skeleton className="mt-8 h-24 w-full rounded-2xl" />
            <Skeleton className="mt-4 h-40 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    </div>
  </main>
);

/* =========================================================================
   AVATAR
============================================================================ */

const ClientAvatar = ({ booking, size = "md" }) => {
  const client = getClient(booking);
  const name = getClientName(booking);
  const mode = getMode(booking);

  const image =
    client?.smallPhotoUrl ||
    client?.mediumPhotoUrl ||
    client?.profilePhotoUrl ||
    client?.profileImage ||
    client?.avatar ||
    "";

  const sizeClass =
    size === "lg"
      ? "h-14 w-14 text-sm"
      : "h-11 w-11 text-xs";

  return (
    <div className="relative shrink-0">
      {image ? (
        <img
          src={getSmallImageUrl(image) || "/default-avatar.png"}
          alt={name}
          onError={(e) => {
            e.currentTarget.style.display = "none";
            const fallback = e.currentTarget.nextElementSibling;
            if (fallback) fallback.style.display = "flex";
          }}
          className={`${sizeClass} rounded-2xl object-cover ring-2 ${
            mode.type === "in_person"
              ? "ring-emerald-300"
              : mode.type === "video"
              ? "ring-sky-300"
              : "ring-purple-300"
          }`}
        />
      ) : null}
      <div
        style={{ display: image ? "none" : "flex" }}
        className={`${sizeClass} flex items-center justify-center rounded-2xl border font-extrabold transition-colors ${mode.avatarBg}`}
      >
        {getInitials(name)}
      </div>

      {/* Mini Mode Icon Badge attached to avatar */}
      <span
        title={mode.label}
        className={`absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white shadow-xs ${mode.avatarBadgeBg}`}
      >
        <mode.Icon size={8} strokeWidth={3} />
      </span>
    </div>
  );
};

/* =========================================================================
   MAIN COMPONENT
============================================================================ */

export default function AdvocateBookings() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const initialId =
    searchParams.get("id") ||
    searchParams.get("bookingId") ||
    location.state?.selectedId ||
    null;

  const [tab, setTab] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(initialId);
  const [showMobileDetail, setShowMobileDetail] = useState(Boolean(initialId));

  const [appointments, setAppointments] = useState([]);
  const [counts, setCounts] = useState({
    ALL: 0,
    UPCOMING: 0,
    PAST_DUE: 0,
    COMPLETED: 0,
    REFUNDED: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  /* Mark as complete flow state */
  const [confirmBooking, setConfirmBooking] = useState(null);
  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState(null);
  const [successToast, setSuccessToast] = useState(null);

  const loadAppointments = useCallback(async (selectedTab, isManual = false) => {
    if (isManual) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    const startTime = Date.now();
    try {
      const res = await getAdvocateAppointments(
        {
          status: selectedTab,
          page: 1,
          limit: 50,
          _t: Date.now(),
        },
        { forceRefresh: true, cache: false },
      );

      if (res?.success) {
        setAppointments(res.appointments || []);
        if (res.counts) {
          setCounts(res.counts);
        }
      } else {
        throw new Error(res?.message || "Failed to load bookings");
      }
    } catch (err) {
      setError(err?.message || "Could not load consultation bookings.");
    } finally {
      const elapsed = Date.now() - startTime;
      if (isManual && elapsed < 400) {
        await new Promise((r) => setTimeout(r, 400 - elapsed));
      }
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAppointments(tab);
  }, [loadAppointments, tab]);

  useEffect(() => {
    const paramId =
      searchParams.get("id") ||
      searchParams.get("bookingId") ||
      location.state?.selectedId;
    if (paramId) {
      setSelectedId(paramId);
      setShowMobileDetail(true);
    }
  }, [searchParams, location.state]);

  const handleSelectBooking = (id) => {
    setSelectedId(id);
    setShowMobileDetail(true);
    if (window.innerWidth < 1280) {
      setTimeout(() => {
        window.scrollTo({ top: 120, behavior: "smooth" });
      }, 50);
    }
  };

  /* =========================================================================
     MARK AS COMPLETED ACTION
  ========================================================================== */

  const handleConfirmComplete = async () => {
    if (!confirmBooking) return;
    const targetId = confirmBooking.id || confirmBooking.bookingId;
    setCompleting(true);
    setCompleteError(null);
    try {
      const res = await completeAdvocateAppointment(targetId);
      if (res?.success) {
        const completedRef = confirmBooking.bookingId || "Booking";
        setConfirmBooking(null);
        setSuccessToast(`Consultation ${completedRef} marked as completed.`);
        setTimeout(() => setSuccessToast(null), 5000);
        await loadAppointments(tab);
      } else {
        throw new Error(res?.message || "Failed to mark consultation complete.");
      }
    } catch (err) {
      setCompleteError(err?.message || "Failed to mark consultation complete.");
    } finally {
      setCompleting(false);
    }
  };

  /* =========================================================================
     FILTER & SORT — ONE RULE PER TAB
     - UPCOMING tab: soonest slot FIRST (startAt ascending)
     - ALL OTHER TABS (ALL, PAST_DUE, COMPLETED, REFUNDED): newest booking FIRST (confirmedAt descending)
     - Stable tiebreaker: String(a.id || a.bookingId).localeCompare(String(b.id || b.bookingId))
  ========================================================================== */

  const filteredBookings = useMemo(() => {
    let list = appointments;

    const query = search.trim().toLowerCase();
    if (query) {
      list = list.filter((booking) => {
        const client = getClient(booking);
        const searchable = [
          getClientName(booking),
          cleanText(booking?.bookingId),
          cleanText(booking?.subject),
          cleanText(client?.phone),
          cleanText(client?.email),
          cleanText(booking?.mode),
          cleanText(booking?.status),
        ]
          .join(" ")
          .toLowerCase();

        return searchable.includes(query);
      });
    }

    const sorted = [...list].sort((a, b) => {
      const idA = String(a?.id || a?.bookingId || "");
      const idB = String(b?.id || b?.bookingId || "");

      if (tab === "UPCOMING") {
        // Soonest slot first (startAt ascending)
        const timeA = a?.startAt ? new Date(a.startAt).getTime() : Number.POSITIVE_INFINITY;
        const timeB = b?.startAt ? new Date(b.startAt).getTime() : Number.POSITIVE_INFINITY;
        if (timeA !== timeB) return timeA - timeB;
        return idA.localeCompare(idB);
      }

      // Every other tab (ALL, PAST_DUE, COMPLETED, REFUNDED): newest booking first (confirmedAt descending)
      const dateA = new Date(a?.confirmedAt || a?.payment?.paidAt || a?.createdAt || 0).getTime();
      const dateB = new Date(b?.confirmedAt || b?.payment?.paidAt || b?.createdAt || 0).getTime();
      if (dateB !== dateA) return dateB - dateA;
      return idA.localeCompare(idB);
    });

    return sorted;
  }, [appointments, search, tab]);

  /* =========================================================================
     SELECTED BOOKING
  ========================================================================== */

  const selectedBooking = useMemo(() => {
    if (selectedId) {
      const match = appointments.find(
        (b) => String(getBookingId(b)) === String(selectedId),
      );
      if (match) return match;
    }
    return filteredBookings[0] || null;
  }, [appointments, filteredBookings, selectedId]);

  /* =========================================================================
     TODAY COUNT (CALCULATED IN IST)
  ========================================================================== */

  const todayCount = useMemo(() => {
    const todayIST = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    return appointments.filter((booking) => {
      if (!booking?.startAt) return false;
      try {
        const itemIST = new Intl.DateTimeFormat("en-IN", {
          timeZone: "Asia/Kolkata",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(new Date(booking.startAt));
        return itemIST === todayIST;
      } catch {
        return false;
      }
    }).length;
  }, [appointments]);

  /* =========================================================================
     TABS CONFIGURATION (MATCHES API VALUES)
  ========================================================================== */

  const tabs = [
    { id: "ALL", label: "All", count: counts.ALL ?? appointments.length },
    { id: "UPCOMING", label: "Upcoming", count: counts.UPCOMING ?? 0 },
    { id: "PAST_DUE", label: "Past Due", count: counts.PAST_DUE ?? 0 },
    { id: "COMPLETED", label: "Completed", count: counts.COMPLETED ?? 0 },
  ];

  /* =========================================================================
     PAGE RENDER
  ========================================================================== */

  if (loading && !appointments.length) {
    return <AdvocateBookingsSkeleton />;
  }

  return (
    <main className="w-full max-w-none px-4 pb-16 pt-5 sm:px-5 sm:pt-6 lg:px-6 xl:px-8">
      <div className="w-full space-y-5 sm:space-y-6">
        {/* ===============================================================
            HEADER
        =============================================================== */}
        <MotionSection
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-[26px] border border-slate-200/70 bg-white px-5 py-5 shadow-[0_14px_45px_rgba(15,23,42,0.05)] sm:px-6 sm:py-6"
        >
          <div className="pointer-events-none absolute right-0 top-0 h-full w-80 bg-gradient-to-l from-amber-50/80 to-transparent" />

          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-100 bg-amber-50 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.1em] text-amber-700">
                <CalendarDays size={13} />
                Advocate Schedule
              </div>

              <h1 className="mt-4 text-[24px] font-extrabold tracking-[-0.035em] text-slate-950 sm:text-[29px]">
                Consultation Bookings
              </h1>

              <p className="mt-1.5 max-w-2xl text-[14px] leading-6 text-slate-500 sm:text-[15px]">
                Review upcoming client consultations, past due sessions and booking details from one place.
              </p>

              <div className="mt-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                  <ShieldCheck size={13} />
                  Live Advocate Workspace
                </span>
              </div>
            </div>
          </div>

          {/* =============================================================
              FOUR STAT COUNTERS (WIRED TO REAL DATA)
          ============================================================= */}
          <div className="relative mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <BookingStat
              Icon={CalendarDays}
              label="Today"
              value={todayCount}
              tone="amber"
            />

            <BookingStat
              Icon={Clock3}
              label="Upcoming"
              value={counts.UPCOMING ?? 0}
              tone="blue"
            />

            <BookingStat
              Icon={AlertCircle}
              label="Past Due (Missed)"
              value={counts.PAST_DUE ?? 0}
              tone="violet"
            />

            <BookingStat
              Icon={CalendarCheck2}
              label="Completed"
              value={counts.COMPLETED ?? 0}
              tone="emerald"
            />
          </div>
        </MotionSection>

        {/* ===============================================================
            SUCCESS NOTIFICATION
        =============================================================== */}
        {successToast && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800 shadow-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
              <span>{successToast}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessToast(null)}
              className="text-emerald-600 hover:text-emerald-800"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* ===============================================================
            ERROR BANNER
        =============================================================== */}
        {error && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-amber-600" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-amber-900">
                Booking information could not be refreshed
              </p>
              <p className="mt-0.5 text-xs leading-5 text-amber-700">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => loadAppointments(tab, true)}
              className="shrink-0 text-xs font-extrabold text-amber-700 hover:text-amber-900"
            >
              Retry
            </button>
          </div>
        )}

        {/* ===============================================================
            TOOLBAR (TABS + SEARCH)
        =============================================================== */}
        <section className="rounded-[22px] border border-slate-200/80 bg-white p-3 shadow-[0_8px_30px_rgba(15,23,42,0.03)] sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex gap-2 overflow-x-auto pb-1 lg:pb-0">
              {tabs.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setShowMobileDetail(false);
                    }}
                    className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl px-3.5 text-xs font-bold transition ${
                      active
                        ? "bg-slate-950 text-white shadow-sm"
                        : "border border-slate-200 bg-white text-slate-600 hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700"
                    }`}
                  >
                    {item.label}
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold ${
                        active
                          ? "bg-white/10 text-white"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-[320px]">
              <Search
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by client, ID, subject..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:ring-4 focus:ring-amber-500/10"
              />
            </div>
          </div>
        </section>

        {/* ===============================================================
            BOOKINGS WORKSPACE
        =============================================================== */}
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12 xl:gap-6">
          {/* =============================================================
              BOOKINGS LIST (LEFT)
          ============================================================= */}
          <section
            className={`${
              showMobileDetail ? "hidden xl:flex" : "flex"
            } h-[580px] sm:h-[620px] xl:h-[640px] max-h-[78vh] flex-col overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.035)] xl:col-span-5 xl:sticky xl:top-6`}
          >
            <div className="shrink-0 flex items-center justify-between gap-4 border-b border-slate-100 px-4 py-3.5 sm:px-5">
              <div>
                <h2 className="text-[16px] font-extrabold text-slate-950">
                  {tabs.find((t) => t.id === tab)?.label || "All"} Consultation
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {filteredBookings.length}{" "}
                  {filteredBookings.length === 1 ? "booking" : "bookings"}
                </p>
              </div>

              <button
                type="button"
                disabled={loading || refreshing}
                onClick={() => loadAppointments(tab, true)}
                aria-label="Refresh bookings"
                title="Refresh bookings"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw
                  size={14}
                  className={loading || refreshing ? "animate-spin text-amber-600" : "text-slate-500"}
                />
                Refresh
              </button>
            </div>

            {/* SCROLLABLE LIST WITH RIGHT-SIDE SCROLLBAR */}
            <div className="min-h-0 flex-1 overflow-y-auto p-2.5 sm:p-3.5 pb-8 scrollbar-thin pr-2 space-y-2.5">
              {filteredBookings.length ? (
                filteredBookings.map((booking, index) => {
                  const id = getBookingId(booking);
                  const currentId = getBookingId(selectedBooking);
                  const selected = String(id) === String(currentId);
                  const mode = getMode(booking);
                  const status = getDerivedStatus(booking);
                  const client = getClient(booking);
                  const clientName = getClientName(booking);
                  const markable = canMarkComplete(booking);

                  return (
                    <div
                      key={id || `booking-${index}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleSelectBooking(id)}
                      onKeyDown={(e) => {
                        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                          e.preventDefault();
                          handleSelectBooking(id);
                        }
                      }}
                      className={`group mb-2 flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-all last:mb-0 cursor-pointer ${
                        selected
                          ? "border-amber-300 bg-amber-50/70 shadow-sm"
                          : "border-slate-100 bg-white hover:border-slate-200 hover:bg-slate-50/60"
                      }`}
                    >
                      <ClientAvatar booking={booking} />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate text-sm font-extrabold text-slate-900">
                            {clientName}
                          </p>

                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-extrabold ${status.className}`}
                          >
                            {status.label}
                          </span>
                        </div>

                        {Boolean(booking.subject) && (
                          <p className="mt-1 truncate text-xs font-medium text-slate-600">
                            {booking.subject}
                          </p>
                        )}

                        {/* Date, Time & Mode Badge */}
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays size={12} className="text-amber-500 shrink-0" />
                              <span>{formatISTDate(booking.scheduledAt || booking.startAt)}</span>
                            </span>

                            <span className="text-slate-300">•</span>

                            <span className="inline-flex items-center gap-1 font-mono text-slate-600">
                              <Clock3 size={11} className="text-blue-500 shrink-0" />
                              <span>{formatISTStartTime(booking.scheduledAt || booking.startAt)}</span>
                            </span>
                          </div>

                          <span
                            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-tight ${mode.badgeClass}`}
                          >
                            <mode.Icon size={11} className={mode.iconColor} />
                            <span>{mode.label}</span>
                          </span>
                        </div>

                        {/* Tappable client phone, consultation fee, and action row */}
                        <div className="mt-2.5 pt-2 border-t border-slate-100/80 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              {client?.phone ? (
                                <div className="flex items-center gap-1.5 sm:gap-2">
                                  <CallPhoneButton phone={client.phone} clientName={clientName} size="sm" />
                                  <a
                                    href={`tel:${client.phone}`}
                                    onClick={(e) => e.stopPropagation()}
                                    aria-label={`Call ${clientName} at ${client.phone}`}
                                    title={`Call ${client.phone}`}
                                    className="font-mono text-xs font-bold text-slate-800 hover:text-amber-600 hover:underline transition-colors truncate"
                                  >
                                    {client.phone}
                                  </a>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400 font-medium">—</span>
                              )}
                            </div>

                            <div className="text-right shrink-0 rounded-lg border border-slate-100 bg-slate-50/80 px-2 py-0.5">
                              <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider block leading-none mb-0.5">
                                Fee
                              </span>
                              <span className="font-extrabold text-slate-900 text-xs">
                                ₹{Number(booking.fee || 0).toLocaleString("en-IN")}
                              </span>
                            </div>
                          </div>

                          {markable && (
                            <div className="pt-0.5">
                              <span
                                role="button"
                                tabIndex={0}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCompleteError(null);
                                  setConfirmBooking(booking);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.stopPropagation();
                                    setCompleteError(null);
                                    setConfirmBooking(booking);
                                  }
                                }}
                                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 py-1.5 px-3 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 active:scale-[0.99] cursor-pointer"
                              >
                                <CheckCircle2 size={13} className="text-emerald-600" />
                                Mark as Completed
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <ChevronRight
                        size={16}
                        className={`mt-3 shrink-0 transition ${
                          selected
                            ? "text-amber-500"
                            : "text-slate-300 group-hover:translate-x-0.5"
                        }`}
                      />
                    </div>
                  );
                })
              ) : (
                <div className="flex h-full min-h-[460px] flex-col items-center justify-center px-6 py-10 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-100 bg-amber-50 text-amber-600">
                    <CalendarDays size={23} />
                  </div>

                  <h3 className="mt-4 text-sm font-extrabold text-slate-950">
                    No bookings found
                  </h3>

                  <p className="mt-2 max-w-xs text-xs leading-5 text-slate-500">
                    {search
                      ? "Try changing your search query or tab."
                      : "No consultation bookings found for this category."}
                  </p>
                </div>
              )}
            </div>

            {/* ANCHOR FOOTER STRIP */}
            <div className="shrink-0 flex items-center justify-between border-t border-slate-100 bg-slate-50/80 px-4 py-2.5 text-xs rounded-b-[26px]">
              <span className="font-medium text-[11px] text-slate-500">
                Total {filteredBookings.length} {filteredBookings.length === 1 ? "booking" : "bookings"}
              </span>
              
            </div>
          </section>

          {/* =============================================================
              BOOKING DETAILS (RIGHT PANEL)
          ============================================================= */}
          <section
            className={`${
              showMobileDetail ? "block" : "hidden xl:block"
            } self-start rounded-[26px] border border-slate-200/80 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.035)] xl:col-span-7 xl:sticky xl:top-6`}
          >
            {/* Mobile / Tablet back navigation button */}
            {selectedBooking && (
              <div className="xl:hidden sticky top-0 z-20 flex items-center justify-between border-b border-slate-100 bg-white/95 px-4 py-3 backdrop-blur-md rounded-t-[26px]">
                <button
                  type="button"
                  onClick={() => setShowMobileDetail(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 transition hover:bg-slate-100 active:scale-95"
                >
                  <ArrowLeft size={14} className="text-slate-600" />
                  <span>Back to consultations</span>
                </button>

                <span className="truncate text-xs font-semibold text-slate-500 max-w-[160px]">
                  {getClientName(selectedBooking)}
                </span>
              </div>
            )}

            {selectedBooking ? (
              <BookingDetails
                booking={selectedBooking}
                onInitiateComplete={(b) => {
                  setCompleteError(null);
                  setConfirmBooking(b);
                }}
                completing={completing}
              />
            ) : (
              <div className="flex min-h-[500px] flex-col items-center justify-center px-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-100 bg-amber-50 text-amber-600">
                  <CalendarCheck2 size={24} />
                </div>

                <h2 className="mt-4 text-lg font-extrabold text-slate-950">
                  Select a consultation
                </h2>

                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                  Choose a booking from the list to review client contact details, schedule and instructions.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* ===============================================================
          CONFIRMATION MODAL FOR "MARK AS COMPLETED"
      =============================================================== */}
      {confirmBooking && (
        <div
          className="fixed inset-0 z-[800] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => !completing && setConfirmBooking(null)}
        >
          <div
            className="relative w-full max-w-md overflow-hidden rounded-[24px] border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-100 bg-emerald-50 text-emerald-600">
                <CheckCircle2 size={24} />
              </div>

              {!completing && (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmBooking(null);
                    setCompleteError(null);
                  }}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            <h3 className="mt-4 text-lg font-extrabold text-slate-950">
              Mark Consultation as Completed?
            </h3>

            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              Confirm that you have completed this consultation session with the client.
            </p>

            <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Client:</span>
                <span className="font-bold text-slate-900">{getClientName(confirmBooking)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Reference:</span>
                <span className="font-mono font-bold text-slate-900">{confirmBooking.bookingId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Slot Time:</span>
                <span className="font-semibold text-slate-800">
                  {formatISTDate(confirmBooking.scheduledAt || confirmBooking.startAt)} • {formatISTStartTime(confirmBooking.scheduledAt || confirmBooking.startAt)}
                </span>
              </div>
              {Boolean(confirmBooking.subject) && (
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Subject:</span>
                  <span className="font-semibold text-slate-800">{confirmBooking.subject}</span>
                </div>
              )}
            </div>

            {/* <p className="mt-3 text-[11px] leading-relaxed text-amber-800 bg-amber-50 border border-amber-200/70 rounded-xl p-2.5 font-medium">
              ⚠️ This action is permanent and cannot be undone from the UI. Once marked complete, this consultation will be displayed as Completed across client, advocate, and admin dashboards.
            </p> */}

            {completeError && (
              <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
                {completeError}
              </div>
            )}

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                disabled={completing}
                onClick={() => {
                  setConfirmBooking(null);
                  setCompleteError(null);
                }}
                className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={completing}
                onClick={handleConfirmComplete}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {completing ? (
                  <>
                    <RefreshCw size={15} className="animate-spin" />
                    Completing...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} />
                    Confirm Complete
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

/* =========================================================================
   STAT CARD
============================================================================ */

function BookingStat(props) {
  const tones = {
    amber: "border-amber-100 bg-amber-50/60 text-amber-600",
    blue: "border-blue-100 bg-blue-50/60 text-blue-600",
    violet: "border-violet-100 bg-violet-50/60 text-violet-600",
    emerald: "border-emerald-100 bg-emerald-50/60 text-emerald-600",
  };

  return (
    <div
      className={`rounded-[20px] border p-4 ${
        tones[props.tone] || tones.amber
      }`}
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-sm">
        <props.Icon size={17} />
      </div>

      <p className="mt-4 text-xs font-semibold text-slate-500">{props.label}</p>

      <p className="mt-1 text-xl font-extrabold tracking-tight text-slate-950">
        {props.value}
      </p>
    </div>
  );
}

/* =========================================================================
   DETAIL PANEL
============================================================================ */

function BookingDetails({ booking, onInitiateComplete, completing }) {
  const client = getClient(booking);
  const clientName = getClientName(booking);
  const mode = getMode(booking);
  const status = getDerivedStatus(booking);
  const markable = canMarkComplete(booking);
  const isCompleted = Boolean(
    booking?.completedAt ||
    booking?.status === "COMPLETED" ||
    booking?.callStatus === "COMPLETED"
  );

  const phone = cleanText(client?.phone);
  const email = cleanText(client?.email);
  const meetingUrl = cleanText(
    booking?.meetingUrl ||
    booking?.joinLink ||
    booking?.videoCallLink ||
    booking?.videoCall?.joinUrl ||
    booking?.consultationMeetingUrl
  );

  return (
    <div className="p-5 sm:p-6 lg:p-7">
      {/* CLIENT HEADER */}
      <div className="flex flex-col gap-5 border-b border-slate-100 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <ClientAvatar booking={booking} size="lg" />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-xl font-extrabold tracking-tight text-slate-950">
                {clientName}
              </h2>

              <span
                className={`rounded-full border px-2.5 py-1 text-[10px] font-extrabold ${status.className}`}
              >
                {status.label}
              </span>
            </div>

            {Boolean(cleanText(booking?.subject)) && (
              <p className="mt-1 text-sm font-semibold text-slate-500">
                {cleanText(booking?.subject)}
              </p>
            )}

            {booking.bookingId && (
              <div className="mt-1 flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-500">Ref:</span>
                <BookingRefButton reference={booking.bookingId} />
              </div>
            )}
          </div>
        </div>

        {/* CALL / EMAIL / MARK COMPLETE ACTIONS */}
        <div className="flex flex-wrap items-center gap-2">
          {markable && (
            <button
              type="button"
              disabled={completing}
              onClick={() => onInitiateComplete(booking)}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
            >
              <CheckCircle2 size={16} />
              Mark as Completed
            </button>
          )}

          {isCompleted && (
            <span className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-extrabold text-emerald-800">
              <CheckCircle2 size={15} className="text-emerald-600" />
              Completed
            </span>
          )}

          {meetingUrl && (
            <a
              href={meetingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Video size={15} />
              Join Video Call
            </a>
          )}

          {phone && (
            <a
              href={`tel:${phone}`}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-sm font-extrabold text-slate-950 shadow-sm transition hover:bg-amber-400"
            >
              <Phone size={15} />
              Call Client
            </a>
          )}

          {email && (
            <a
              href={`mailto:${email}`}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700"
            >
              <Mail size={15} />
              Email
            </a>
          )}
        </div>
      </div>

      {/* SCHEDULE CARDS (IST) */}
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4 transition-all">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-200 bg-amber-100 text-amber-700 shadow-2xs">
            <CalendarDays size={17} />
          </div>

          <p className="mt-3 text-[10px] font-extrabold uppercase tracking-[0.1em] text-amber-900/60">
            Date
          </p>

          <p className="mt-1 text-sm font-black text-slate-900">
            {formatISTDate(booking.scheduledAt || booking.startAt)}
          </p>
        </div>

        <div className="rounded-2xl border border-blue-200/80 bg-blue-50/40 p-4 transition-all">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-200 bg-blue-100 text-blue-700 shadow-2xs">
            <Clock3 size={17} />
          </div>

          <p className="mt-3 text-[10px] font-extrabold uppercase tracking-[0.1em] text-blue-900/60">
            Time
          </p>

          <p className="mt-1 text-sm font-black text-slate-900">
            {formatISTStartTime(booking.scheduledAt || booking.startAt)}
          </p>
        </div>

        <div className={`rounded-2xl border ${mode.cardBorder} p-4 transition-all`}>
          <div className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-2xs ${mode.detailIconBox}`}>
            <mode.Icon size={17} />
          </div>

          <div className="mt-3 flex items-center justify-between">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-slate-500">
              Consultation Mode
            </p>
            <span className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide border ${mode.badgeClass}`}>
              {mode.shortBadge}
            </span>
          </div>

          <p className="mt-1 text-sm font-black text-slate-950">
            {mode.label}
          </p>
        </div>
      </div>

      {/* CLIENT CONTACT & CONSULTATION INFORMATION */}
      <section className="mt-5 rounded-[22px] border border-amber-200/70 bg-amber-50/25 p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BriefcaseBusiness size={17} className="text-amber-600" />
            <h3 className="text-sm font-extrabold text-slate-950">
              Client & Consultation Information
            </h3>
          </div>

          {/* Prominent High-Contrast Mode Badge */}
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-black shadow-xs ${mode.badgeClass}`}
          >
            <mode.Icon size={13} className={mode.iconColor} />
            <span>{mode.fullLabel}</span>
          </span>
        </div>

        {/* PHONE NUMBER - CLEAR FOCAL POINT */}
        <div className="mt-4 pb-4 border-b border-slate-200/70">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
            Phone Number
          </p>
          {phone ? (
            <div className="mt-1.5 flex items-center gap-2.5">
              <CallPhoneButton phone={phone} clientName={clientName} size="lg" />
              <a
                href={`tel:${phone}`}
                onClick={(e) => e.stopPropagation()}
                aria-label={`Call ${clientName} at ${phone}`}
                title={`Call ${phone}`}
                className="font-mono text-xl sm:text-2xl font-black tracking-tight text-slate-950 hover:text-amber-600 transition"
              >
                {phone}
              </a>
            </div>
          ) : (
            <p className="mt-1 text-sm text-slate-500">—</p>
          )}
        </div>

        {/* REMAINING FIELDS - BALANCED (3 COLUMNS) */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200/60 bg-white/80 p-3">
            <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
              <User size={12} className="text-slate-500" />
              <span>Client Name</span>
            </div>
            <p className="mt-1 text-sm font-extrabold text-slate-900 truncate">
              {clientName}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/60 bg-white/80 p-3">
            <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
              <Mail size={12} className="text-blue-500" />
              <span>Email Address</span>
            </div>
            {email ? (
              <a
                href={`mailto:${email}`}
                aria-label={`Email client at ${email}`}
                title={`Email ${email}`}
                className="mt-1 inline-flex items-center gap-1 text-sm font-extrabold text-slate-900 hover:text-amber-600 hover:underline truncate max-w-full"
              >
                <span className="truncate">{email}</span>
              </a>
            ) : (
              <p className="mt-1 text-sm text-slate-500">—</p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200/60 bg-white/80 p-3">
            <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
              <IndianRupee size={12} className="text-emerald-600" />
              <span>Consultation Fee</span>
            </div>
            <p className="mt-1 text-sm font-black text-slate-900">
              ₹{Number(booking.fee || 0).toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        {/* IN-PERSON OFFICE NOTICE */}
        {mode.type === "in_person" && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50/70 p-3 text-xs text-emerald-950">
            <MapPin size={16} className="mt-0.5 shrink-0 text-emerald-700" />
            <div>
              <p className="font-extrabold text-emerald-900">Physical Office Visit</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-emerald-800">
                Client will arrive in-person at your registered office location for this appointment.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* CONFIRMATION / WORKSPACE NOTE */}
      {/* <div className="mt-6 flex items-start gap-3 rounded-[22px] border border-blue-100 bg-blue-50/60 p-4">
        <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-blue-600" />
        <div>
          <p className="text-xs font-extrabold text-blue-900">
            Booking Workspace Connected
          </p>
          <p className="mt-1 text-xs leading-5 text-blue-700">
            Consultations are loaded directly from your authenticated advocate account via{" "}
            <code className="font-mono font-bold">/api/advocate/appointments</code>.
          </p>
        </div>
      </div> */}
    </div>
  );
}