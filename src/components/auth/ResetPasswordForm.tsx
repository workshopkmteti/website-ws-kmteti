"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { changePasswordAction } from "@/actions/profile";
import { MIN_PASSWORD_LENGTH } from "@/utils/validation";
import AuthButton from "./AuthButton";
import AuthCard from "./AuthCard";
import AuthField from "./AuthField";
import { LockIcon } from "./icons";

export default function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password minimal ${MIN_PASSWORD_LENGTH} karakter.`);
      return;
    }

    if (password !== confirmPassword) {
      setError("Konfirmasi password tidak cocok.");
      return;
    }

    setPending(true);
    try {
      const res = await changePasswordAction(password, confirmPassword);
      if (!res.ok) {
        if (res.error === "Unauthorized") {
          setError(
            "Sesi reset password tidak valid atau sudah kedaluwarsa. Silakan minta tautan reset baru.",
          );
          return;
        }
        setError(res.error ?? "Gagal memperbarui password.");
        return;
      }
      setSuccess("Password berhasil diperbarui. Mengarahkan ke halaman masuk...");
      router.push("/auth/login");
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthCard eyebrow="Pemulihan Akun" title="Reset Password">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <p className="text-center font-mono text-sm leading-relaxed tracking-[0.02em] text-[#c1b2d0]">
          Buat password baru minimal {MIN_PASSWORD_LENGTH} karakter untuk akun Anda.
        </p>
        <AuthField
          id="reset-password"
          name="password"
          label="Password Baru"
          type="password"
          placeholder={`Minimal ${MIN_PASSWORD_LENGTH} karakter`}
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          icon={<LockIcon />}
          required
        />
        <AuthField
          id="reset-confirm-password"
          name="confirmPassword"
          label="Konfirmasi Password"
          type="password"
          placeholder="Ulangi password baru Anda"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          icon={<LockIcon />}
          required
        />
        {error && (
          <p role="alert" className="font-mono text-xs text-rose-300">
            {error}
          </p>
        )}
        {success && (
          <p role="status" className="font-mono text-xs text-[#37CD85]">
            {success}
          </p>
        )}
        <AuthButton className="mt-1 w-full" disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan Password Baru"}
        </AuthButton>
        <p className="text-center font-mono text-xs tracking-[0.02em] text-[#c1b2d0]">
          Tautan kedaluwarsa?{" "}
          <Link
            href="/auth/forgot-password"
            className="text-[#ebe6f0] underline underline-offset-4 hover:text-[#7d94dd]"
          >
            Minta tautan baru
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
