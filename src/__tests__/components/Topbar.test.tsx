import { render, screen, fireEvent } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Topbar from "@/components/Topbar";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

describe("Topbar Component", () => {
  beforeEach(() => {
    pushMock.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("links the bell icon to /pengumuman without unread claims and links profile icon to /profile", () => {
    render(<Topbar notificationCount={3} variant="search" />);

    const bellLink = screen.getByRole("link", { name: "Pengumuman" });
    expect(bellLink).toHaveAttribute("href", "/pengumuman");
    expect(screen.queryByLabelText(/belum dibaca/i)).not.toBeInTheDocument();

    const profileLink = screen.getByRole("link", { name: "Profil saya" });
    expect(profileLink).toHaveAttribute("href", "/profile");
  });

  it("navigates to /course/register?q=<query> on search without calling console.log", () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const onSearch = vi.fn();

    render(<Topbar notificationCount={0} variant="search" onSearch={onSearch} />);

    const input = screen.getByRole("searchbox", { name: /Cari konten/i });
    fireEvent.change(input, { target: { value: "  STM32 & IoT  " } });
    fireEvent.submit(screen.getByRole("search"));

    expect(pushMock).toHaveBeenCalledWith("/course/register?q=STM32%20%26%20IoT");
    expect(onSearch).toHaveBeenCalledWith("STM32 & IoT");
    expect(logSpy).not.toHaveBeenCalled();
  });

  it("does not navigate when search query is empty or whitespace", () => {
    render(<Topbar notificationCount={0} variant="search" />);

    const input = screen.getByRole("searchbox", { name: /Cari konten/i });
    fireEvent.change(input, { target: { value: "   " } });
    fireEvent.submit(screen.getByRole("search"));

    expect(pushMock).not.toHaveBeenCalled();
  });

  it("exposes a labeled, keyboard-focusable search submit control", () => {
    render(<Topbar variant="search" />);

    expect(screen.getByRole("button", { name: "Cari" })).toHaveAttribute("type", "submit");
  });
});
