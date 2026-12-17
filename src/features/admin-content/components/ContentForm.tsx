import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import type { ActionResult } from "@/types/backend";

type ContentFormProps = {
  children?: ReactNode;
  submitLabel: string;
  submit: (formData: FormData) => Promise<ActionResult>;
  resetOnSuccess?: boolean;
  disabled?: boolean;
  confirmMessage?: string;
};

export const contentButtonClass =
  "inline-flex min-h-11 w-fit items-center rounded-[10px] bg-[#7C3AED] px-4 py-2 font-mono text-xs font-bold text-white hover:bg-[#6B21A8] disabled:cursor-not-allowed disabled:opacity-50";

export default function ContentForm({
  children, submitLabel, submit, resetOnSuccess, disabled, confirmMessage,
}: ContentFormProps) {
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || (confirmMessage && !window.confirm(confirmMessage))) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    setResult(null);

    startTransition(async () => {
      try {
        const response = await submit(data);
        setResult(response);
        if (response.ok && resetOnSuccess) form.reset();
      } catch {
        setResult({ ok: false, error: "Gagal menyimpan perubahan konten." });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      {children}
      <button
        type="submit"
        disabled={disabled || pending}
        className={confirmMessage
          ? "min-h-11 w-fit rounded-[10px] border border-rose-300/25 px-4 py-2 font-mono text-xs font-bold text-rose-300 hover:bg-rose-300/10 disabled:opacity-50"
          : contentButtonClass}
      >
        {pending ? "Memproses…" : submitLabel}
      </button>
      {result?.ok && (
        <p role="status" className="font-mono text-xs text-[#10b981]">Perubahan disimpan.</p>
      )}
      {result && !result.ok && (
        <p role="alert" className="font-mono text-xs text-rose-300">
          {result.error ?? "Gagal menyimpan perubahan konten."}
        </p>
      )}
    </form>
  );
}
