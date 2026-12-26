"use client";

import {
  LayoutDashboard,
  ClipboardList,
  Layers,
  Users,
  MapPin,
} from "lucide-react";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { DashboardShell, type SidebarNavItem } from "@/components/layout/DashboardShell";

const ADMIN_NAV: SidebarNavItem[] = [
  { href: "/admin/dashboard", label: "Overview & Analytics", icon: LayoutDashboard },
  { href: "/admin/requests", label: "Collection Requests", icon: ClipboardList },
  { href: "/admin/categories", label: "Waste Categories", icon: Layers },
  { href: "/admin/operators", label: "Operators", icon: Users },
  { href: "/admin/areas", label: "Areas & Centers", icon: MapPin },
];

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRoles={["admin"]}>
      <DashboardShell
        title="Admin Control Center"
        subtitle="Platform analytics, waste categories, operators, areas, and request approvals"
        roleLabel="Administrator"
        navItems={ADMIN_NAV}
      >
        {children}
      </DashboardShell>
    </RoleGuard>
  );
}
