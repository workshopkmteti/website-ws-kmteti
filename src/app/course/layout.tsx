import type { ReactNode } from "react";

export { privateMetadata as metadata } from "../_components/PrivateLayout";

export default function CourseLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[radial-gradient(70rem_33rem_at_25%_-4rem,#3626a7_0%,#360568_54%,transparent_100%),radial-gradient(ellipse_at_90%_85%,#360568_0%,#1e0339_70%)]">
      {children}
    </div>
  );
}
