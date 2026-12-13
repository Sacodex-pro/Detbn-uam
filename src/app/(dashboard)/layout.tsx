import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export const metadata: Metadata = {
  title: {
    default: "Espace membre",
    template: "%s | DETBN-UAM",
  },
};

function DashboardLoading() {
  return (
    <div className="min-h-screen bg-[#F5F7F5]">
      <div className="fixed inset-y-0 left-0 hidden w-[280px] bg-[#063C2F] lg:block" />
      <div className="lg:pl-[280px]">
        <div className="h-[76px] border-b border-[#E5EBE7] bg-white" />
        <div className="p-6 lg:p-8">
          <div className="mx-auto max-w-7xl space-y-4">
            <div className="h-10 w-64 animate-pulse rounded-xl bg-[#E8EEEA]" />
            <div className="h-40 animate-pulse rounded-2xl bg-[#E8EEEA]" />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <div className="h-36 animate-pulse rounded-2xl bg-[#E8EEEA]" />
              <div className="h-36 animate-pulse rounded-2xl bg-[#E8EEEA]" />
              <div className="h-36 animate-pulse rounded-2xl bg-[#E8EEEA]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

async function DashboardLayoutInner({ children }: { children: React.ReactNode }) {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/connexion");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name,last_name,avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  const displayName =
    [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") ||
    (user.user_metadata?.first_name
      ? `${user.user_metadata.first_name} ${user.user_metadata.last_name ?? ""}`.trim()
      : null) ||
    user.email ||
    "Membre";

  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  return (
    <DashboardShell
      user={{
        name: displayName,
        email: user.email ?? "",
        initials: initials || "M",
        avatarUrl: profile?.avatar_url ?? null,
      }}
    >
      {children}
    </DashboardShell>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardLayoutInner>{children}</DashboardLayoutInner>
    </Suspense>
  );
}
