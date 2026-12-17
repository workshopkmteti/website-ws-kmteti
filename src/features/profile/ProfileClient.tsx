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
      <div className="@container mx-auto w-full max-w-4xl rounded-[clamp(1.5rem,3vw,2.5rem)] bg-radial-[ellipse_120%_70%_at_10%_0%] from-[#3626a7] via-[#360568] to-[#1e0339]">
        <div className="flex flex-col gap-5 px-3 py-6 @md:gap-7 @md:px-7 @md:py-10 @3xl:px-14 @3xl:py-14">
          <ProfileHeader
            user={{
              name: form.fullName,
              initials: getInitials(form.fullName),
              university: form.university,
              badges: initialProfile.badges,
            }}
          />

          <SectionCard title="Informasi Pribadi">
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
          </SectionCard>

          <SectionCard title="Informasi Akademik">
            {ACADEMIC_FIELDS.map((field) => (
              <InputField
                key={field.key}
                label={field.label}
                type={field.type}
                value={form[field.key]}
                onChange={update(field.key)}
              />
            ))}
          </SectionCard>

          <SectionCard title="Akun">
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

            <div className="flex flex-wrap gap-2 @md:justify-end">
              <PasswordButton onClick={() => setShowPassword((prev) => !prev)}>
                {showPassword ? "Sembunyikan" : "Lihat Password"}
              </PasswordButton>

              <PasswordButton onClick={handleChangePassword}>Ubah Password</PasswordButton>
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

          <div className="flex justify-center pt-5 @md:pt-10 @3xl:pt-16">
            <SaveButton onClick={handleSave} />
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
