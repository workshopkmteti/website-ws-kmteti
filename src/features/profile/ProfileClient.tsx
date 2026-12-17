"use client";

import { useState, useTransition } from "react";
import { changePasswordAction, saveProfileAction } from "@/actions/profile";
import DashboardShell from "@/components/DashboardShell";
import ProfileHeader from "@/components/profile/ProfileHeader";
import SectionCard from "@/components/profile/SectionCard";
import InputField from "@/components/profile/InputField";
import SaveButton from "@/components/profile/SaveButton";
import PasswordButton from "@/components/profile/PasswordButton";
import { PERSONAL_FIELDS, ACADEMIC_FIELDS } from "@/data/profile";
import { getInitials } from "@/utils/initials";
import type { UserProfileData } from "@/types/profile";

type ProfileClientProps = {
  initialProfile: UserProfileData;
};

type ProfileForm = Pick<
  UserProfileData,
  "fullName" | "email" | "phone" | "nim" | "university" | "major" | "batch"
>;

export default function ProfileClient({ initialProfile }: ProfileClientProps) {
  const [form, setForm] = useState<ProfileForm>({
    fullName: initialProfile.fullName,
    email: initialProfile.email,
    phone: initialProfile.phone,
    nim: initialProfile.nim,
    university: initialProfile.university,
    major: initialProfile.major,
    batch: initialProfile.batch,
  });
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const update = (key: keyof ProfileForm) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const report = (result: { ok: boolean; error?: string }, successMessage: string) => {
    setStatusMessage(result.ok ? successMessage : null);
    setErrorMessage(result.ok ? null : (result.error ?? "Terjadi kesalahan."));
  };

  const handleSave = () => {
    const formData = new FormData();
    (Object.keys(form) as Array<keyof ProfileForm>).forEach((key) => formData.append(key, form[key]));

    startTransition(async () => {
      report(await saveProfileAction(formData), "Profil berhasil disimpan.");
    });
  };

  const handleChangePassword = () => {
    startTransition(async () => {
      const result = await changePasswordAction(newPassword, confirmPassword);
      report(result, "Password berhasil diubah.");
      if (result.ok) {
        setNewPassword("");
        setConfirmPassword("");
      }
    });
  };

  return (
    <DashboardShell activeHref="/profile" userName={form.fullName} userRole={initialProfile.role}>
      <div className="relative">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-32 top-10 h-72 w-72 rounded-full bg-purple-600/30 blur-3xl" />
          <div className="absolute right-0 top-80 h-80 w-80 rounded-full bg-fuchsia-500/20 blur-3xl" />
        </div>

        <div className="relative mx-auto flex w-full max-w-3xl flex-col gap-5">
          <ProfileHeader
            user={{
              name: form.fullName,
              initials: getInitials(form.fullName),
              university: form.university,
              badges: initialProfile.badges,
            }}
          />

          <SectionCard title="INFORMASI PERSONAL">
            <div className="space-y-4">
              {PERSONAL_FIELDS.map((field) => (
                <InputField
                  key={field.key}
                  label={field.label}
                  type={field.type}
                  value={form[field.key]}
                  onChange={update(field.key)}
                  readOnly={field.key === "email"}
                />
              ))}
            </div>
          </SectionCard>

          <SectionCard title="INFORMASI AKADEMIK">
            <div className="space-y-4">
              {ACADEMIC_FIELDS.map((field) => (
                <InputField
                  key={field.key}
                  label={field.label}
                  type={field.type}
                  value={form[field.key]}
                  onChange={update(field.key)}
                />
              ))}
            </div>
          </SectionCard>

          <SectionCard title="KEAMANAN">
            <div className="space-y-4">
              <InputField
                label="Password Baru"
                type={showPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <InputField
                label="Konfirmasi Password Baru"
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />

              <div className="flex flex-wrap gap-3">
                <PasswordButton onClick={() => setShowPassword((prev) => !prev)}>
                  {showPassword ? "Sembunyikan" : "Lihat Password"}
                </PasswordButton>

                <PasswordButton onClick={handleChangePassword}>Ubah Password</PasswordButton>
              </div>
            </div>
          </SectionCard>

          {errorMessage && (
            <p role="alert" className="text-center font-mono text-xs text-rose-300">
              {errorMessage}
            </p>
          )}
          {statusMessage && (
            <p role="status" className="text-center font-mono text-xs text-[#10b981]">
              {statusMessage}
            </p>
          )}

          <div className="flex justify-center pt-4">
            <SaveButton onClick={handleSave} />
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
