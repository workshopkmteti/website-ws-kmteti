import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminContentView from "@/features/admin-content/AdminContentView";
import type { AdminContentData } from "@/features/admin-content/types";

const createAnnouncement = vi.hoisted(() => vi.fn());

vi.mock("@/actions/admin-content", () => ({
  createAnnouncementAction: createAnnouncement,
  createProgramAction: vi.fn(),
  createSessionScheduleAction: vi.fn(),
  deleteAnnouncementAction: vi.fn(),
  deleteProgramAction: vi.fn(),
  deleteSessionScheduleAction: vi.fn(),
  updateProgramAction: vi.fn(),
  updateSessionScheduleAction: vi.fn(),
}));

const emptyContent: AdminContentData = { programs: [], sessions: [], announcements: [] };

describe("AdminContentView", () => {
  beforeEach(() => createAnnouncement.mockReset());

  it("shows empty states when there is no content", () => {
    render(<AdminContentView data={emptyContent} />);
    expect(screen.getByText("Belum ada program.")).toBeInTheDocument();
    expect(screen.getByText("Belum ada jadwal sesi.")).toBeInTheDocument();
    expect(screen.getByText("Belum ada pengumuman.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tambah jadwal sesi" })).toBeDisabled();
  });

  it("uses programLabel for session options", () => {
    render(
      <AdminContentView data={{
        ...emptyContent,
        programs: [{
          id: "program-1",
          tag: "Pelatihan Genap",
          title: "MatLab",
          description: "",
          schedule: "",
          prerequisites: "",
          whatsapp_group_url: "",
          is_open: false,
        }],
      }} />,
    );

    expect(screen.getByRole("option", { name: "Pelatihan Genap - MatLab" })).toHaveValue(
      "Pelatihan Genap - MatLab",
    );
  });

  it("keeps announcement input when the server rejects it", async () => {
    createAnnouncement.mockResolvedValue({ ok: false, error: "Gagal menyimpan pengumuman." });
    render(<AdminContentView data={emptyContent} />);
    const title = screen.getByLabelText("Judul pengumuman");
    fireEvent.change(title, { target: { value: "Jadwal libur" } });
    fireEvent.click(screen.getByRole("button", { name: "Tambah pengumuman" }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Gagal menyimpan pengumuman."));
    expect(title).toHaveValue("Jadwal libur");
  });
});
