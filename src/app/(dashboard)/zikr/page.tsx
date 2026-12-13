import type { Metadata } from "next";
import { Suspense } from "react";
import {
  AudioLines,
  Headphones,
  Mic2,
  ShieldCheck,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { ZikrAudioList } from "@/components/zikr/zikr-audio-list";
import { ZikrForm } from "@/components/zikr/zikr-form";
import { DeleteZikrButton } from "@/components/zikr/delete-zikr-button";

export const metadata: Metadata = {
  title: "Zikr | DETBN-UAM",
  description:
    "Écoutez et partagez les audios de Zikr de la communauté DETBN-UAM.",
};

export const instant = false;

type ZikrMedia = {
  id: string;
  media_type: "audio" | "image";
  file_name: string;
  file_url: string;
  file_path: string;
  file_size: number;
};

type ZikrRecord = {
  id: string;
  name: string;
  author_id: string;
  created_at: string;
  zikr_media: ZikrMedia[] | null;
};

async function ZikrContent() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return (
      <main className="mx-auto max-w-4xl rounded-3xl border border-amber-200 bg-amber-50 p-8 text-center">
        <h2 className="text-lg font-bold text-amber-900">
          Connexion nécessaire
        </h2>

        <p className="mt-2 text-sm text-amber-800">
          Connectez-vous pour accéder aux audios Zikr.
        </p>
      </main>
    );
  }

  const [{ data: member }, { data: role }] = await Promise.all([
    supabase
      .from("member_directory")
      .select("membership_kind")
      .eq("id", user.id)
      .maybeSingle(),

    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle(),
  ]);

  const isAdmin = role?.role === "admin";

  const canPublish =
    member?.membership_kind === "membre" ||
    member?.membership_kind === "ancien" ||
    isAdmin;

  const { data, error } = await supabase
    .from("zikr")
    .select(`
      id,
      name,
      author_id,
      created_at,
      zikr_media (
        id,
        media_type,
        file_name,
        file_url,
        file_path,
        file_size
      )
    `)
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  const zikrList = (data ?? []) as unknown as ZikrRecord[];

  const publications = zikrList.flatMap((zikr) => {
    const media = zikr.zikr_media ?? [];

    const audio = media.find(
      (item) => item.media_type === "audio"
    );

    if (!audio) {
      return [];
    }

    const photo = media.find(
      (item) => item.media_type === "image"
    );

    return [
      {
        id: zikr.id,
        name: zikr.name,
        authorId: zikr.author_id,
        audioUrl: audio.file_url,
        photoUrl: photo?.file_url ?? null,
      },
    ];
  });

  return (
    <main className="mx-auto max-w-5xl space-y-8 pb-10">

      {/* EN-TÊTE */}
      <header className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#043D2E] via-[#065F46] to-[#059669] px-6 py-12 text-center text-white shadow-xl sm:px-10">

        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full border border-white/10" />

        <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-[1.7rem] border border-white/20 bg-white/10 shadow-lg backdrop-blur-sm">
          <AudioLines size={39} className="text-amber-200" />
        </div>

        <p className="relative mt-6 text-[11px] font-bold uppercase tracking-[4px] text-emerald-200">
          Ressources spirituelles
        </p>

        <h1 className="relative mt-3 text-4xl font-black tracking-tight sm:text-5xl">
          Espace Zikr
        </h1>

        <p className="relative mx-auto mt-4 max-w-xl text-sm leading-7 text-emerald-50/90 sm:text-base">
          Retrouvez et partagez les invocations et les séances
          de Zikr de la communauté DETBN-UAM.
        </p>

        <div className="relative mt-7 flex flex-wrap justify-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm">
            <Headphones size={15} />
            Écoute audio
          </span>

          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm">
            <Mic2 size={15} />
            Partage communautaire
          </span>
        </div>

        <div className="relative mx-auto mt-8 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-black/10 px-5 py-2.5 text-sm font-bold text-emerald-50">
          <span className="h-2 w-2 animate-pulse rounded-full bg-amber-300" />

          {error ? (
            "Audios indisponibles"
          ) : (
            <>
              {publications.length} audio
              {publications.length > 1 ? "s" : ""} publié
              {publications.length > 1 ? "s" : ""}
            </>
          )}
        </div>
      </header>

      {/* AJOUTER UN ZIKR */}
      {canPublish && <ZikrForm />}

      {/* BIBLIOTHÈQUE AUDIO */}
      <section className="space-y-6">

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[2.5px] text-emerald-700">
              Bibliothèque communautaire
            </p>

            <h2 className="mt-2 text-2xl font-black tracking-tight text-[#064E3B] sm:text-3xl">
              Audios Zikr
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Les partages audio de notre communauté.
            </p>
          </div>

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <Headphones size={24} />
          </div>
        </div>

        {/* ERREUR SUPABASE */}
        {error && (
          <div className="space-y-2 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
            <h3 className="font-bold">
              Impossible de charger les audios.
            </h3>

            <p>
              <strong>Message :</strong>{" "}
              {error.message || "Erreur inconnue"}
            </p>

            <p>
              <strong>Code :</strong>{" "}
              {error.code || "Non disponible"}
            </p>

            <p>
              <strong>Détails :</strong>{" "}
              {error.details || "Aucun détail"}
            </p>

            <p>
              <strong>Indice :</strong>{" "}
              {error.hint || "Aucun indice"}
            </p>
          </div>
        )}

        {/* AUCUNE PUBLICATION */}
        {!error && publications.length === 0 && (
          <div className="rounded-[2rem] border-2 border-dashed border-emerald-100 bg-white px-6 py-16 text-center">

            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-50 text-emerald-600">
              <AudioLines size={39} />
            </div>

            <h3 className="mt-6 text-xl font-extrabold text-[#064E3B]">
              Aucun audio pour le moment
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
              Les prochains audios de Zikr partagés par
              les membres apparaîtront ici.
            </p>
          </div>
        )}

        {/* LISTE DES PUBLICATIONS */}
        {!error &&
          publications.map((item) => (
            <article
              key={item.id}
              className="rounded-[1.7rem] border border-emerald-100 bg-white p-4 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-lg sm:p-5"
            >
              <ZikrAudioList
                items={[
                  {
                    id: item.id,
                    name: item.name,
                    audioUrl: item.audioUrl,
                    photoUrl: item.photoUrl,
                  },
                ]}
              />

              {(isAdmin || item.authorId === user.id) && (
                <div className="mt-3 flex justify-end border-t border-slate-100 pt-3">
                  <DeleteZikrButton zikrId={item.id} />
                </div>
              )}
            </article>
          ))}
      </section>

      {/* INFORMATIONS */}
      <div className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-5 text-xs leading-6 text-emerald-900">
        <ShieldCheck size={21} className="mt-0.5 shrink-0" />

        <p>
          Les membres et anciens membres autorisés peuvent publier
          leurs audios. Chaque publication peut être supprimée par
          son auteur ou par un administrateur.
        </p>
      </div>
    </main>
  );
}

function ZikrLoading() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse space-y-6">
      <div className="h-72 rounded-[2rem] bg-emerald-100" />
      <div className="h-28 rounded-3xl bg-emerald-100" />
      <div className="h-24 rounded-2xl bg-emerald-100" />
      <div className="h-24 rounded-2xl bg-emerald-100" />
    </div>
  );
}

export default function ZikrPage() {
  return (
    <Suspense fallback={<ZikrLoading />}>
      <ZikrContent />
    </Suspense>
  );
}