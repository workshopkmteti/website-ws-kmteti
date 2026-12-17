"use client";

import { useMemo, useState } from "react";
import Mascot from "@/components/Mascot";

import AssignmentToolbar, {
  type SortOption,
  type FilterOption,
} from "@/components/assignment/toolbar";

import AssignmentCard, { type AssignmentListItem } from "./assignmentcard";

function courseCategory(course: string): string {
  return course.split(" - ", 1)[0];
}

export default function AssignmentList({ assignments }: { assignments: AssignmentListItem[] }) {
  const [sortBy, setSortBy] = useState<SortOption>("due-soonest");
  const [filterBy, setFilterBy] = useState<FilterOption>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const courses = [...new Set(assignments.map(({ course }) => courseCategory(course)))];

  const sortedAssignments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return assignments.filter((assignment) => {
      const matchesFilter = filterBy === "all"
        || filterBy === `status:${assignment.status}`
        || filterBy === `course:${courseCategory(assignment.course)}`;
      const matchesSearch = assignment.title.toLowerCase().includes(query)
        || assignment.course.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    }).sort((a, b) => {
      if (sortBy === "recently-added") return Date.parse(b.createdAt) - Date.parse(a.createdAt);

      const dueDateDifference = Date.parse(a.dueAt) - Date.parse(b.dueAt);
      return sortBy === "due-soonest" ? dueDateDifference : -dueDateDifference;
    });
  }, [assignments, sortBy, filterBy, searchQuery]);

  return (
    <>
      <header className="relative z-10 mx-auto w-full max-w-6xl font-sans text-white">
        <div className="mx-auto mb-5 flex items-center justify-center gap-2 lg:mb-7 lg:gap-0">
          <Mascot
            pose="happy"
            tilt={19}
            className="h-14! w-20! shrink-0 overflow-visible lg:absolute lg:-top-24 lg:-left-2 lg:h-[395px]! lg:w-[240px]! xl:-left-12 xl:w-[300px]!"
          />
          <h1 className="relative text-center text-2xl leading-tight font-bold uppercase sm:text-4xl lg:text-5xl">
            Your Assignments
          </h1>
        </div>
        <div className="relative">
          <AssignmentToolbar
            courses={courses}
            sortBy={sortBy}
            onSortChange={setSortBy}
            filterBy={filterBy}
            onFilterChange={setFilterBy}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
        </div>
      </header>

      <section aria-label="Assignments" className="relative mx-auto flex w-full max-w-[1148px] flex-col gap-4 pb-10 font-sans lg:gap-[42px]">
        {sortedAssignments.length > 0 ? (
          sortedAssignments.map((assignment) => (
            <AssignmentCard
              key={assignment.id}
              assignment={assignment}
            />
          ))
        ) : (
          <div className="rounded-2xl border border-white/15 bg-white/[0.07] px-6 py-12 text-center backdrop-blur-md">
            <h2 className="text-lg font-semibold">
              No assignments found
            </h2>

            {assignments.length > 0 && (
              <>
                <p className="mt-2 text-sm text-white/60">
                  Try changing your search or filter settings.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFilterBy("all");
                    setSearchQuery("");
                  }}
                  className="mt-5 rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-sm transition hover:bg-white/15"
                >
                  Reset Filters
                </button>
              </>
            )}
          </div>
        )}
      </section>
    </>
  );
}
