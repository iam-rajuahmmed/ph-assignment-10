"use client";

import {
  LayoutDashboard,
  PlusCircle,
  ClipboardList,
  CreditCard,
  User,
} from "lucide-react";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { DashboardShell, type SidebarNavItem } from "@/components/layout/DashboardShell";

const CUSTOMER_NAV: SidebarNavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/request-pickup", label: "Request Pickup", icon: PlusCircle },
  { href: "/dashboard/requests", label: "My Requests", icon: ClipboardList },
  { href: "/dashboard/payments", label: "Payment History", icon: CreditCard },
  { href: "/dashboard/profile", label: "My Profile", icon: User },
];

export default function CustomerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRoles={["customer"]}>
      <DashboardShell
        title="Customer Portal"
        subtitle="Manage waste collection requests, payments, and recycling impact"
        roleLabel="Customer"
        navItems={CUSTOMER_NAV}
      >
        {children}
      </DashboardShell>
    </RoleGuard>
  );
}
