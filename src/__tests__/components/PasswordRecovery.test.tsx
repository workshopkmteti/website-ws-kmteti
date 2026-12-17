import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AuthSlider from "@/components/auth/AuthSlider";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";

const pushMock = vi.fn();
const loginActionMock = vi.fn();
const registerActionMock = vi.fn();
const signInWithGoogleActionMock = vi.fn();
const requestPasswordResetActionMock = vi.fn();
const changePasswordActionMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/actions/auth", () => ({
  loginAction: (...args: unknown[]) => loginActionMock(...args),
  registerAction: (...args: unknown[]) => registerActionMock(...args),
  signInWithGoogleAction: (...args: unknown[]) => signInWithGoogleActionMock(...args),
  requestPasswordResetAction: (...args: unknown[]) => requestPasswordResetActionMock(...args),
}));

vi.mock("@/actions/profile", () => ({
  changePasswordAction: (...args: unknown[]) => changePasswordActionMock(...args),
}));

describe("Login forgot-password link and register password validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders a 'Lupa password?' link to /auth/forgot-password on login form", () => {
    render(<AuthSlider initialMode="login" />);

    const links = screen.getAllByRole("link", { name: /Lupa password\?/i });
    expect(links.length).toBeGreaterThan(0);
    expect(links[0]).toHaveAttribute("href", "/auth/forgot-password");
  });

  it("rejects short passwords on register form before calling registerAction", async () => {
    render(<AuthSlider initialMode="register" />);
    const confirmInput = screen.getAllByLabelText(/Konfirmasi Password/i)[0];
    const registerForm = confirmInput.closest("form")!;
    const scoped = within(registerForm);

    fireEvent.change(scoped.getByLabelText(/^Email$/i), { target: { value: "alya@ugm.ac.id" } });
    fireEvent.change(scoped.getByLabelText(/^Password$/i), { target: { value: "pendek" } });
    fireEvent.change(confirmInput, { target: { value: "pendek" } });
    fireEvent.submit(registerForm);

    await waitFor(() => {
      expect(screen.getAllByRole("alert")[0]).toHaveTextContent(/minimal 8 karakter/i);
    });
    expect(registerActionMock).not.toHaveBeenCalled();
  });
});

describe("ForgotPasswordForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("submits email to requestPasswordResetAction and shows confirmation", async () => {
    requestPasswordResetActionMock.mockResolvedValueOnce({ ok: true });

    render(<ForgotPasswordForm />);

    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: "alya@ugm.ac.id" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Kirim Tautan Reset/i }));

    await waitFor(() => {
      expect(requestPasswordResetActionMock).toHaveBeenCalledWith(
        "alya@ugm.ac.id",
        window.location.origin,
      );
      expect(screen.getByRole("status")).toHaveTextContent(/tautan reset password/i);
    });

    expect(screen.getByRole("link", { name: /Masuk/i })).toHaveAttribute("href", "/auth/login");
  });

  it("displays an error alert when requestPasswordResetAction fails", async () => {
    requestPasswordResetActionMock.mockResolvedValueOnce({
      ok: false,
      error: "Terlalu banyak permintaan.",
    });

    render(<ForgotPasswordForm />);

    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: "alya@ugm.ac.id" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Kirim Tautan Reset/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Terlalu banyak permintaan.");
    });
  });
});

describe("ResetPasswordForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates minimum password length and confirmation before calling changePasswordAction", async () => {
    render(<ResetPasswordForm />);
    const form = screen.getByLabelText(/Password Baru/i).closest("form")!;

    fireEvent.change(screen.getByLabelText(/Password Baru/i), { target: { value: "short" } });
    fireEvent.change(screen.getByLabelText(/Konfirmasi Password/i), { target: { value: "short" } });
    fireEvent.submit(form);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/minimal 8 karakter/i);
    });
    expect(changePasswordActionMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Password Baru/i), {
      target: { value: "passwordbaru1" },
    });
    fireEvent.change(screen.getByLabelText(/Konfirmasi Password/i), {
      target: { value: "berbeda12345" },
    });
    fireEvent.submit(form);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/tidak cocok/i);
    });
    expect(changePasswordActionMock).not.toHaveBeenCalled();
  });

  it("updates password via changePasswordAction and redirects to /auth/login", async () => {
    changePasswordActionMock.mockResolvedValueOnce({ ok: true });

    render(<ResetPasswordForm />);

    fireEvent.change(screen.getByLabelText(/Password Baru/i), {
      target: { value: "passwordbaru123" },
    });
    fireEvent.change(screen.getByLabelText(/Konfirmasi Password/i), {
      target: { value: "passwordbaru123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Simpan Password Baru/i }));

    await waitFor(() => {
      expect(changePasswordActionMock).toHaveBeenCalledWith("passwordbaru123", "passwordbaru123");
      expect(screen.getByRole("status")).toHaveTextContent(/berhasil diperbarui/i);
      expect(pushMock).toHaveBeenCalledWith("/auth/login");
    });
  });

  it("shows session-expired guidance when changePasswordAction returns Unauthorized", async () => {
    changePasswordActionMock.mockResolvedValueOnce({ ok: false, error: "Unauthorized" });

    render(<ResetPasswordForm />);

    fireEvent.change(screen.getByLabelText(/Password Baru/i), {
      target: { value: "passwordbaru123" },
    });
    fireEvent.change(screen.getByLabelText(/Konfirmasi Password/i), {
      target: { value: "passwordbaru123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Simpan Password Baru/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/kedaluwarsa/i);
    });
    expect(pushMock).not.toHaveBeenCalled();
  });
});
