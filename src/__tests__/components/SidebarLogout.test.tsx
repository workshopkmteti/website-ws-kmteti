import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Sidebar from "@/components/Sidebar";

const mockLogout = vi.fn();
const mockAssign = vi.fn();

vi.mock("@/actions/auth", () => ({
  logoutAction: () => mockLogout(),
}));

function renderSidebar() {
  return render(
    <Sidebar
      activeHref="/dashboard"
      userName="Alya Putri"
      userRole="Peserta"
      userInitial="AP"
      isOpen
      onClose={() => {}}
    />,
  );
}

describe("Sidebar logout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("location", { ...window.location, assign: mockAssign });
    mockLogout.mockResolvedValue({ ok: true });
  });

  it("ends the session before leaving for the login page", async () => {
    renderSidebar();

    fireEvent.click(screen.getByRole("button", { name: "Logout" }));

    await waitFor(() => expect(mockLogout).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(mockAssign).toHaveBeenCalledWith("/auth/login"));
  });

  it("stays on the page and shows an error when sign out fails", async () => {
    mockLogout.mockResolvedValue({ ok: false, error: "Gagal keluar" });
    renderSidebar();

    fireEvent.click(screen.getByRole("button", { name: "Logout" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Gagal keluar");
    expect(mockAssign).not.toHaveBeenCalled();
  });
});
