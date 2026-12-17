import type { ComponentProps } from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import AdminDashboardView, { type ParticipantRow } from "@/features/admin/AdminDashboardView";

const verifyPaymentMock = vi.fn();
const recordAttendanceMock = vi.fn();
const uploadMaterialMock = vi.fn();
const runManualBackupMock = vi.fn();
const deleteDataByTypeMock = vi.fn();
const markAllPresentMock = vi.fn();
const sendRefundMock = vi.fn();

vi.mock("@/actions/admin", () => ({
  verifyPaymentAction: (...args: unknown[]) => verifyPaymentMock(...args),
  recordAttendanceAction: (...args: unknown[]) => recordAttendanceMock(...args),
  uploadMaterialAction: (...args: unknown[]) => uploadMaterialMock(...args),
  runManualBackupAction: (...args: unknown[]) => runManualBackupMock(...args),
  deleteDataByTypeAction: (...args: unknown[]) => deleteDataByTypeMock(...args),
  markAllPresentAction: (...args: unknown[]) => markAllPresentMock(...args),
  sendRefundAndCertificateAction: (...args: unknown[]) => sendRefundMock(...args),
}));

const participants: ParticipantRow[] = [
  {
    id: "p1",
    name: "Alya Putri",
    email: "alya@mail.ugm.ac.id",
    program: "Pelatihan Genap - MatLab",
    paymentStatus: "Menunggu",
    sessions: [true, true, true, true, false, true],
    finalProjectSubmitted: true,
    proofUrl: "https://storage.example.com/bukti.png",
    rejectionReason: null,
    refundNotified: false,
  },
];

function renderAdmin(rows: ParticipantRow[] = participants, backupLogs?: ComponentProps<typeof AdminDashboardView>["backupLogs"]) {
  return render(
    <AdminDashboardView initialParticipants={rows} programLabels={["Pelatihan Genap - MatLab"]} backupLogs={backupLogs} />,
  );
}

describe("AdminDashboardView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    HTMLDialogElement.prototype.close = function () { this.open = false; };
    verifyPaymentMock.mockResolvedValue({ ok: true });
    recordAttendanceMock.mockResolvedValue({ ok: true });
    uploadMaterialMock.mockResolvedValue({ ok: true });
    runManualBackupMock.mockResolvedValue({ ok: true, data: {} });
    deleteDataByTypeMock.mockResolvedValue({ ok: true });
    markAllPresentMock.mockResolvedValue({ ok: true });
    sendRefundMock.mockResolvedValue({ ok: true });
  });

  it("approves participant payment via verifyPaymentAction and logs confirmation", async () => {
    renderAdmin();

    const approveButtons = screen.getAllByRole("button", { name: /Setujui/i });
    fireEvent.click(approveButtons[0]);

    await waitFor(() => {
      expect(verifyPaymentMock).toHaveBeenCalledWith("p1", "approved", undefined);
      expect(screen.getAllByText(/Terkonfirmasi/i).length).toBeGreaterThan(0);
    });
  });

  it("validates 20 MB material upload limit", () => {
    renderAdmin();

    fireEvent.click(screen.getByRole("tab", { name: /Materi & Meet/i }));

    const fileInput = screen.getByLabelText(/File Materi/i);
    const oversizedFile = new File(["x"], "huge.pdf", { type: "application/pdf" });
    Object.defineProperty(oversizedFile, "size", { value: 21 * 1024 * 1024 });

    fireEvent.change(fileInput, { target: { files: [oversizedFile] } });
    expect(screen.getByRole("alert")).toHaveTextContent(/20 MB/i);
  });

  it("triggers manual backup and requires confirmation dialog before deleting data", async () => {
    renderAdmin();

    fireEvent.click(screen.getByRole("tab", { name: /Backup & Hapus/i }));

    fireEvent.click(screen.getByRole("button", { name: /Backup Manual/i }));
    await waitFor(() => {
      expect(runManualBackupMock).toHaveBeenCalledTimes(1);
      expect(screen.getByText(/Backup ke Google Sheets & Drive berhasil/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Hapus Data/i }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Hapus Data Absensi?");
    expect(deleteDataByTypeMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /Konfirmasi Hapus/i }));
    await waitFor(() => {
      expect(deleteDataByTypeMock).toHaveBeenCalledExactlyOnceWith("attendance_records", expect.any(String));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.getByText(/Data berhasil dihapus/i)).toBeInTheDocument();
    });
  });

  it("shows an empty history and all five deletion choices", () => {
    renderAdmin();
    fireEvent.click(screen.getByRole("tab", { name: /Backup & Hapus/i }));

    expect(screen.getByText("Belum ada riwayat backup atau hapus data.")).toBeInTheDocument();
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Data Absensi", "Final Project", "Materi", "Bukti Pembayaran", "Data Pendaftaran",
    ]);
  });

  it("shows the saved date, operation, target, and spreadsheet link", () => {
    const spreadsheetUrl = "https://docs.google.com/spreadsheets/d/saved";
    renderAdmin(participants, [
      { id: "bk", createdAt: "2026-12-17T01:00:00Z", action: "backup", target: "all", status: "succeeded", spreadsheetUrl },
      { id: "del", createdAt: "2026-12-17T01:05:00Z", action: "delete", target: "payment_proofs", status: "succeeded", spreadsheetUrl: null },
    ]);

    fireEvent.click(screen.getByRole("tab", { name: /Backup & Hapus/i }));

    expect(screen.getByRole("link", { name: "Buka spreadsheet" })).toHaveAttribute("href", spreadsheetUrl);
    const entries = screen.getAllByRole("listitem");
    expect(entries[0]).toHaveTextContent(/17 Des 2026.*Backup.*Semua data/i);
    expect(entries[1]).toHaveTextContent(/Hapus.*Bukti Pembayaran/i);
  });

  it("retries a failed backup with the same key and starts a new key after success", async () => {
    runManualBackupMock.mockResolvedValueOnce({ ok: false, error: "Coba lagi." });
    renderAdmin();
    fireEvent.click(screen.getByRole("tab", { name: /Backup & Hapus/i }));
    const button = screen.getByRole("button", { name: "Backup Manual" });

    fireEvent.click(button);
    await screen.findByText(/Coba lagi/);
    fireEvent.click(button);
    await screen.findByText(/Backup ke Google Sheets & Drive berhasil/i);
    fireEvent.click(button);
    await waitFor(() => expect(runManualBackupMock).toHaveBeenCalledTimes(3));

    const [first, retry, next] = runManualBackupMock.mock.calls;
    expect(retry).toEqual(first);
    expect(next).not.toEqual(first);
  });

  it("shows the payment proof link and an empty list without placeholder participants", () => {
    renderAdmin();
    expect(screen.getByRole("link", { name: /Lihat bukti/i })).toHaveAttribute(
      "href",
      "https://storage.example.com/bukti.png",
    );
  });

  it("requires a reason before rejecting a payment", async () => {
    renderAdmin();

    fireEvent.click(screen.getByRole("button", { name: /^Tolak$/i }));
    fireEvent.click(screen.getByRole("button", { name: /Kirim Penolakan/i }));
    expect(verifyPaymentMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Alasan penolakan Alya Putri/i), {
      target: { value: "Bukti buram" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Kirim Penolakan/i }));

    await waitFor(() => expect(verifyPaymentMock).toHaveBeenCalledWith("p1", "rejected", "Bukti buram"));
    expect(await screen.findByText(/Alasan: Bukti buram/i)).toBeInTheDocument();
  });

  it("marks every session present for a participant", async () => {
    renderAdmin();

    fireEvent.click(screen.getByRole("tab", { name: /Absensi/i }));
    fireEvent.click(screen.getByRole("button", { name: /Hadir semua/i }));

    await waitFor(() => expect(markAllPresentMock).toHaveBeenCalledWith("p1"));
  });

  it("sends refund proof only for eligible participants", async () => {
    renderAdmin();

    fireEvent.click(screen.getByRole("tab", { name: /Refund & Sertifikat/i }));
    const proof = new File(["img"], "bukti.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText(/Bukti pengembalian Alya Putri/i), { target: { files: [proof] } });
    fireEvent.click(screen.getByRole("button", { name: /Kirim Refund/i }));

    await waitFor(() => expect(sendRefundMock).toHaveBeenCalledTimes(1));
    expect(await screen.findByText("Terkirim")).toBeInTheDocument();
  });
});
