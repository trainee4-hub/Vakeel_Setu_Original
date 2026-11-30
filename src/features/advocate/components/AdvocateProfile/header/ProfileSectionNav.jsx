import React from "react";

import { SECTION_LINKS } from "../utils/advocateProfileUtils";

/**
 * Sticky in-page table of contents. Pure anchor links + native browser
 * scrolling; the only state is the active-link highlight, which the container
 * derives from an IntersectionObserver.
 *
 * The "similar" link is skipped when there are no similar advocates, since
 * that anchor target isn't rendered in that case.
 */
export default function ProfileSectionNav({ activeSection, hasSimilarAdvocates }) {
  const links = SECTION_LINKS.filter(
    (link) => link.id !== "similar" || hasSimilarAdvocates,
  );

  return (
    <div
      className="
        sticky top-0 z-30
        flex items-center gap-1 sm:gap-2
        overflow-x-auto scroll-smooth overscroll-x-contain touch-pan-x
        rounded-b-2xl
        border-t border-slate-200
        bg-white/95 backdrop-blur-md
        px-3 sm:px-6
        py-0.5 sm:py-0
        shadow-xs
        no-scrollbar
      "
    >
      {links.map((link) => {
        const isActive = activeSection === link.id;

        return (
          <a
            key={link.id}
            href={`#${link.id}`}
            className={`
              relative shrink-0 whitespace-nowrap px-3.5 sm:px-4 py-3 text-xs sm:text-sm font-semibold
              transition-all duration-300 ease-out
              hover:text-amber-600
              after:absolute after:left-2.5 after:right-2.5 after:bottom-1.5
              after:h-[2px] after:rounded-full
              after:bg-amber-500
              after:origin-center
              after:transition-transform
              after:duration-300
              ${
                isActive
                  ? "text-amber-700 after:scale-x-100 font-bold"
                  : "text-slate-500 after:scale-x-0 hover:after:scale-x-100"
              }
            `}
          >
            {link.label}
          </a>
        );
      })}
    </div>
  );
}
