import type { Metadata } from "next";
import { Suspense } from "react";
import {
  AudioLines,
  Headphones,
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

    if (!audio) return [];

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
    <main className="mx-auto max-w-5xl space-y-7 pb-10">

      {/* EN-TÊTE */}
      <header className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#064E3B] to-[#047857] px-6 py-8 text-white shadow-sm sm:px-9 sm:py-10">

        <div className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-24 -left-12 h-56 w-56 rounded-full border border-white/10" />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex items-center gap-4">

            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-amber-200">
              <AudioLines size={29} />
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-[3px] text-emerald-200">
                DETBN-UAM
              </p>

              <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">
                Espace Zikr
              </h1>

              <p className="mt-1 text-sm text-emerald-100/80">
                Écouter et partager.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white sm:self-center">
            <Headphones size={17} className="text-amber-200" />

            {error ? (
              "Indisponible"
            ) : (
              <>
                {publications.length} audio
                {publications.length > 1 ? "s" : ""}
              </>
            )}
          </div>
        </div>
      </header>

      {/* FORMULAIRE DE PUBLICATION */}
      {canPublish && (
        <section>
          <ZikrForm />
        </section>
      )}

      {/* BIBLIOTHÈQUE */}
      <section className="space-y-5">

        <div className="flex items-center justify-between gap-4">

          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-[#064E3B] sm:text-2xl">
              Bibliothèque audio
            </h2>

            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Les publications de la communauté
            </p>
          </div>

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <Headphones size={22} />
          </div>
        </div>

        {/* ERREUR */}
        {error && (
          <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            Impossible de charger les audios pour le moment.
          </div>
        )}

        {/* AUCUNE PUBLICATION */}
        {!error && publications.length === 0 && (
          <div className="rounded-[24px] border border-dashed border-emerald-200 bg-white px-5 py-14 text-center">

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <AudioLines size={30} />
            </div>

            <h3 className="mt-5 text-lg font-bold text-[#064E3B]">
              Aucun Zikr publié
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Les prochains audios apparaîtront ici.
            </p>
          </div>
        )}

        {/* PUBLICATIONS */}
        {!error && publications.length > 0 && (
          <div className="grid grid-cols-1 gap-4">

            {publications.map((item) => (
              <article
                key={item.id}
                className="group rounded-[22px] border border-slate-100 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.035)] transition duration-300 hover:border-emerald-100 hover:shadow-[0_8px_24px_rgba(15,23,42,0.06)] sm:p-5"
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
                  <div className="mt-4 flex justify-end border-t border-slate-100 pt-3">
                    <DeleteZikrButton zikrId={item.id} />
                  </div>
                )}

              </article>
            ))}

          </div>
        )}
      </section>

      {/* NOTE DISCRÈTE */}
      <div className="flex items-center justify-center gap-2 border-t border-slate-100 pt-5 text-center">
        <ShieldCheck size={15} className="shrink-0 text-emerald-600" />

        <p className="text-[11px] text-slate-400">
          Partage réservé aux membres autorisés.
        </p>
      </div>

    </main>
  );
}

function ZikrLoading() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse space-y-6">
      <div className="h-36 rounded-[28px] bg-emerald-100" />
      <div className="h-20 rounded-2xl bg-emerald-50" />
      <div className="h-28 rounded-2xl bg-emerald-50" />
      <div className="h-28 rounded-2xl bg-emerald-50" />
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