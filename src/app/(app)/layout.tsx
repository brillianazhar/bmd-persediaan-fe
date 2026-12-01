// src/app/(app)/layout.tsx
import { Suspense } from "react";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import AppShell from "./app-shell";
import { cookies } from "next/headers";

async function Guard({ children }: { children: React.ReactNode }) {
  const s = await getServerSession(authOptions);
  if (!s?.user?.username) redirect("/login");
  const jar = await cookies();
  return (
    <AppShell sidebarMin={jar.get("sidebar")?.value === "min"}>
      {children}
    </AppShell>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Guard>{children}</Guard>
    </Suspense>
  );
}
