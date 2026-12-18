import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  FileText,
  Headphones,
  Image as ImageIcon,
  Music,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

type DarsMedia = {
  id: string;
  media_type: string;
  file_name: string;
  file_url: string;
  file_size: number | null;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: dars } = await supabase
    .from("dars")
    .select("title, description")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  return {
    title: dars?.title ?? "Dars",
    description:
      dars?.description ??
      "Consultez cet enseignement de la communauté DETBN-UAM.",
  };
}

async function ApprentissageContent({
  slug,
}: {
  slug: string;
}) {
  const supabase = await createClient();

  const { data: dars, error } = await supabase
    .from("dars")
    .select(`
            id,
            slug,
            title,
            description,
            created_at,
            published_at,
            dars_media (
                id,
                media_type,
                file_name,
                file_url,
                file_size
            )
        `)
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (error) {
    console.error("Erreur récupération du Dars :", error);

    return (
      <div className="mx-auto max-w-3xl rounded-3xl border border-red-200 bg-white p-8 text-center shadow-sm">
        <BookOpen
          size={42}
          className="mx-auto text-red-500"
        />

        <h1 className="mt-4 text-xl font-extrabold text-[#064E3B]">
          Impossible de charger cet enseignement
        </h1>

        <p className="mt-3 text-sm leading-7 text-[#64748B]">
          Une erreur est survenue lors de la récupération des
          informations du Dars. Veuillez réessayer plus tard.
        </p>

        <Link
          href="/apprentissage"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#064E3B] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#08634A]"
        >
          <ArrowLeft size={17} />
          Retour aux enseignements
        </Link>
      </div>
    );
  }

  if (!dars) {
    notFound();
  }

  const media = (dars.dars_media ?? []) as DarsMedia[];

  const images = media.filter(
    (file) => file.media_type === "image"
  );

  const audios = media.filter(
    (file) => file.media_type === "audio"
  );

  const documents = media.filter(
    (file) =>
      file.media_type === "pdf" ||
      file.media_type === "document"
  );

  const publicationDate = dars.published_at ?? dars.created_at;

  const formattedDate = publicationDate
    ? new Date(publicationDate).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })
    : null;

  return (
    <div className="mx-auto max-w-5xl space-y-7">

      {/* RETOUR */}
      <Link
        href="/apprentissage"
        className="inline-flex items-center gap-2 rounded-xl border border-[#E5EBE7] bg-white px-4 py-2.5 text-sm font-semibold text-[#064E3B] transition hover:bg-emerald-50"
      >
        <ArrowLeft size={17} />
        Retour aux enseignements
      </Link>

      {/* EN-TÊTE DU DARS */}
      <section className="overflow-hidden rounded-3xl border border-[#E5EBE7] bg-white shadow-sm">

        {images.length > 0 ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={images[0].file_url}
            alt={dars.title}
            className="h-64 w-full object-cover sm:h-80"
          />
        ) : (
          <div className="flex h-52 items-center justify-center bg-gradient-to-br from-[#064E3B] to-[#0D8060] text-white">
            <BookOpen size={64} />
          </div>
        )}

        <div className="p-6 sm:p-9">

          <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#166534]">
            Enseignement · Dars
          </span>

          <h1 className="mt-4 text-2xl font-extrabold leading-tight text-[#064E3B] sm:text-4xl">
            {dars.title}
          </h1>

          {dars.description && (
            <p className="mt-4 whitespace-pre-line text-sm leading-7 text-[#64748B] sm:text-base">
              {dars.description}
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-4 border-t border-[#EEF3F0] pt-5 text-sm text-[#64748B]">

            {formattedDate && (
              <span className="flex items-center gap-2">
                <CalendarDays size={17} />
                {formattedDate}
              </span>
            )}

            <span className="flex items-center gap-2">
              <ImageIcon size={17} />
              {images.length} photo(s)
            </span>

            <span className="flex items-center gap-2">
              <Music size={17} />
              {audios.length} audio(s)
            </span>

            <span className="flex items-center gap-2">
              <FileText size={17} />
              {documents.length} document(s)
            </span>

          </div>
        </div>
      </section>

      {/* GALERIE PHOTOS */}
      {images.length > 0 && (
        <section className="rounded-3xl border border-[#E5EBE7] bg-white p-6 shadow-sm sm:p-8">

          <h2 className="mb-6 flex items-center gap-3 text-xl font-extrabold text-[#064E3B]">
            <ImageIcon size={23} />
            Galerie photos
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

            {images.map((image) => (
              <a
                key={image.id}
                href={image.file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="group overflow-hidden rounded-2xl bg-[#F5F7F5]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.file_url}
                  alt={image.file_name}
                  className="h-56 w-full object-cover transition duration-300 group-hover:scale-105"
                />

                <p className="truncate p-3 text-sm font-medium text-[#52625C]">
                  {image.file_name}
                </p>
              </a>
            ))}

          </div>
        </section>
      )}

      {/* AUDIOS */}
      {audios.length > 0 && (
        <section className="rounded-3xl border border-[#E5EBE7] bg-white p-6 shadow-sm sm:p-8">

          <h2 className="mb-6 flex items-center gap-3 text-xl font-extrabold text-[#064E3B]">
            <Headphones size={23} />
            Écouter les audios
          </h2>

          <div className="space-y-4">

            {audios.map((audio) => (
              <div
                key={audio.id}
                className="rounded-2xl border border-[#E5EBE7] bg-[#F9FBFA] p-4"
              >
                <p className="mb-3 flex items-center gap-2 text-sm font-bold text-[#064E3B]">
                  <Music size={17} />

                  <span className="truncate">
                    {audio.file_name}
                  </span>
                </p>

                <audio
                  controls
                  preload="none"
                  className="h-11 w-full"
                >
                  <source src={audio.file_url} />
                  Votre navigateur ne prend pas en charge la lecture audio.
                </audio>
              </div>
            ))}

          </div>
        </section>
      )}

      {/* DOCUMENTS ET PDF */}
      {documents.length > 0 && (
        <section className="rounded-3xl border border-[#E5EBE7] bg-white p-6 shadow-sm sm:p-8">

          <h2 className="mb-6 flex items-center gap-3 text-xl font-extrabold text-[#064E3B]">
            <FileText size={23} />
            Documents et PDF
          </h2>

          <div className="space-y-3">

            {documents.map((document) => (
              <a
                key={document.id}
                href={document.file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-2xl border border-[#E5EBE7] bg-[#F9FBFA] p-4 transition hover:border-[#059669] hover:bg-emerald-50"
              >

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-[#064E3B]">
                  <FileText size={22} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#064E3B]">
                    {document.file_name}
                  </p>

                  <p className="text-xs text-[#64748B]">
                    Document à consulter
                  </p>
                </div>

                <span className="text-sm font-bold text-[#059669]">
                  Ouvrir
                </span>

              </a>
            ))}

          </div>
        </section>
      )}

      {/* AUCUN SUPPORT */}
      {media.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[#DCE7E1] bg-white p-8 text-center">

          <BookOpen
            size={32}
            className="mx-auto text-[#059669]"
          />

          <p className="mt-3 font-semibold text-[#52625C]">
            Aucun support supplémentaire pour ce Dars.
          </p>

        </div>
      )}

      {/* RETOUR EN BAS */}
      <div className="flex justify-center pb-6">

        <Link
          href="/apprentissage"
          className="inline-flex items-center gap-2 rounded-xl bg-[#064E3B] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#08634A]"
        >
          <ArrowLeft size={17} />
          Retour aux Dars
        </Link>

      </div>

    </div>
  );
}

async function DarsDetailContent({
  params,
}: PageProps) {
  const { slug } = await params;

  return <ApprentissageContent slug={slug} />;
}

export default function DarsDetailPage({
  params,
}: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl animate-pulse space-y-5">

          <div className="h-10 w-48 rounded-xl bg-gray-200" />

          <div className="h-72 rounded-3xl bg-gray-200" />

          <div className="h-40 rounded-3xl bg-gray-100" />

        </div>
      }
    >
      <DarsDetailContent params={params} />
    </Suspense>
  );
}