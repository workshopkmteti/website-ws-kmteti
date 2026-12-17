"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDownUp, Filter, Search } from "lucide-react";
import CoursePanel, { courseSubmitClassName } from "./CoursePanel";

type SortOrder = "default" | "desc" | "asc";

type RegisterFormProps = {
  initialCourses?: string[];
  initialQuery?: string;
};

const controlClassName =
  "flex min-h-10 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border border-[#c6c6c6]/55 bg-[#241330]/75 px-3 py-1.5 text-center font-[family-name:var(--font-quicksand)] text-xs font-bold wrap-anywhere shadow-sm transition-colors hover:bg-[#241330] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:text-sm";

export default function RegisterForm({ initialCourses, initialQuery }: RegisterFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const startingQuery = (initialQuery ?? searchParams?.get("q") ?? "").trim();
  const sourceCourses = useMemo(() => initialCourses ?? [], [initialCourses]);
  const categories = useMemo(() => {
    const tags = new Set<string>();
    for (const course of sourceCourses) {
      const separatorIndex = course.indexOf(" - ");
      if (separatorIndex > 0) {
        tags.add(course.slice(0, separatorIndex).trim());
      }
    }
    return ["All", ...Array.from(tags)];
  }, [sourceCourses]);
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortOrder, setSortOrder] = useState<SortOrder>("default");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [showSearch, setShowSearch] = useState(startingQuery.length > 0);
  const [searchQuery, setSearchQuery] = useState(startingQuery);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const filteredCourses = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    const list = sourceCourses.filter((course) => {
      const matchesCategory =
        selectedCategory === "All" || course.startsWith(selectedCategory);
      const matchesQuery = !needle || course.toLowerCase().includes(needle);
      return matchesCategory && matchesQuery;
    });

    if (sortOrder === "asc") return [...list].sort((a, b) => a.localeCompare(b));
    if (sortOrder === "desc") return [...list].sort((a, b) => b.localeCompare(a));
    return list;
  }, [searchQuery, selectedCategory, sortOrder, sourceCourses]);

  const itemsPerPage = 5;
  const totalPages = Math.max(1, Math.ceil(filteredCourses.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const currentCourses = filteredCourses.slice(startIndex, startIndex + itemsPerPage);

  const toggleCourse = (course: string) => {
    setSelectedCourses((prev) =>
      prev.includes(course)
        ? prev.filter((c) => c !== course)
        : [...prev, course],
    );
  };

  const cycleSort = () => {
    setSortOrder((prev) =>
      prev === "default" ? "desc" : prev === "desc" ? "asc" : "default",
    );
    setCurrentPage(1);
  };

  const cycleFilter = () => {
    const idx = categories.indexOf(selectedCategory);
    const next = categories[(idx + 1) % categories.length] ?? "All";
    setSelectedCategory(next);
    setCurrentPage(1);
  };

  const handleSubmit = () => {
    if (selectedCourses.length === 0) return;
    const query = encodeURIComponent(selectedCourses.join(","));
    router.push(`/course/payment?courses=${query}`);
  };

  const sortLabel =
    sortOrder === "default" ? "Sort By" : sortOrder === "desc" ? "Sort By: Z-A" : "Sort By: A-Z";
  const filterLabel = selectedCategory === "All" ? "Filter" : `Filter: ${selectedCategory}`;

  return (
    <CoursePanel className="lg:pb-28">
      <h1 className="relative mb-5 text-center font-sans text-lg leading-tight font-semibold wrap-anywhere sm:text-2xl lg:mb-7 lg:text-[clamp(1.5rem,2.75vw,2.5rem)]">
        CHOOSE THE COURSE/COMPETITION
      </h1>

      <div className="relative mb-4 grid w-full max-w-[33rem] grid-cols-2 items-start gap-2 sm:grid-cols-[auto_auto_minmax(0,1fr)] lg:gap-x-6">
        <button
          type="button"
          onClick={cycleSort}
          className={controlClassName}
        >
          <span>{sortLabel}</span>
          <ArrowDownUp className="size-3.5 shrink-0" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={cycleFilter}
          className={`${controlClassName} sm:max-w-44`}
        >
          <span>{filterLabel}</span>
          <Filter className="size-3.5 shrink-0" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => {
            setShowSearch((prev) => {
              const next = !prev;
              if (next) {
                setTimeout(() => searchInputRef.current?.focus(), 0);
              }
              return next;
            });
          }}
          aria-expanded={showSearch}
          className={`${controlClassName} col-span-2 sm:col-span-1`}
        >
          <span>Search</span>
          <Search className="size-3.5 shrink-0" aria-hidden="true" />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {showSearch && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="relative mb-5 w-full max-w-[33rem] overflow-hidden"
          >
            <input
              ref={searchInputRef}
              type="search"
              aria-label="Cari program"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari pelatihan atau kompetisi..."
              className="w-full rounded-[10px] border border-[#c6c6c6]/70 bg-[#241330]/75 px-4 py-2.5 font-[family-name:var(--font-quicksand)] text-sm placeholder:text-[#e6edf4]/75 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div role="status" className="w-full text-center font-[family-name:var(--font-quicksand)] text-sm font-medium">
        {currentCourses.length === 0 && (
          <p className="rounded-xl border border-white/25 bg-[#241330]/65 px-4 py-10">
            {sourceCourses.length === 0 ? "Belum ada program yang dibuka saat ini." : "Program tidak ditemukan."}
          </p>
        )}
      </div>

      {currentCourses.length > 0 && (
        <ul className="relative grid w-full gap-3 sm:gap-5 lg:gap-8">
          {currentCourses.map((course) => {
            const isSelected = selectedCourses.includes(course);
            return (
              <li key={course}>
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.99 }}
                  transition={{ duration: 0.15 }}
                  onClick={() => toggleCourse(course)}
                  aria-pressed={isSelected}
                  className={`relative flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 rounded-xl bg-[radial-gradient(ellipse_at_top_left,#5e378644,#26044a50)] px-3 py-3 text-left shadow-[0_0_30px_6px_#31055f65] before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-linear-to-r before:from-[#c6c6c6] before:to-[#5e3786] before:p-0.5 before:mask-[linear-gradient(#fff_0_0)_content-box,linear-gradient(#fff_0_0)] before:mask-exclude hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-5 lg:min-h-[6.5rem] lg:rounded-2xl lg:px-7 ${
                    isSelected ? "ring-2 ring-[#e6edf4]" : ""
                  }`}
                >
                  <span className="min-w-0 font-sans text-sm leading-tight font-semibold wrap-anywhere sm:text-xl lg:text-[clamp(1.25rem,2.2vw,2rem)]">
                    {course}
                  </span>
                  <span
                    aria-hidden="true"
                    className="flex size-7 shrink-0 items-center justify-center rounded-[7px] bg-white sm:size-9 lg:size-12 lg:rounded-xl"
                  >
                    {isSelected && (
                      <motion.svg
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 450, damping: 24 }}
                        className="size-5 text-[#26044a] sm:size-6"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={3}
                          d="M5 13l4 4L19 7"
                        />
                      </motion.svg>
                    )}
                  </span>
                </motion.button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="relative mt-7 grid w-full grid-cols-2 justify-items-center gap-2 sm:grid-cols-[1fr_minmax(0,20rem)_1fr] sm:items-center lg:mt-18">
        {safePage > 1 && (
          <button
            type="button"
            onClick={() => setCurrentPage((p) => p - 1)}
            className={`${controlClassName} col-start-1 row-start-2 sm:row-start-1 sm:justify-self-start`}
          >
            BACK
          </button>
        )}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={selectedCourses.length === 0}
          className={`${courseSubmitClassName} col-span-2 col-start-1 row-start-1 sm:col-span-1 sm:col-start-2`}
        >
          <span>SUBMIT</span>
          {selectedCourses.length > 0 && (
            <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs font-bold">
              {selectedCourses.length}
            </span>
          )}
        </button>

        {safePage < totalPages && (
          <button
            type="button"
            onClick={() => setCurrentPage((p) => p + 1)}
            className={`${controlClassName} col-start-2 row-start-2 sm:col-start-3 sm:row-start-1 sm:justify-self-end`}
          >
            NEXT
          </button>
        )}
      </div>
    </CoursePanel>
  );
}
