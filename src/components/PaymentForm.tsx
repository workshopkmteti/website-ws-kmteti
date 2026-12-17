"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Plus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { submitRegistrationAction } from "@/actions/registration";
import CoursePanel, { courseButtonSurface, courseSubmitClassName } from "./CoursePanel";

export default function PaymentForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawCourses = searchParams.get("courses");
  const selectedCourses = rawCourses
    ? rawCourses
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean)
    : [];

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    if (file.size > 1024 * 1024) {
      setError("Ukuran file maksimal 1 MB!");
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError("Hanya boleh upload gambar!");
      return;
    }

    setError(null);
    setSelectedFile(file);
    const imageUrl = URL.createObjectURL(file);
    setPreview(imageUrl);
  };

  const handleSubmit = async () => {
    if (selectedCourses.length === 0) {
      setError("Pilih minimal satu program terlebih dahulu.");
      return;
    }
    if (!selectedFile) {
      setError("Silakan upload bukti pembayaran terlebih dahulu.");
      return;
    }
    setError(null);
    setPending(true);
    try {
      const formData = new FormData();
      formData.append("courses", selectedCourses.join(","));
      formData.append("proof", selectedFile);

      const res = await submitRegistrationAction(formData);
      if (!res.ok) {
        setError(res.error ?? "Gagal mengirim bukti pembayaran.");
        return;
      }
      router.push("/dashboard");
    } finally {
      setPending(false);
    }
  };

  return (
    <CoursePanel>
      <h1 className="relative mb-4 text-center font-sans text-2xl leading-tight font-semibold sm:text-3xl lg:text-[clamp(2rem,3.4vw,3.125rem)]">
        PAYMENT
      </h1>

      {selectedCourses.length > 0 ? (
        <ul className="relative mb-4 flex w-full max-w-[42rem] flex-col gap-1 rounded-xl border border-[#c6c6c6]/45 bg-[#241330]/60 px-3 py-2 text-center font-[family-name:var(--font-quicksand)] text-sm font-bold wrap-anywhere">
          {selectedCourses.map((course) => (
            <li key={course}>{course}</li>
          ))}
        </ul>
      ) : (
        <p role="status" className="relative mb-4 w-full max-w-[42rem] rounded-xl border border-[#c6c6c6]/45 bg-[#241330]/60 px-3 py-2 text-center font-[family-name:var(--font-quicksand)] text-sm font-bold">
          Belum ada program yang dipilih. Silakan kembali untuk memilih program.
        </p>
      )}

      <div className="relative mb-5 aspect-square w-full max-w-[42rem] overflow-hidden rounded-xl bg-[#d9d9d9] sm:mb-8">
        <Image
          src="/QRIS.jpeg"
          alt="QRIS Barcode"
          fill
          sizes="(min-width: 1024px) 42rem, (min-width: 640px) calc(100vw - 6rem), calc(100vw - 3rem)"
          className="object-contain p-2 sm:p-3"
        />
      </div>

      <section className="relative mb-5 flex w-full max-w-[42rem] flex-col gap-2.5 rounded-xl bg-[#d9d9d9] pb-2.5 sm:mb-8 sm:gap-3.5 sm:pb-4">
        <h2 className={`${courseButtonSurface} relative w-full px-2 py-1.5 text-center text-xs leading-tight sm:text-base lg:text-2xl`}>
          UPLOAD THE PROOFING PAYMENT
        </h2>

        <input
          type="file"
          accept="image/*"
          aria-label="Upload bukti pembayaran"
          className="hidden"
          ref={fileInputRef}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) handleFile(file);
          }}
          className={`relative mx-2.5 flex min-h-28 min-w-0 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border px-3 font-sans text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243762] sm:mx-4 sm:min-h-36 sm:text-sm ${
            isDragging
              ? "border-[#2a4580] bg-[#c8d4eb] text-[#011d3e]"
              : "border-[#bcbcbc] bg-[#d9d9d9] text-[#475569] hover:bg-[#cfcfcf]"
          }`}
        >
          {preview ? (
            <>
              <Image
                src={preview}
                alt="Proof preview"
                fill
                unoptimized
                className="object-contain"
              />
              <span className="absolute right-2 bottom-2 left-2 w-fit max-w-[calc(100%-1rem)] truncate rounded-full bg-[#0c1836]/90 px-3 py-1 font-sans text-xs font-semibold text-[#e6edf4] shadow">
                {selectedFile?.name ?? "Ganti gambar"}
              </span>
            </>
          ) : (
            <>
              <Plus className="size-6 shrink-0 sm:size-8" aria-hidden="true" />
              <span>
                {isDragging ? "Drop the proof image here" : "Upload or drag the proof here"}
              </span>
            </>
          )}
        </button>
      </section>

      {error && (
        <p role="alert" className="relative mb-4 w-full max-w-[42rem] rounded-xl border border-rose-200/40 bg-[#451b3b] px-3 py-2 text-center font-[family-name:var(--font-quicksand)] text-sm font-bold text-rose-100">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={pending}
        aria-busy={pending}
        className={courseSubmitClassName}
      >
        {pending ? "UPLOADING..." : "SUBMIT"}
      </button>
    </CoursePanel>
  );
}
