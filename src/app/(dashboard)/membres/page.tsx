import type { Metadata } from "next";
import {
  Users,
  MapPin,
  GraduationCap,
  ShieldCheck,
  Search,
  UserRound,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import MemberAvatar from "@/components/membres/member-avatar";

export const instant = false;

export const metadata: Metadata = {
  title: "Membres",
  description: "Annuaire des membres de la communauté DETBN-UAM.",
};

type Member = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  membership_kind: string | null;
  created_at: string | null;
  is_bureau_member: boolean | null;
  institution: string | null;
  origin_city: string | null;
};

function getMembershipLabel(kind: string | null) {
  switch (kind) {
    case "ancien":
      return "Ancien";
    case "nouveau_bachelier":
      return "Nouveau bachelier";
    default:
      return "Membre";
  }
}

function getInstitutionLabel(institution: string | null) {
  switch (institution) {
    case "ufr":
      return "UFR";
    case "polytech":
      return "Polytech Diamniadio";
    case "autre":
      return "Autre établissement";
    case "non_affecte":
      return "Pas encore affecté";
    default:
      return "Non renseigné";
  }
}

function getInitials(
  firstName: string | null,
  lastName: string | null
) {
  return (
    `${firstName?.charAt(0) ?? ""}${lastName?.charAt(0) ?? ""}`
      .toUpperCase() || "M"
  );
}

export default async function MembresPage() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("member_directory")
    .select(
      "id,first_name,last_name,avatar_url,membership_kind,created_at,is_bureau_member,institution,origin_city"
    )
    .order("first_name", { ascending: true });

  const members = (data ?? []) as Member[];

  return (
    <main className="min-w-0 space-y-7 pb-8">
      <style>{`
        @keyframes membersFadeUp {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes membersFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes membersFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }

        .members-animate {
          animation: membersFadeUp 0.55s ease-out both;
        }

        .members-fade {
          animation: membersFadeIn 0.7s ease-out both;
        }

        .members-card {
          animation: membersFadeUp 0.55s ease-out both;
          transition:
            transform 0.25s ease,
            box-shadow 0.25s ease,
            border-color 0.25s ease;
        }

        .members-card:hover {
          transform: translateY(-5px);
          border-color: #A7DCC0;
          box-shadow: 0 16px 35px rgba(6, 78, 59, 0.10);
        }

        .members-icon-float {
          animation: membersFloat 3s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .members-animate,
          .members-fade,
          .members-card,
          .members-icon-float {
            animation: none !important;
            transition: none !important;
          }

          .members-card:hover {
            transform: none;
          }
        }
      `}</style>

      {/* En-tête */}
      <section className="members-animate relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#064E3B] via-[#047857] to-[#059669] p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full border-[25px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-20 right-24 h-48 w-48 rounded-full bg-white/5 blur-2xl" />

        <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-50 backdrop-blur">
              <Sparkles size={14} />
              Communauté DETBN-UAM
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
              Notre communauté
            </h1>

            <p className="mt-3 max-w-lg text-sm leading-6 text-emerald-50/90 sm:text-base">
              Découvrez les membres de la communauté DETBN-UAM et leurs
              parcours.
            </p>
          </div>

          <div className="flex w-full items-center gap-4 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md sm:w-auto sm:min-w-[190px] sm:p-5">
            <div className="members-icon-float flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
              <Users size={25} />
            </div>

            <div>
              <p className="text-3xl font-extrabold leading-none">
                {error ? "—" : members.length}
              </p>
              <p className="mt-2 text-xs font-medium text-emerald-50/90">
                {members.length > 1 ? "Membres inscrits" : "Membre inscrit"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Erreur */}
      {error && (
        <section className="members-fade rounded-2xl border border-red-200 bg-red-50 p-5">
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 shrink-0 text-red-600"
              size={21}
            />
            <div>
              <h2 className="font-bold text-red-800">
                Impossible de charger les membres
              </h2>
              <p className="mt-1 text-sm leading-6 text-red-700">
                Une erreur est survenue lors de la récupération de
                l'annuaire. Vérifie la vue member_directory et ses
                autorisations Supabase.
              </p>
              {process.env.NODE_ENV === "development" && (
                <p className="mt-2 break-all text-xs text-red-600">
                  {error.message}
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Liste des membres */}
      {!error && members.length > 0 && (
        <section className="space-y-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-[#064E3B] sm:text-xl">
                Les membres
              </h2>
              <p className="mt-1 text-sm text-[#64748B]">
                Les visages qui font vivre notre communauté.
              </p>
            </div>

            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#DCEFE5] bg-white px-3 py-2 text-xs font-semibold text-[#047857]">
              <Search size={14} />
              {members.length} profil{members.length > 1 ? "s" : ""}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {members.map((member, index) => {
              const fullName =
                [
                  member.first_name,
                  member.last_name,
                ]
                  .filter(Boolean)
                  .join(" ") || "Membre";

              return (
                <article
                  key={member.id}
                  style={{
                    animationDelay: `${Math.min(index * 65, 500)}ms`,
                  }}
                  className="members-card group relative overflow-hidden rounded-2xl border border-[#E5EBE7] bg-white shadow-[0_4px_18px_rgba(23,33,29,0.04)]"
                >
                  <div className="h-1.5 bg-gradient-to-r from-[#064E3B] via-[#059669] to-[#6EE7B7]" />

                  <div className="p-5">
                    {/* Identité */}
                    <div className="flex items-center gap-3.5">
                      <div className="relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-2xl border-2 border-[#DCEFE5] bg-[#E8F7EF] shadow-sm">
                        {member.avatar_url ? (
                          <MemberAvatar
                            src={member.avatar_url}
                            alt={`Photo de ${fullName}`}
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xl font-extrabold text-[#047857]">
                            {getInitials(
                              member.first_name,
                              member.last_name
                            )}
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="break-words text-base font-extrabold leading-snug text-[#17211D]">
                          {fullName}
                        </h3>

                        <span className="mt-2 inline-flex max-w-full rounded-full bg-[#E8F7EF] px-2.5 py-1 text-[10px] font-bold text-[#047857]">
                          {getMembershipLabel(member.membership_kind)}
                        </span>
                      </div>
                    </div>

                    {/* Informations */}
                    <div className="mt-5 space-y-3 border-t border-[#EEF2EF] pt-4">
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E8F7EF] text-[#059669]">
                          <GraduationCap size={17} />
                        </div>

                        <div className="min-w-0 pt-0.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                            Établissement
                          </p>
                          <p className="mt-1 break-words text-sm font-semibold text-[#475569]">
                            {getInstitutionLabel(member.institution)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E8F7EF] text-[#059669]">
                          <MapPin size={16} />
                        </div>

                        <div className="min-w-0 pt-0.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                            Ville d'origine
                          </p>
                          <p className="mt-1 break-words text-sm font-semibold text-[#475569]">
                            {member.origin_city || "Non renseignée"}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Badge bureau */}
                    {member.is_bureau_member && (
                      <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#DCEFE5] bg-[#F0FDF4] px-3 py-2.5">
                        <ShieldCheck
                          size={17}
                          className="shrink-0 text-[#059669]"
                        />
                        <span className="text-xs font-bold text-[#047857]">
                          Membre du bureau
                        </span>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Aucun membre */}
      {!error && members.length === 0 && (
        <section className="members-fade rounded-3xl border border-dashed border-[#C9DED2] bg-white px-6 py-16 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E8F7EF] text-[#059669]">
            <UserRound size={30} />
          </div>

          <h2 className="mt-5 text-lg font-extrabold text-[#064E3B]">
            Aucun membre pour le moment
          </h2>

          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#64748B]">
            Les profils des membres apparaîtront ici dès leur inscription.
          </p>
        </section>
      )}
    </main>
  );
}