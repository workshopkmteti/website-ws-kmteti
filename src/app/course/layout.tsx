import type { ReactNode } from "react";

export { privateMetadata as metadata } from "../_components/PrivateLayout";

export default function CourseLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_23%_0%,#3626a7_0%,#360568_34%,transparent_72%),radial-gradient(ellipse_at_90%_85%,#360568_0%,#1e0339_70%)]">
      {children}
    </div>
  );
}
