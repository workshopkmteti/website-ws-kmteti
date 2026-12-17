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
      <div className="relative z-30 mx-auto w-full max-w-6xl">
        <section className="mb-8 flex items-center justify-center gap-5">
          <div className="h-24 w-24 shrink-0 sm:h-28 sm:w-28">
            <Mascot
              pose="happy"
              className="!h-full !w-full"
            />
          </div>

          <h1 className="text-center text-2xl font-bold tracking-wide sm:text-3xl md:text-4xl">
            YOUR ASSIGNMENTS
          </h1>
        </section>

        <div className="relative z-30">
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
      </div>

      <section className="relative z-0 mx-auto flex w-full max-w-5xl flex-col gap-4 px-6 pb-10">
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
