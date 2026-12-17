import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProfileClient from "@/features/profile/ProfileClient";

const mockSaveProfile = vi.fn();
const mockChangePassword = vi.fn();

vi.mock("@/actions/profile", () => ({
  saveProfileAction: (...args: unknown[]) => mockSaveProfile(...args),
  changePasswordAction: (...args: unknown[]) => mockChangePassword(...args),
}));

vi.mock("@/components/DashboardShell", () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const profile = {
  fullName: "Alya Putri",
  email: "alya@ugm.ac.id",
  phone: "08123456789",
  nim: "22/499999/TK/54000",
  university: "Universitas Gadjah Mada",
  major: "Teknik Elektro",
  batch: "2022",
  role: "Peserta",
  badges: [{ label: "Active Participant", color: "emerald" }],
};

describe("ProfileClient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSaveProfile.mockResolvedValue({ ok: true });
    mockChangePassword.mockResolvedValue({ ok: true });
  });

  it("fills the form from the stored profile and locks the email", () => {
    render(<ProfileClient initialProfile={profile} />);

    expect(screen.getByLabelText("Nama Lengkap")).toHaveValue("Alya Putri");
    expect(screen.getByLabelText("NIM")).toHaveValue("22/499999/TK/54000");
    expect(screen.getByLabelText("Angkatan")).toHaveValue("2022");
    expect(screen.getByLabelText("Alamat Email")).toHaveAttribute("readonly");
  });

  it("presents the three Figma sections without exposing the current password", () => {
    render(<ProfileClient initialProfile={profile} />);

    expect(screen.getByRole("heading", { name: "Informasi Pribadi" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Informasi Akademik" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Akun" })).toBeInTheDocument();
    expect(screen.getByLabelText("Password Baru")).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: "Lihat Password" }));
    expect(screen.getByLabelText("Konfirmasi Password Baru")).toHaveAttribute("type", "text");
  });

  it("submits edited fields to the save action", async () => {
    render(<ProfileClient initialProfile={profile} />);

    fireEvent.change(screen.getByLabelText("Jurusan"), { target: { value: "Teknologi Informasi" } });
    fireEvent.click(screen.getByRole("button", { name: /^save$/i }));

    await waitFor(() => expect(mockSaveProfile).toHaveBeenCalled());
    const submitted = mockSaveProfile.mock.calls[0][0] as FormData;
    expect(submitted.get("major")).toBe("Teknologi Informasi");
    expect(await screen.findByText("Profil berhasil disimpan.")).toBeInTheDocument();
  });

  it("shows the server error when saving fails", async () => {
    mockSaveProfile.mockResolvedValue({ ok: false, error: "Nomor telepon tidak valid." });
    render(<ProfileClient initialProfile={profile} />);

    fireEvent.click(screen.getByRole("button", { name: /^save$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Nomor telepon tidak valid.");
  });

  it("changes the password and clears the fields afterwards", async () => {
    render(<ProfileClient initialProfile={profile} />);

    fireEvent.change(screen.getByLabelText("Password Baru"), { target: { value: "kata-sandi-baru" } });
    fireEvent.change(screen.getByLabelText("Konfirmasi Password Baru"), {
      target: { value: "kata-sandi-baru" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Ubah Password" }));

    await waitFor(() =>
      expect(mockChangePassword).toHaveBeenCalledWith("kata-sandi-baru", "kata-sandi-baru"),
    );
    expect(await screen.findByText("Password berhasil diubah.")).toBeInTheDocument();
    expect(screen.getByLabelText("Password Baru")).toHaveValue("");
  });
});
