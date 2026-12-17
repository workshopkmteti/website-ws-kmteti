"use client";

import { useRef, useState, type ReactNode } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { getInitials } from "@/utils/initials";

type DashboardShellProps = {
  activeHref: string;
  userName?: string;
  userRole?: string;
  notificationCount?: number;
  heading?: ReactNode;
  children: ReactNode;
};

export default function DashboardShell({
  activeHref,
  userName = "John Doe",
  userRole = "Peserta",
  notificationCount = 0,
  heading,
  children,
}: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const userInitial = getInitials(userName);
  const search = ["/dashboard", "/jadwal", "/pengumuman"].includes(activeHref);

  return (
    <div className="flex min-h-dvh">
      <Sidebar
        activeHref={activeHref}
        userName={userName}
        userRole={userRole}
        userInitial={userInitial}
        isOpen={sidebarOpen}
        onClose={() => {
          setSidebarOpen(false);
          menuButton.current?.focus();
        }}
      />
      <div className={`min-w-0 flex-1 bg-[#1e0339] from-[#3626a7] via-[#360568] to-[#1e0339] [background-size:100%_min(100%,72rem)] bg-no-repeat ${heading ? "bg-radial-[ellipse_at_91%_4%]" : "bg-radial-[ellipse_at_14%_10%]"}`}>
        <div className="mx-auto max-w-400 px-3 pt-3 pb-10 sm:px-6 lg:px-8 lg:pt-5 2xl:px-10">
          <Topbar
            notificationCount={notificationCount}
            onMenuClick={() => setSidebarOpen(true)}
            menuButtonRef={menuButton}
            menuOpen={sidebarOpen}
            heading={heading}
            variant={search ? "search" : "workshop"}
          />
          <main className="@container flex min-w-0 flex-col gap-4 pt-4 sm:gap-5">{children}</main>
        </div>
      </div>
    </div>
  );
}
