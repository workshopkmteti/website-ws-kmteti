import { Suspense } from "react";
import Link from "next/link";
import { CourseLoading } from "@/components/CoursePanel";
import DashboardShell from "@/components/DashboardShell";
import PaymentForm from "@/components/PaymentForm";

export default function CoursePaymentPage() {
  return (
    <DashboardShell activeHref="/course/register">
      <div className="mx-auto flex w-full max-w-[68rem] flex-col gap-3 pt-3 pb-5 lg:w-[calc(100%-5rem)] lg:pt-12 lg:pb-32 xl:w-[calc(100%-6rem)]">
        <Link
          href="/course/register"
          className="w-fit rounded-sm py-1 font-sans text-xs text-[#e6edf4] underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          ← Kembali pilih program
        </Link>
        <Suspense fallback={<CourseLoading />}>
          <PaymentForm />
        </Suspense>
      </div>
    </DashboardShell>
  );
}
