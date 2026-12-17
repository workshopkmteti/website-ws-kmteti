"use client";

import { useState, type ReactNode } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { getInitials } from "@/utils/initials";

type DashboardShellProps = {
  activeHref: string;
  userName?: string;
  userRole?: string;
  notificationCount?: number;
  children: ReactNode;
};

export default function DashboardShell({
  activeHref,
  userName = "John Doe",
  userRole = "Peserta",
  notificationCount = 0,
  children,
}: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const userInitial = getInitials(userName);

  return (
    <div className="dashboard-layout">
      <Sidebar
        activeHref={activeHref}
        userName={userName}
        userRole={userRole}
        userInitial={userInitial}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="dashboard-main">
        <Topbar
          notificationCount={notificationCount}
          onMenuClick={() => setSidebarOpen(true)}
          variant={activeHref === "/dashboard" ? "search" : "workshop"}
        />
        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  );
}
