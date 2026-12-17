import Image from "next/image";

import StatusBadge from "./StatusBadge";
import { ProfileUser } from "@/types/profile";
import { lmsSurface } from "../lmsStyles";

interface ProfileHeaderProps {
    user: ProfileUser;
}

export default function ProfileHeader({
    user,
}: ProfileHeaderProps) {
    return (
        <header className="flex min-w-0 flex-col items-center gap-6 pt-2 pb-2 @lg:flex-row @lg:gap-9 @3xl:gap-12 @3xl:px-2">
            <div className="relative shrink-0">
                <div className={`${lmsSurface} grid size-28 place-items-center rounded-full text-5xl font-bold text-[#ebe6f0] ring-8 ring-[#78589a]/10 ring-inset @lg:size-43 @lg:text-7xl @3xl:size-52 @3xl:text-8xl`}>
                    {user.initials}
                </div>

                <button
                    type="button"
                    aria-label="Ubah foto profil"
                    disabled
                    className="absolute -right-2 -bottom-1 grid size-12 place-items-center rounded-full border-2 border-[#5e3786] bg-[#1e0339] @lg:size-17 @3xl:size-22"
                >
                    <Image
                        src="/Type-Photo.svg"
                        alt=""
                        width={100}
                        height={100}
                        className="size-[54%] object-contain"
                    />
                </button>
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-2 text-center text-[#ebe6f0] @lg:text-left @3xl:gap-3">
                <div>
                    <p className="text-lg leading-tight font-bold @lg:text-2xl @3xl:text-3xl">
                        Welcome,
                    </p>

                    <h1 className="wrap-break-word text-3xl leading-tight font-bold uppercase @lg:text-5xl @3xl:text-[3.65rem]">
                        {user.name}
                    </h1>
                </div>

                <div className="flex flex-wrap justify-center gap-1.5 @lg:justify-start">
                    {user.badges.map((badge) => (
                        <StatusBadge
                            key={badge.label}
                            {...badge}
                        />
                    ))}
                </div>

                {user.university && (
                    <p className="flex min-w-0 items-center justify-center gap-2 text-sm @lg:justify-start @lg:text-lg">
                        <Image src="/Type-University.svg" alt="" width={100} height={101} className="size-7 shrink-0 object-contain @lg:size-9" />
                        <span className="min-w-0 wrap-break-word">{user.university}</span>
                    </p>
                )}
            </div>
        </header>
    );
}
