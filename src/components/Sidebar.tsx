"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { X } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import type { NavItem } from "@/types/dashboard";

const IMAGES = {
  logo: "/logowsdankmteti.svg",
  dashboard: "/dashboardicon.svg",
  pelatihan: "/pelatihanicon.svg",
  materi: "/materiicon.svg",
  penugasan: "/penugasanicon.svg",
  jadwal: "/jadwalicon.svg",
  kompetisi: "/kompetisiicon.svg",
  pengumuman: "/pengumumanicon.svg",
  settings: "/settingsicon.svg",
  help: "/helpicon.svg",
  logout: "/logouticon.svg",
  mascot: "/Mascot67.svg",
} as const;

const NAV_PRIMARY: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", iconSrc: IMAGES.dashboard },
  { label: "Pelatihan", href: "/course/register", iconSrc: IMAGES.pelatihan },
  { label: "Materi", href: "/materials", iconSrc: IMAGES.materi },
  { label: "Penugasan", href: "/assignment", iconSrc: IMAGES.penugasan },
  { label: "Jadwal", href: "/jadwal", iconSrc: IMAGES.jadwal },
  { label: "Kompetisi", href: "/competition", iconSrc: IMAGES.kompetisi },
  { label: "Pengumuman", href: "/pengumuman", iconSrc: IMAGES.pengumuman },
  { label: "Absensi", href: "/attendance", iconSrc: IMAGES.jadwal },
  { label: "Sertifikat", href: "/certificate", iconSrc: IMAGES.materi },
  { label: "Team Match", href: "/team-match", iconSrc: IMAGES.help },
];

const NAV_SECONDARY: NavItem[] = [
  { label: "Admin", href: "/admin", iconSrc: IMAGES.settings },
  { label: "Profil", href: "/profile", iconSrc: IMAGES.settings },
];

type SidebarProps = {
  activeHref: string;
  userName: string;
  userRole: string;
  userInitial: string;
  isOpen: boolean;
  onClose: () => void;
};

function NavSection({ items, activeHref }: { items: NavItem[]; activeHref: string }) {
  return (
    <ul className="flex flex-col gap-0.5" role="list">
      {items.map(({ label, href, iconSrc }) => {
        const active = activeHref === href;
        return (
          <li key={href}>
            <Link
              href={href}
              className={`flex min-h-10 items-center gap-3 rounded-[10px] border px-3 py-2 font-semibold transition-colors xl:min-h-11 xl:gap-4 ${active ? "border-[#5e3786] bg-linear-to-r from-[#5e3786]/50 to-[#333333]/50 shadow-[0_4px_10px_#5e378666]" : "border-transparent hover:bg-white/10"}`}
              aria-current={active ? "page" : undefined}
            >
              <Image src={iconSrc} alt="" width={28} height={28} className="size-6 shrink-0 object-contain xl:size-7" />
              <span className="flex-1">{label}</span>
              {active && <span className="mr-1 size-2 shrink-0 rounded-full bg-white" aria-hidden="true" />}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function Sidebar({ activeHref, userName, userRole, userInitial, isOpen, onClose }: SidebarProps) {
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [isSigningOut, startSignOut] = useTransition();
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen) closeButton.current?.focus();
  }, [isOpen]);

  const handleLogout = () => {
    setLogoutError(null);
    startSignOut(async () => {
      const result = await logoutAction();
      if (!result.ok) {
        setLogoutError(result.error ?? "Gagal keluar. Coba lagi.");
        return;
      }
      window.location.assign("/auth/login");
    });
  };

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-30 bg-black/55 lg:hidden" onClick={onClose} aria-hidden="true" />
      )}

      <aside
        id="lms-sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex h-dvh w-60 max-w-[calc(100%-2.5rem)] shrink-0 flex-col overflow-y-auto overscroll-contain bg-[linear-gradient(160deg,#98a9e2_0%,#7784ae_14%,#2a3559_43%,#293354_100%)] px-2 py-3 text-[15px] text-white transition-transform motion-reduce:transition-none lg:visible lg:sticky lg:top-0 lg:w-54 lg:translate-x-0 xl:w-64 xl:text-base 2xl:w-72 ${isOpen ? "visible translate-x-0" : "invisible -translate-x-full"}`}
        onKeyDown={(event) => {
          if (event.key === "Escape" && isOpen) onClose();
        }}
      >
        <button ref={closeButton} type="button" className="inline-flex size-10 shrink-0 items-center justify-center self-end rounded-lg hover:bg-white/10 lg:hidden" onClick={onClose} aria-label="Tutup menu">
          <X size={20} />
        </button>

        <div className="flex shrink-0 flex-col items-center px-1 pt-1.5">
          <Image
            src={IMAGES.logo}
            alt="Workshop KMTETI FT UGM"
            width={207}
            height={66}
            className="h-auto w-36 object-contain xl:w-39"
            priority
          />

          <Image
            src={IMAGES.mascot}
            alt=""
            width={340}
            height={364}
            className="-my-5 h-auto w-full max-w-57 object-contain"
          />
        </div>

        <nav aria-label="Navigasi LMS" className="flex flex-col gap-3">
          <NavSection items={NAV_PRIMARY} activeHref={activeHref} />
          <div className="mx-3 border-t border-[#78589a]/55" />
          <NavSection items={NAV_SECONDARY} activeHref={activeHref} />
        </nav>

        <div className="mx-2 mt-3 shrink-0 rounded-[10px] border border-[#5e3786] bg-radial-[ellipse_at_25%_25%] from-[#5e3786]/50 to-[#1e0339]/50 shadow-[0_4px_10px_#5e378666]">
          <div className="flex items-center gap-2.5 p-2.5">
            <div className="relative flex size-12 shrink-0 items-center justify-center rounded-full bg-radial-[circle_at_25%_15%] from-[#360568] to-[#1e0339] text-xl font-extrabold text-white">
              {userInitial}
              <span className="absolute right-0 bottom-0 size-3 rounded-full bg-[#37cd85]" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate font-extrabold leading-tight text-white">{userName}</div>
              <div className="text-xs text-[#ebe6f0]">{userRole}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isSigningOut}
            className="flex min-h-11 w-full items-center gap-3 rounded-b-[inherit] border-t border-[#78589a]/50 px-3 text-left font-semibold transition-colors hover:bg-white/10 disabled:opacity-60"
            aria-label="Logout"
          >
            <Image src={IMAGES.logout} alt="" width={26} height={26} className="size-6 object-contain" />
            <span>Logout</span>
          </button>
          {logoutError && (
            <p role="alert" className="px-3 text-xs text-rose-300">
              {logoutError}
            </p>
          )}
        </div>
      </aside>
    </>
  );
}
