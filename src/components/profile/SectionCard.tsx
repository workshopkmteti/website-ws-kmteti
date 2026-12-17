import { ReactNode } from "react";
import { lmsSurface } from "../lmsStyles";

interface SectionCardProps {
    title: string;
    children: ReactNode;
}

export default function SectionCard({
    title,
    children,
}: SectionCardProps) {
    return (
        <section
            className={`${lmsSurface} rounded-[10px] p-3 @md:p-5`}
        >
            <h2 className="mb-3 text-lg font-semibold text-[#a38cba] @md:text-2xl">
                {title}
            </h2>

            <div className="space-y-4 @md:px-3 @md:pb-1 @3xl:space-y-5">
                {children}
            </div>
        </section>
    );
}
