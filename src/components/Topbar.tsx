"use client";

import { useState, type ReactNode, type Ref } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Menu } from "lucide-react";
import LogoUpright from "./LogoUpright";

const imgSubtract3 = "/search-icon.svg";
const imgBell2 = "/bell-icon.svg";
const imgUnion = "/profile-icon.svg";

type TopbarProps = {
  notificationCount?: number;
  onMenuClick?: () => void;
  menuButtonRef?: Ref<HTMLButtonElement>;
  menuOpen?: boolean;
  heading?: ReactNode;
  onSearch?: (query: string) => void;
  variant?: "search" | "workshop";
};

type TopbarSearchProps = {
  onSearch?: (query: string) => void;
};

function TopbarSearch({ onSearch }: TopbarSearchProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;

    if (onSearch) {
      onSearch(trimmed);
    }
    router.push(`/course/register?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        handleSearch();
      }}
      className="flex min-w-0 max-w-96 flex-1 items-center rounded-[11px] border border-[#a39bd7]/25 bg-[#a38cba]/25 shadow-[inset_0_1px_4px_1px_#a39bd740,0_0_8px_4px_#26044a40] focus-within:border-[#c1b2d0]"
    >
      <button type="submit" aria-label="Cari" className="flex size-10 shrink-0 items-center justify-center rounded-[10px] sm:size-11">
        <Image src={imgSubtract3} alt="" width={28} height={28} className="size-5 object-contain sm:size-7" />
      </button>
      <input
        type="search"
        placeholder="Cari apapun..."
        className="min-w-0 flex-1 rounded-r-[10px] px-1 py-2 text-xs text-[#ebe6f0] outline-none placeholder:text-[#c1b2d0] sm:px-3 sm:text-base"
        aria-label="Cari konten"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
      />
    </form>
  );
}

export default function Topbar({
  onMenuClick,
  menuButtonRef,
  menuOpen,
  heading,
  onSearch,
  variant = "search",
}: TopbarProps) {
  return (
    <header className={`relative flex flex-wrap items-center gap-2 pb-3 sm:flex-nowrap sm:gap-4 ${variant === "search" ? "after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-linear-to-r after:from-transparent after:via-[#a38cba] after:to-transparent" : ""}`}>
      {onMenuClick && (
        <button
          ref={menuButtonRef}
          type="button"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-white/15 hover:bg-white/10 lg:hidden"
          onClick={onMenuClick}
          aria-label="Buka menu"
          aria-expanded={menuOpen}
          aria-controls="lms-sidebar"
        >
          <Menu size={20} />
        </button>
      )}

      {heading ? (
        <div className="order-last w-full min-w-0 sm:order-0 sm:w-auto sm:flex-1">{heading}</div>
      ) : variant === "workshop" ? (
        <div className="relative flex-1 overflow-hidden rounded-2xl bg-[rgba(163,140,186,0.25)] shadow-[0_0_8px_4px_rgba(38,4,74,0.25)] backdrop-blur-md">
          <div className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_1px_4px_1px_rgba(163,155,215,0.25)]" />
          <div className="relative flex items-center justify-between px-4 py-2 sm:px-7">
            <Link
              href="/"
              aria-label="Workshop KMTETI"
              className="relative h-8 w-20 shrink-0 sm:h-9 sm:w-24"
            >
              <LogoUpright className="h-full w-full" />
            </Link>
            <nav
              aria-label="Navigasi Workshop"
              className="hidden items-center gap-6 font-mono text-xs tracking-[0.5px] text-[#ebe6f0] md:flex"
            >
              <Link href="/#about" className="transition-opacity hover:opacity-70">
                About Us
              </Link>
              <Link href="/#programs" className="transition-opacity hover:opacity-70">
                Programs
              </Link>
              <Link href="/dashboard" className="transition-opacity hover:opacity-70">
                Dashboard
              </Link>
            </nav>
          </div>
        </div>
      ) : (
        <TopbarSearch onSearch={onSearch} />
      )}

      <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
        <Link
          href="/pengumuman"
          className={actionClasses}
          aria-label="Pengumuman"
        >
          <Image src={imgBell2} alt="" className="size-6 object-contain sm:size-8 lg:size-9" width={36} height={36} />
        </Link>
        <Link href="/profile" className={actionClasses} aria-label="Profil saya">
          <Image src={imgUnion} alt="" className="size-6 object-contain sm:size-8 lg:size-9" width={36} height={36} />
        </Link>
      </div>
    </header>
  );
}

const actionClasses = "grid size-10 place-items-center rounded-full bg-linear-to-b from-[#17022c] to-[#26294b] shadow-[0_4px_10px_#5e378666] hover:brightness-125 sm:size-12 lg:size-14";
