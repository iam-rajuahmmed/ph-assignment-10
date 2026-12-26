"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { PageLoader } from "@/components/ui/Skeletons";
import type { UserRole } from "@/types";

interface RoleGuardProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const user = session?.user as
    | { id: string; role?: UserRole; isActive?: boolean }
    | undefined;

  useEffect(() => {
    if (isPending) return;
    if (!user) {
      router.replace("/unauthorized");
      return;
    }
    const role = (user.role || "customer") as UserRole;
    if (!allowedRoles.includes(role)) {
      router.replace("/access-denied");
    }
  }, [isPending, user, allowedRoles, router]);

  if (isPending) {
    return <PageLoader label="Verifying your session..." />;
  }

  if (!user) {
    return <PageLoader label="Redirecting to login..." />;
  }

  const role = (user.role || "customer") as UserRole;
  if (!allowedRoles.includes(role)) {
    return <PageLoader label="Checking permissions..." />;
  }

  return <>{children}</>;
}
