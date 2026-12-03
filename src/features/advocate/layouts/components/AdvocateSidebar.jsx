import { useEffect, useState } from "react";
import {
  Bell,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Crown,
  FileText,
  Gavel,
  HelpCircle,
  LayoutDashboard,
  Library,
  LogOut,
  MessageSquare,
  Scale,
  Settings,
  Shield,
  UserRound,
  UserRoundPlus,
  Wallet,
} from "lucide-react";
import { getSmallImageUrl } from "@shared/utils/imageUtils";
import LanguageTranslator from "@/app/layouts/LanguageTranslator";

const cleanText = (value) => {
  if (
    value === null ||
    value === undefined
  ) {
    return "";
  }

  return String(value).trim();
};

const getAdvocateName = (advocate) =>
  cleanText(advocate?.fullName) ||
  cleanText(advocate?.name) ||
  "Advocate";

const getInitials = (name) => {
  const parts = cleanText(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (!parts.length) {
    return "AD";
  }

  return parts
    .map((part) => part[0])
    .join("")
    .toUpperCase();
};

/* =========================================================
   AVATAR
========================================================= */

const AdvocateAvatar = ({
  advocate,
}) => {
  const name =
    getAdvocateName(advocate);

  const photo =
    advocate?.smallPhotoUrl ||
    advocate?.mediumPhotoUrl ||
    advocate?.profilePhotoUrl ||
    advocate?.profileImage ||
    advocate?.avatar ||
    "";

  if (photo) {
    return (
      <img
        src={getSmallImageUrl(photo) || "/default-avatar.png"}
        alt={name}
        className="h-11 w-11 shrink-0 rounded-2xl object-cover ring-1 ring-white/10"
        onError={(e) => {
          e.currentTarget.style.display = "none";
          const fallback = e.currentTarget.nextElementSibling;
          if (fallback) fallback.style.display = "flex";
        }}
      />
    );
  }

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-400/20 bg-amber-500/10 text-xs font-extrabold text-amber-400">
      {getInitials(name)}
    </div>
  );
};

/* =========================================================
   SIDEBAR
========================================================= */

export default function AdvocateSidebar({
  advocate,
  currentPath,
  mobile = false,
  onNavigate,
  onLogout,
}) {
  const navigation = [
    {
      label: "Dashboard",
      path: "/advocate/dashboard",
      Icon: LayoutDashboard,
    },
    {
      label: "My Bookings",
      path: "/advocate/bookings",
      Icon: CalendarDays,
    },
    {
      label: "Earnings & Payouts",
      path: "/advocate/earnings",
      Icon: Wallet,
    },
    {
      label: "My Team",
      path: "/advocate/team",
      Icon: UserRoundPlus,
    },
    {
      label: "Profile",
      path: "/advocate/profile",
      Icon: UserRound,
    },
    {
      label: "Account Settings",
      path: "/advocate/account-settings",
      Icon: Settings,
    },
    {
      label: "Legal Hub",
      path: "/advocate/legal-hub",
      Icon: BookOpen,
      children: [
        { label: "Rights", path: "/advocate/legal-hub/rights", Icon: Gavel },
        { label: "Articles", path: "/advocate/legal-hub/articles", Icon: FileText },
        { label: "Guides", path: "/advocate/legal-hub/guides", Icon: BookOpen },
        { label: "IPC", path: "/advocate/legal-hub/ipc", Icon: Scale },
        { label: "BNS", path: "/advocate/legal-hub/bns", Icon: Shield },
        { label: "Law Library", path: "/advocate/legal-hub/law-library", Icon: Library },
        { label: "Updates", path: "/advocate/legal-hub/updates", Icon: Bell },
      ],
    },
    {
      label: "My Help Requests",
      path: "/advocate/help-requests",
      Icon: HelpCircle,
    },
  ];

  const [legalHubOpen, setLegalHubOpen] = useState(() =>
    Boolean(currentPath?.startsWith("/advocate/legal-hub")),
  );

  useEffect(() => {
    if (currentPath?.startsWith("/advocate/legal-hub")) {
      setLegalHubOpen(true);
    }
  }, [currentPath]);

  /* =======================================================
     ACTIVE ROUTE
  ======================================================= */

  const isItemActive = (
    item,
  ) => {
    if (!currentPath) {
      return false;
    }

    if (
      item.path ===
      "/advocate/dashboard"
    ) {
      return (
        currentPath ===
        "/advocate/dashboard"
      );
    }

    return (
      currentPath === item.path ||
      currentPath.startsWith(
        `${item.path}/`,
      )
    );
  };

  /* =======================================================
     NAVIGATE
  ======================================================= */

  const handleNavigation = (
    path,
  ) => {
    if (
      typeof onNavigate ===
      "function"
    ) {
      onNavigate(path);
    }
  };

  return (
    <aside
      className={
        mobile
          ? "flex h-full w-full flex-col bg-slate-950 text-white"
          : "fixed inset-y-0 left-0 z-40 hidden w-[280px] flex-col bg-slate-950 text-white lg:flex"
      }
    >
      {/* ===================================================
          BRAND
      =================================================== */}

      <div className="flex h-[76px] shrink-0 items-center border-b border-white/[0.06] px-4">
        <button
          type="button"
          onClick={() =>
            handleNavigation(
              "/advocate/dashboard",
            )
          }
          className="flex min-w-0 items-center gap-3 rounded-xl px-1 py-1 text-left"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/10">
            <Scale
              size={21}
              strokeWidth={2.2}
            />
          </div>

          <div className="min-w-0">
            <p
              className="notranslate truncate text-[15px] font-extrabold tracking-tight text-white"
              translate="no"
            >
              Vakeel
              <span className="text-amber-400">
                Setu
              </span>
            </p>

            <p className="mt-0.5 truncate text-[10px] font-bold uppercase tracking-[0.13em] text-slate-500">
              Advocate Workspace
            </p>
          </div>
        </button>
      </div>

      {/* ===================================================
          ADVOCATE PROFILE
      =================================================== */}

      <div className="px-3 pt-4">
        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.045] p-3">
          <div className="flex min-w-0 items-center gap-3">
            <AdvocateAvatar
              advocate={advocate}
            />

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">
                {getAdvocateName(
                  advocate,
                )}
              </p>

              <div className="mt-1 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />

                <span className="truncate text-[11px] font-medium text-slate-400">
                  Advocate Account
                </span>
              </div>
            </div>

            <CheckCircle2
              size={17}
              className="shrink-0 text-amber-400"
            />
          </div>
        </div>
      </div>

      {/* ===================================================
          NAVIGATION
      =================================================== */}

      <nav className="mt-4 flex-1 space-y-1 overflow-y-auto px-3 pb-3">
        {navigation.map(
          (item) => {
            const active =
              isItemActive(item);

            const Icon =
              item.Icon;

            if (item.children?.length) {
              return (
                <div key={item.path} className="space-y-1">
                  <button
                    type="button"
                    aria-expanded={legalHubOpen}
                    onClick={() => setLegalHubOpen((prev) => !prev)}
                    className={`group relative flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition-all duration-200 ${
                      active
                        ? "bg-white/10 text-white"
                        : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
                    }`}
                  >
                    {active && (
                      <span className="absolute -left-3 h-6 w-[3px] rounded-r-full bg-amber-400" />
                    )}

                    <span className="flex min-w-0 items-center gap-3">
                      <Icon
                        size={18}
                        className={`shrink-0 transition-colors ${
                          active
                            ? "text-amber-400"
                            : "text-slate-500 group-hover:text-slate-300"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>

                    <ChevronDown
                      size={16}
                      className={`shrink-0 text-slate-400 transition-transform duration-200 ${
                        legalHubOpen ? "rotate-180 text-amber-400" : ""
                      }`}
                    />
                  </button>

                  {legalHubOpen && (
                    <div className="ml-4 space-y-1 border-l border-white/10 pl-3">
                      {item.children.map((sub) => {
                        const subActive =
                          currentPath === sub.path ||
                          currentPath?.startsWith(`${sub.path}/`);
                        const SubIcon = sub.Icon;

                        return (
                          <button
                            key={sub.path}
                            type="button"
                            onClick={() => handleNavigation(sub.path)}
                            className={`flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-medium transition-all duration-150 ${
                              subActive
                                ? "bg-amber-500/15 font-semibold text-amber-300"
                                : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
                            }`}
                          >
                            <SubIcon
                              size={15}
                              className={`shrink-0 ${
                                subActive ? "text-amber-400" : "text-slate-500"
                              }`}
                            />
                            <span className="truncate">{sub.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <button
                key={item.path}
                type="button"
                onClick={() =>
                  handleNavigation(
                    item.path,
                  )
                }
                className={`group relative flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition-all duration-200 ${
                  active
                    ? "bg-white/10 text-white"
                    : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                {active && (
                  <span className="absolute -left-3 h-6 w-[3px] rounded-r-full bg-amber-400" />
                )}

                <Icon
                  size={18}
                  className={`shrink-0 transition-colors ${
                    active
                      ? "text-amber-400"
                      : "text-slate-500 group-hover:text-slate-300"
                  }`}
                />

                <span className="truncate">
                  {item.label}
                </span>
              </button>
            );
          },
        )}
      </nav>


      {/* ===================================================
          LANGUAGE & LOGOUT
      =================================================== */}

      <div className="shrink-0 border-t border-white/[0.06] p-3 space-y-2">
        <LanguageTranslator dark fullWidth direction="up" />

        <button
          type="button"
          onClick={onLogout}
          className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-300"
        >
          <LogOut
            size={18}
            className="shrink-0"
          />

          Logout
        </button>
      </div>
    </aside>
  );
}