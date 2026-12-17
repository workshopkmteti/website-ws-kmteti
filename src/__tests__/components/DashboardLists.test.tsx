import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ScheduleList from "@/components/ScheduleList";
import AnnouncementList from "@/components/AnnouncementList";

describe("dashboard lists", () => {
  it("shows an empty message when there is no schedule", () => {
    render(<ScheduleList entries={[]} showAllHref="/jadwal" title="Jadwal" />);

    expect(screen.getByText("Belum ada jadwal mendatang.")).toBeInTheDocument();
  });

  it("links announcements to the anchored full list", () => {
    render(
      <AnnouncementList
        items={[{ id: "a1", iconSrc: "/pengumumanicon.svg", title: "Halo", date: "May 6, 2026", body: "Isi" }]}
        showAllHref="/pengumuman"
        title="Pengumuman"
      />,
    );

    expect(screen.getByRole("link", { name: /baca selengkapnya: halo/i })).toHaveAttribute(
      "href",
      "/pengumuman#a1",
    );
  });
});
