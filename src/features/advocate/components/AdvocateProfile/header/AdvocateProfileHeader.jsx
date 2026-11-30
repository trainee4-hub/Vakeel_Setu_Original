import React from "react";
import { MdVerified } from "react-icons/md";
import {
  FaMedal,
  FaAward,
  FaChartLine,
  FaMapMarkerAlt,
  FaLanguage,
  FaClock,
  FaBalanceScale,
  FaLandmark,
} from "react-icons/fa";

import AdvocateProfileActions from "./AdvocateProfileActions";
import LikeButton from "./LikeButton";
import SaveLawyerButton from "./SaveLawyerButton";
import StarRating from "../common/StarRating";
import {
  formatPracticeArea,
  formatTagLabel,
} from "../utils/advocateProfileUtils";
import { getMediumImageUrl } from "@shared/utils/imageUtils";

/**
 * Plain website-style profile header: no overlapping avatar, no dark app-style
 * banner — photo, info and stats sit side by side in one flat card, the way a
 * directory site lays out a listing header.
 *
 * No API calls live here. Like / Save state arrives entirely through props.
 */
export default function AdvocateProfileHeader({
  advocateName,
  profileImageUrl,
  bestPracticeArea,
  topCourtPractised,
  courts,
  practiceAreas,
  filledStars,
  hasReviews,
  avgRating,
  reviewsCount,
  yearsOfExperience,
  casesSolved,
  successRate,
  locationStr,
  languages,
  nextAvailableSlot,

  isOnline = false,

  isLiked,
  likeCount,
  isLikeLoading,
  likeError,
  canLike,
  viewerIsAdvocate,
  onLikeClick,

  isSaved,
  savedLawyerLoading,
  savingLawyer,
  savedLawyerError,
  canSave,
  onSaveClick,
}) {
  const likeDisabled = viewerIsAdvocate || canLike === false || isLikeLoading;
  const saveDisabled = viewerIsAdvocate || canSave === false || savedLawyerLoading || savingLawyer;

  return (
    <div className="relative p-6 sm:p-8">
      {/* ================= FIX 1: MOBILE & TABLET CORNER BUTTONS ================= */}
      {/* Mobile / Tablet: Heart (Like) button in top-LEFT corner of the card */}
      <div className="absolute top-3.5 left-3.5 sm:top-4 sm:left-4 z-20 lg:hidden">
        <LikeButton
          iconOnly
          isLiked={isLiked}
          likeCount={likeCount}
          loading={isLikeLoading}
          disabled={likeDisabled}
          title={viewerIsAdvocate ? "Only user accounts can like advocates" : undefined}
          onClick={likeDisabled ? undefined : onLikeClick}
        />
      </div>

      {/* Mobile / Tablet: Save (Bookmark) button in top-RIGHT corner of the card */}
      <div className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20 lg:hidden">
        <SaveLawyerButton
          iconOnly
          isSaved={isSaved}
          loading={savedLawyerLoading}
          saving={savingLawyer}
          disabled={saveDisabled}
          title={viewerIsAdvocate ? "Only user accounts can save advocates" : undefined}
          onClick={saveDisabled ? undefined : onSaveClick}
        />
      </div>

      <div className="flex flex-col lg:flex-row items-center lg:items-center gap-6">

        {/* ================= PHOTO ================= */}
        <div className="relative shrink-0 self-center">
          {/* Profile Image Wrapper */}
          <div className="relative shrink-0">
            <div
              className={`
                h-28
                w-28
                sm:h-32
                sm:w-32
                overflow-hidden
                rounded-full
                border-[4px]
                bg-slate-50
                shadow-sm
                transition-colors
                duration-300
                ${
                  isOnline
                    ? "border-emerald-500"
                    : "border-slate-300"
                }
              `}
            >
              {profileImageUrl ? (
                <img
                  src={getMediumImageUrl(profileImageUrl) || "/default-avatar.png"}
                  alt={advocateName || "Advocate"}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";

                    const fallback =
                      e.currentTarget.nextElementSibling;

                    if (fallback) {
                      fallback.style.display = "flex";
                    }
                  }}
                />
              ) : null}

              <div
                className="
                  h-full
                  w-full
                  items-center
                  justify-center
                  bg-slate-100
                "
                style={{
                  display: profileImageUrl
                    ? "none"
                    : "flex",
                }}
              >
                <span className="text-3xl font-bold text-slate-400">
                  {advocateName?.[0]?.toUpperCase() || "A"}
                </span>
              </div>
            </div>

            {/* Online / Offline Dot */}
            <div
              className="
                absolute
                bottom-[6px]
                right-[10px]
                sm:bottom-[8px]
                sm:right-[12px]
                z-20
                flex
                items-center
                justify-center
                rounded-full
                border-2
                border-white
                bg-white
                p-[2px]
                shadow-sm
              "
              title={isOnline ? "Online" : "Offline"}
              aria-label={isOnline ? "Online" : "Offline"}
            >
              {isOnline ? (
                <span className="relative flex items-center justify-center h-[0.80rem] w-[0.80rem]">
                  <span
                    className="
                      absolute
                      inline-flex
                      h-full
                      w-full
                      animate-ping
                      rounded-full
                      bg-emerald-400
                      opacity-75
                    "
                  />

                  <span
                    className="
                      relative
                      inline-flex
                      h-full
                      w-full
                      rounded-full
                      bg-emerald-500
                    "
                  />
                </span>
              ) : (
                <span
                  className="
                    h-[0.80rem]
                    w-[0.80rem]
                    rounded-full
                    bg-slate-400
                  "
                />
              )}
            </div>
          </div>
        </div>

      {/* ================= FIX 4: MOBILE / TABLET REORGANIZED PROFILE INFO (< lg) ================= */}
      <div className="lg:hidden flex flex-col items-center text-center w-full min-w-0">
        {/* Name, Verified & Status */}
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {advocateName}
          </h1>
          <span
            title="Verified Advocate"
            aria-label="Verified Advocate"
            className="inline-flex items-center text-[#1D9BF0] shrink-0"
          >
            <MdVerified className="text-[20px] sm:text-[22px]" />
          </span>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              isOnline
                ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border border-slate-200 bg-slate-100 text-slate-600"
            }`}
          >
            <span
              className={`size-2 rounded-full ${
                isOnline ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
              }`}
            />
            {isOnline ? "Online" : "Offline"}
          </span>
        </div>

        {/* Rating & Reviews */}
        <div className="flex items-center justify-center gap-1.5 mt-2">
          <StarRating rating={filledStars} sizeClass="text-base" />
          <span className="text-sm font-bold text-slate-800">
            {hasReviews ? avgRating.toFixed(1) : "—"}
          </span>
          <span className="text-xs text-slate-400">
            {hasReviews ? `(${reviewsCount} reviews)` : "No Reviews"}
          </span>
        </div>

        {/* Clean Practice Area & Court Chips */}
        <div className="flex flex-wrap items-center justify-center gap-2 mt-3 w-full max-w-full">
          {/* Best Practiced Area Chip */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500/10 via-amber-50/90 to-orange-500/10 border border-amber-300 text-amber-950 text-xs font-semibold shadow-xs max-w-full">
            <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-xs">
              <FaBalanceScale className="text-[9px]" />
            </span>
            <span className="font-bold text-amber-800 shrink-0">Best Practiced Area:</span>
            <span
              className="font-extrabold text-slate-900 truncate max-w-[150px] sm:max-w-xs"
              title={formatPracticeArea(bestPracticeArea || practiceAreas?.[0] || "General Law")}
            >
              {formatPracticeArea(bestPracticeArea || practiceAreas?.[0] || "General Law")}
            </span>
          </div>

          {/* Best Practiced Court Chip */}
          {(topCourtPractised || (Array.isArray(courts) && courts[0])) && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500/10 via-amber-50/90 to-orange-500/10 border border-amber-300 text-amber-950 text-xs font-semibold shadow-xs max-w-full">
              <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-xs">
                <FaLandmark className="text-[9px]" />
              </span>
              <span className="font-bold text-amber-800 shrink-0">Best Practiced Court:</span>
              <span
                className="font-extrabold text-slate-900 truncate max-w-[150px] sm:max-w-xs"
                title={formatPracticeArea(topCourtPractised || (Array.isArray(courts) && courts[0]) || "")}
              >
                {formatPracticeArea(topCourtPractised || (Array.isArray(courts) && courts[0]) || "")}
              </span>
            </div>
          )}
        </div>

        {/* Stats Row in a clean, scannable box */}
        <div className="mt-4 w-full max-w-md rounded-2xl bg-slate-50/80 border border-slate-200/80 p-2.5 sm:p-3">
          <div className={`grid ${successRate != null ? "grid-cols-3" : "grid-cols-2"} divide-x divide-slate-200 text-center`}>
            <div className="flex flex-col items-center px-2">
              <div className="flex items-center gap-1 text-amber-600 text-xs font-semibold">
                <FaMedal className="text-amber-500 text-sm" />
                <span>Experience</span>
              </div>
              <span className="text-sm font-bold text-slate-900 mt-0.5">
                {yearsOfExperience}+ Years
              </span>
            </div>

            <div className="flex flex-col items-center px-2">
              <div className="flex items-center gap-1 text-emerald-600 text-xs font-semibold">
                <FaAward className="text-emerald-500 text-sm" />
                <span>Cases Handled</span>
              </div>
              <span className="text-sm font-bold text-slate-900 mt-0.5">
                {casesSolved} Cases
              </span>
            </div>

            {successRate != null && (
              <div className="flex flex-col items-center px-2">
                <div className="flex items-center gap-1 text-emerald-600 text-xs font-semibold">
                  <FaChartLine className="text-emerald-500 text-sm" />
                  <span>Success Rate</span>
                </div>
                <span className="text-sm font-bold text-slate-900 mt-0.5">
                  {successRate}%
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Location, Languages & Next Available Slot */}
        <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 mt-3.5 text-xs sm:text-sm text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <FaMapMarkerAlt className="text-amber-500 text-xs shrink-0" />
            <span>{locationStr}</span>
          </span>

          <span className="text-slate-300">•</span>

          <span className="inline-flex items-center gap-1.5">
            <FaLanguage className="text-amber-500 text-sm shrink-0" />
            <span>{languages}</span>
          </span>

          {nextAvailableSlot && (
            <>
              <span className="text-slate-300">•</span>
              <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                <FaClock className="text-amber-500 text-xs shrink-0" />
                <span>Next: {nextAvailableSlot}</span>
              </span>
            </>
          )}
        </div>

        {/* Error Display */}
        {(likeError || savedLawyerError) && !viewerIsAdvocate && (
          <p className="mt-2 text-center text-xs text-rose-500">
            {likeError || savedLawyerError}
          </p>
        )}
      </div>

      {/* ================= DESKTOP PROFILE INFO (lg:block - 100% UNCHANGED) ================= */}
      <div className="hidden lg:block flex-1 min-w-0">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
            <div className="text-center lg:text-left">
              <div className="flex items-center justify-center lg:justify-start gap-2 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  {advocateName}
                </h1>
                <span
                  title="Verified Advocate"
                  aria-label="Verified Advocate"
                  className="inline-flex items-center text-[#1D9BF0] shrink-0 transition-transform duration-150 hover:scale-110 cursor-default"
                >
                  <MdVerified className="text-[20px] sm:text-[22px]" />
                </span>

                {/* Online / Offline Status Badge */}
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    isOnline
                      ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border border-slate-200 bg-slate-100 text-slate-600"
                  }`}
                >
                  <span
                    className={`size-2 rounded-full ${
                      isOnline
                        ? "bg-emerald-500 animate-pulse"
                        : "bg-slate-400"
                    }`}
                  />
                  {isOnline ? "Online" : "Offline"}
                </span>
              </div>

              {/* ================= BEST PRACTICED AREA BADGE ================= */}
              <div className="flex items-center justify-center lg:justify-start mt-2 mb-1 max-w-full">
                <div className="inline-flex items-center gap-2 px-2.5 py-[3px] rounded-full bg-gradient-to-r from-amber-500/10 via-amber-50/90 to-orange-500/10 border border-amber-300 shadow-[0_2px_8px_-2px_rgba(245,158,11,0.18)] transition-all duration-200 hover:border-amber-400 hover:shadow-md max-w-full min-w-0">
                  <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-xs">
                    <FaBalanceScale className="text-[10px]" />
                  </span>
                  <span className="text-xs sm:text-[12px] font-semibold text-amber-950 flex items-center gap-1.5 min-w-0 truncate">
                    <span className="font-bold text-amber-800 whitespace-nowrap shrink-0">Best Practiced Area</span>
                    <span className="text-amber-400 font-bold shrink-0">-</span>
                    <span
                      className="font-extrabold text-slate-900 tracking-tight truncate min-w-0"
                      title={formatPracticeArea(bestPracticeArea || practiceAreas?.[0] || "General Law")}
                    >
                      {formatPracticeArea(bestPracticeArea || practiceAreas?.[0] || "General Law")}
                    </span>
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-center lg:justify-start gap-1.5 mt-2">
                <StarRating rating={filledStars} sizeClass="text-base" />

                <span className="text-sm font-bold text-slate-700">
                  {hasReviews ? avgRating.toFixed(1) : "—"}
                </span>

                <span className="text-xs text-slate-400">
                  {hasReviews
                    ? `(${reviewsCount} reviews)`
                    : "No Reviews"}
                </span>
              </div>
            </div>

            {/* ================= DESKTOP LIKE + SAVE ================= */}
            <div className="hidden lg:block">
              <AdvocateProfileActions
                // Like
                isLiked={isLiked}
                likeCount={likeCount}
                isLikeLoading={isLikeLoading}
                likeError={likeError}
                canLike={canLike}
                viewerIsAdvocate={viewerIsAdvocate}
                onLikeClick={onLikeClick}

                // Save
                isSaved={isSaved}
                savedLawyerLoading={savedLawyerLoading}
                savingLawyer={savingLawyer}
                savedLawyerError={savedLawyerError}
                canSave={canSave}
                onSaveClick={onSaveClick}
              />
            </div>
          </div>

          {/* ================= FACT ROW ================= */}
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-2 gap-y-1.5 mt-4 text-sm text-slate-600">
            <span className="inline-flex items-center gap-1">
              <FaMedal className="text-amber-500 text-base" />
              {yearsOfExperience}+ Years
            </span>

            <span className="text-slate-300">•</span>

            <span className="inline-flex items-center gap-1">
              <FaAward className="text-emerald-500 text-base" />
              {casesSolved} Cases Handled
            </span>

            {/* Only rendered when backend provides real won/total ratio */}
            {successRate != null && (
              <>
                <span className="text-slate-300">•</span>

                <span className="inline-flex items-center gap-1">
                  <FaChartLine className="text-emerald-500 text-base" />
                  {successRate}% Success Rate
                </span>
              </>
            )}

            <span className="text-slate-300">•</span>

            <span className="inline-flex items-center gap-1">
              <FaMapMarkerAlt className="text-amber-500 text-base" />
              {locationStr}
            </span>

            <span className="text-slate-300">•</span>

            <span className="inline-flex items-center gap-1">
              <FaLanguage className="text-amber-500 text-base" />
              {languages}
            </span>

            {/* Only rendered when backend exposes real next slot */}
            {nextAvailableSlot && (
              <>
                <span className="text-slate-300">•</span>

                <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                  <FaClock className="text-amber-500 text-base" />
                  Next Available: {nextAvailableSlot}
                </span>
              </>
            )}
          </div>

          {/* ================= BEST PRACTICED COURT ================= */}
          {(topCourtPractised || (Array.isArray(courts) && courts[0])) && (
            <div className="flex items-center justify-center lg:justify-start mt-3 max-w-full">
              <div className="inline-flex items-center gap-2 px-2.5 py-[3px] rounded-full bg-gradient-to-r from-amber-500/10 via-amber-50/90 to-orange-500/10 border border-amber-300 shadow-[0_2px_8px_-2px_rgba(245,158,11,0.18)] transition-all duration-200 hover:border-amber-400 hover:shadow-md max-w-full min-w-0">
                <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-xs">
                  <FaLandmark className="text-[9px]" />
                </span>
                <span className="text-xs sm:text-[12px] font-semibold text-amber-950 flex items-center gap-1.5 min-w-0 truncate">
                  <span className="font-bold text-amber-800 whitespace-nowrap shrink-0">
                    Best Practiced Court
                  </span>
                  <span className="text-amber-400 font-bold shrink-0">-</span>
                  <span
                    className="font-extrabold text-slate-900 tracking-tight truncate min-w-0"
                    title={formatPracticeArea(
                      topCourtPractised ||
                        (Array.isArray(courts) && courts[0]) ||
                        ""
                    )}
                  >
                    {formatPracticeArea(
                      topCourtPractised ||
                        (Array.isArray(courts) && courts[0]) ||
                        ""
                    )}
                  </span>
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}