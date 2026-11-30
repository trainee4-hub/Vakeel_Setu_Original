import React, { useRef } from "react";
import { FiSearch, FiX } from "react-icons/fi";

const SearchHeader = ({
  tempFilters,
  setTempFilters,
  handleSearch,
  onSearchInputChange,
  onClearSearch,
}) => {
  const inputRef = useRef(null);

  const handleClear = () => {
    if (onClearSearch) {
      onClearSearch();
    } else {
      setTempFilters({ searchQuery: "" });
      handleSearch();
    }
    inputRef.current?.focus();
  };

  const handleChange = (event) => {
    const value = event.target.value;
    if (onSearchInputChange) {
      onSearchInputChange(value);
    } else {
      setTempFilters({ searchQuery: value });
    }
  };

  return (
    <>
      <section className="mb-7 text-center">
        <h1 className="mb-2 text-3xl font-extrabold tracking-tight text-slate-900 md:text-4xl">
          Find Your <span className="text-amber-600">Legal Counsel</span>
        </h1>

        <p className="mx-auto max-w-2xl text-base text-slate-500 md:text-lg">
          Find the right advocate based on your legal requirements.
        </p>
      </section>

      <section className="mb-6 sm:mb-8">
        <div className="group relative flex items-stretch h-12 sm:h-14 rounded-2xl border border-slate-200 bg-white shadow-sm focus-within:border-amber-500 focus-within:ring-4 focus-within:ring-amber-500/10 transition-all overflow-hidden">
          {/* Search Icon */}
          <div className="pointer-events-none flex items-center pl-3.5 sm:pl-5 text-slate-400 transition-colors group-focus-within:text-amber-500 shrink-0">
            <FiSearch className="text-[18px] sm:text-[20px]" />
          </div>

          {/* Input field */}
          <div className="relative flex-1 min-w-0 flex items-center">
            <input
              ref={inputRef}
              type="text"
              value={tempFilters.searchQuery}
              onChange={handleChange}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  handleSearch();
                }
              }}
              placeholder="Search by name, specialty, city..."
              className="w-full h-full bg-transparent px-2.5 sm:px-3 text-xs sm:text-sm md:text-base font-medium text-slate-900 placeholder:text-slate-400 outline-none border-none"
            />

            {Boolean(tempFilters.searchQuery) && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear search"
                className="absolute right-2 my-auto flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus:outline-none"
              >
                <FiX className="text-[15px] sm:text-[17px]" />
              </button>
            )}
          </div>

          {/* Search Button docked inside with 0 margin/padding to outer edges */}
          <button
            type="button"
            onClick={handleSearch}
            className="shrink-0 h-full px-4 sm:px-8 bg-slate-950 hover:bg-slate-900 active:bg-black text-white font-bold text-xs sm:text-sm md:text-base flex items-center justify-center gap-1.5 sm:gap-2 transition-colors cursor-pointer border-0 rounded-none select-none"
          >
            <FiSearch className="text-[16px] sm:text-[18px]" />
            <span>Search</span>
          </button>
        </div>
      </section>
    </>
  );
};

export default SearchHeader;