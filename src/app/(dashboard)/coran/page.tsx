import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import CoranPanel from "@/components/coran/coran-panel";
export const instant = false;
export const metadata: Metadata = {
  title: "Coran",
};

export default async function CoranPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: roleData } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  const isAdmin = roleData?.role === "admin";

  const now = new Date();
  const monthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
  ).toISOString();

  const [
    activeResult,
    totalResult,
    monthlyResult,
    historyResult,
  ] = await Promise.all([
    supabase
      .from("quran_kamils")
      .select("id, kamil_number, status, started_at")
      .eq("status", "active")
      .maybeSingle(),

    supabase
      .from("quran_kamils")
      .select("id", { count: "exact", head: true })
      .eq("status", "completed"),

    supabase
      .from("quran_kamils")
      .select("id", { count: "exact", head: true })
      .eq("status", "completed")
      .gte("completed_at", monthStart),

    supabase
      .from("quran_kamils")
      .select("id, kamil_number, started_at, completed_at")
      .eq("status", "completed")
      .order("completed_at", { ascending: false })
      .limit(10),
  ]);

  const activeKamil = activeResult.data;

  let assignments: {
    id: string;
    kamil_id: string;
    juz_number: number;
    user_id: string;
    reserved_at: string;
    completed_at: string | null;
    member: {
      first_name: string;
      last_name: string;
      avatar_url: string | null;
    } | null;
  }[] = [];

  if (activeKamil) {
    const { data: assignmentData, error: assignmentError } =
      await supabase
        .from("quran_juz_assignments")
        .select(
          "id, kamil_id, juz_number, user_id, reserved_at, completed_at"
        )
        .eq("kamil_id", activeKamil.id)
        .order("juz_number", { ascending: true });

    if (assignmentError) {
      console.error("Erreur chargement réservations :", assignmentError);
    }

    const rows = assignmentData ?? [];
    const userIds = [...new Set(rows.map((item) => item.user_id))];

    let members: {
      id: string;
      first_name: string;
      last_name: string;
      avatar_url: string | null;
    }[] = [];

    if (userIds.length > 0) {
      const { data: memberRows, error: memberError } = await supabase
        .from("member_directory")
        .select("id, first_name, last_name, avatar_url")
        .in("id", userIds);

      if (memberError) {
        console.error("Erreur chargement participants :", memberError);
      }

      members = memberRows ?? [];
    }

    assignments = rows.map((assignment) => {
      const member = members.find(
        (item) => item.id === assignment.user_id
      );

      return {
        ...assignment,
        member: member
          ? {
            first_name: member.first_name,
            last_name: member.last_name,
            avatar_url: member.avatar_url,
          }
          : null,
      };
    });
  }

  return (
    <CoranPanel
      userId={user.id}
      isAdmin={isAdmin}
      activeKamil={activeKamil}
      assignments={assignments}
      totalKamils={totalResult.count ?? 0}
      monthlyKamils={monthlyResult.count ?? 0}
      history={historyResult.data ?? []}
    />
  );
}