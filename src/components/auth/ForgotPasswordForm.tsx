"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { requestPasswordResetAction } from "@/actions/auth";
import AuthButton from "./AuthButton";
import AuthCard from "./AuthCard";
import AuthField from "./AuthField";
import { MailIcon } from "./icons";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setPending(true);
    try {
      const res = await requestPasswordResetAction(email, window.location.origin);
      if (!res.ok) {
        setError(res.error ?? "Gagal mengirim tautan reset password.");
        return;
      }
      setSuccess(
        "Tautan reset password telah dikirim ke email Anda. Silakan periksa kotak masuk atau folder spam.",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthCard eyebrow="Pemulihan Akun" title="Lupa Password">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <p className="text-center font-mono text-sm leading-relaxed tracking-[0.02em] text-[#c1b2d0]">
          Masukkan alamat email akun Anda. Kami akan mengirimkan tautan untuk mengatur ulang
          password.
        </p>
        <AuthField
          id="forgot-email"
          name="email"
          label="Email"
          type="email"
          placeholder="nama@email.com"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          icon={<MailIcon />}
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
          {pending ? "Mengirim..." : "Kirim Tautan Reset"}
        </AuthButton>
        <p className="text-center font-mono text-xs tracking-[0.02em] text-[#c1b2d0]">
          Ingat password Anda?{" "}
          <Link
            href="/auth/login"
            className="text-[#ebe6f0] underline underline-offset-4 hover:text-[#7d94dd]"
          >
            Masuk
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
