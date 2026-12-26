"use client";

import {
  LayoutDashboard,
  ClipboardList,
  Recycle,
} from "lucide-react";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { DashboardShell, type SidebarNavItem } from "@/components/layout/DashboardShell";

const OPERATOR_NAV: SidebarNavItem[] = [
  { href: "/operator/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/operator/requests", label: "Assigned Requests", icon: ClipboardList },
  { href: "/operator/recycling", label: "Waste & Recycling", icon: Recycle },
];

export default function OperatorDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRoles={["operator"]}>
      <DashboardShell
        title="Operator Portal"
        subtitle="Manage assigned pickups, actual weights, and recycling processing"
        roleLabel="Operator"
        navItems={OPERATOR_NAV}
      >
        {children}
      </DashboardShell>
    </RoleGuard>
  );
}
