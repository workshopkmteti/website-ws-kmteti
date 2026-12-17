import { fireEvent, render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import DashboardShell from "@/components/DashboardShell";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

describe("DashboardShell", () => {
  it("renders the search topbar on /dashboard", () => {
    render(
      <DashboardShell activeHref="/dashboard">
        <div>Dashboard Content</div>
      </DashboardShell>,
    );

    expect(screen.getByPlaceholderText("Cari apapun...")).toBeInTheDocument();
  });

  it("renders the Workshop header instead of search bar on non-dashboard pages", () => {
    render(
      <DashboardShell activeHref="/course/register">
        <div>Course Content</div>
      </DashboardShell>,
    );

    expect(screen.queryByPlaceholderText("Cari apapun...")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Workshop KMTETI/i })).toHaveAttribute("href", "/");
  });

  it("marks Jadwal current and keeps search available on the schedule page", () => {
    render(<DashboardShell activeHref="/jadwal">Jadwal Pelatihan</DashboardShell>);

    expect(screen.getByRole("link", { name: "Jadwal" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("searchbox", { name: "Cari konten" })).toBeInTheDocument();
  });

  it("closes the mobile drawer on Escape and returns focus to its trigger", () => {
    render(<DashboardShell activeHref="/dashboard">Konten</DashboardShell>);

    const toggle = screen.getByRole("button", { name: "Buka menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "Tutup menu" })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole("button", { name: "Tutup menu" }), { key: "Escape" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();
  });
});
