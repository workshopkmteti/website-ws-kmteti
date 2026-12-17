import Image from "next/image";
import type { ReactNode } from "react";

export const courseGlassBorder =
  "before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-linear-to-r before:from-[#c6c6c6] before:to-[#5e3786] before:p-0.5 before:mask-[linear-gradient(#fff_0_0),linear-gradient(#fff_0_0)] before:[mask-clip:content-box,border-box] before:mask-exclude";

export const courseButtonSurface =
  "rounded-xl border-2 border-transparent bg-[linear-gradient(180deg,#354787,#1b103c),linear-gradient(100deg,#c6c6c6,#5e3786)] [background-clip:padding-box,border-box] [background-origin:border-box] font-sans font-semibold text-[#e6edf4] shadow-[0_2px_8px_#011d3e5c,inset_0_2px_4px_#0004]";

export const courseSubmitClassName =
  `${courseButtonSurface} inline-flex min-h-11 w-full max-w-80 cursor-pointer items-center justify-center gap-2 px-3 py-1 text-lg leading-tight motion-safe:transition hover:enabled:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-65 sm:text-2xl lg:min-h-14 lg:text-[clamp(1.5rem,2.7vw,2.5rem)]`;

export default function CoursePanel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`relative mx-auto flex w-full max-w-[68rem] flex-col items-center rounded-3xl bg-[linear-gradient(142deg,#c6c6c699_-3.6%,#5e378699_90.5%)] px-3 py-6 text-[#e6edf4] sm:rounded-[2.25rem] sm:px-8 lg:px-[7%] lg:py-12 ${courseGlassBorder} ${className}`}>
      <Image
        src="/course-mascot.svg"
        alt=""
        width={603}
        height={526}
        className="pointer-events-none absolute -top-13 -left-23 hidden h-auto w-72 rotate-[5.21deg] lg:block xl:-top-15 xl:-left-29 xl:w-80"
      />
      <Image
        src="/course-atom.svg"
        alt=""
        width={210}
        height={184}
        className="pointer-events-none absolute top-full -right-5 mt-3 hidden h-auto w-28 -rotate-65 lg:block xl:-right-8 xl:w-32"
      />
      {children}
    </section>
  );
}

export function CourseLoading() {
  return (
    <CoursePanel>
      <p role="status" className="py-10 text-center font-sans text-sm text-[#e6edf4]">
        Memuat…
      </p>
    </CoursePanel>
  );
}
