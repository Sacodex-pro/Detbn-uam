
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ProfileForm } from "@/components/profile/profile-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Mon profil",
};

export default async function ProfilePage() {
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
    .select("first_name,last_name,phone,avatar_url,membership_kind")
    .eq("id", user.id)
    .maybeSingle();

  const firstName =
    profile?.first_name ||
    (typeof user.user_metadata?.first_name === "string"
      ? user.user_metadata.first_name
      : "");

  const lastName =
    profile?.last_name ||
    (typeof user.user_metadata?.last_name === "string"
      ? user.user_metadata.last_name
      : "");

  const phone =
    profile?.phone ||
    (typeof user.user_metadata?.phone === "string"
      ? user.user_metadata.phone
      : "");

  const avatarUrl = profile?.avatar_url ?? "";

  const membershipKind =
    profile?.membership_kind ?? "nouveau_bachelier";

  const displayName =
    [firstName, lastName].filter(Boolean).join(" ") ||
    "Membre DETBN-UAM";

  const initials =
    [firstName, lastName]
      .filter(Boolean)
      .map((part) => part[0]?.toUpperCase())
      .join("")
      .slice(0, 2) || "M";

  const membershipLabel =
    membershipKind === "membre"
      ? "Membre du DETBN"
      : membershipKind === "ancien"
        ? "Ancien du DETBN"
        : "Nouveau bachelier";

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6">

      {/* EN-TÊTE */}
      <div className="animate-[fadeIn_.6s_ease-out_both]">
        <p className="text-xs font-bold uppercase tracking-[2px] text-[#059669]">
          Espace personnel
        </p>

        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#064E3B] sm:text-3xl">
          Mon profil
        </h1>
      </div>

      {/* CARTE PRINCIPALE */}
      <section className="relative overflow-hidden rounded-[28px] bg-[#064E3B] p-6 text-white shadow-[0_15px_45px_rgba(6,78,59,0.15)] animate-[fadeIn_.7s_ease-out_both] sm:p-8">

        <div
          className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border border-white/10"
          aria-hidden="true"
        />

        <div
          className="pointer-events-none absolute -bottom-28 -left-12 h-64 w-64 rounded-full border border-[#E7C77E]/20"
          aria-hidden="true"
        />

        <div className="relative flex flex-col items-center gap-5 sm:flex-row">

          {/* PHOTO */}
          <div className="relative">

            <div
              className="absolute -inset-2 animate-pulse rounded-full border border-[#E7C77E]/50"
              aria-hidden="true"
            />

            <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white/20 bg-white/10 text-2xl font-extrabold text-white shadow-xl sm:h-28 sm:w-28">

              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt={`Photo de ${displayName}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}

            </div>
          </div>

          {/* IDENTITÉ */}
          <div className="min-w-0 text-center sm:text-left">

            <p className="text-xs font-semibold uppercase tracking-[2px] text-emerald-100/70">
              Bienvenue
            </p>

            <h2 className="mt-2 break-words text-2xl font-extrabold sm:text-3xl">
              {displayName}
            </h2>

            <span className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#E7C77E]">

              <span className="h-2 w-2 rounded-full bg-[#E7C77E]" />

              {membershipLabel}

            </span>

          </div>
        </div>
      </section>

      {/* FORMULAIRE */}
      <section className="animate-[fadeIn_.8s_ease-out_both] rounded-[24px] border border-[#E5EBE7] bg-white p-5 shadow-sm sm:p-8">

        <ProfileForm
          email={user.email ?? ""}
          initialValues={{
            firstName,
            lastName,
            phone,
            avatarUrl,
            membershipKind,
          }}
        />

      </section>

      {/* ANIMATION CSS GLOBALE */}
      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(16px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>

    </main>
  );
}
