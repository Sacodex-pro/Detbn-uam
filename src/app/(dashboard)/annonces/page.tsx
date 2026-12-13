import type { Metadata } from "next";
import { Fragment, Suspense } from "react";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  LockKeyhole,
  Megaphone,
  ShieldCheck,
  Send,
  X,
  Trash2,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { sendAnnouncementPush } from "@/lib/push/send-announcement-push";
import ImagePreview from "./ImagePreview";

export const metadata: Metadata = {
  title: "Annonces | DETBN-UAM",
  description: "Les annonces importantes de la communauté DETBN-UAM.",
};

type Announcement = {
  id: string;
  author_id: string;
  title: string;
  description: string;
  image_path: string | null;
  goudi_al_jumaa: boolean;
  created_at: string;
};

type SearchParams = Promise<{ publie?: string; erreur?: string }>;

const BUCKET_NAME = "annonces";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const ERREURS: Record<string, string> = {
  titre: "Veuillez saisir un titre entre 3 et 150 caractères.",
  description: "Votre description doit contenir entre 5 et 10 000 caractères.",
  image: "Image invalide. Formats JPG, PNG et WEBP acceptés, 5 Mo maximum.",
  publication:
    "La publication a échoué. Vérifiez les autorisations Supabase et le stockage des images.",
  permission: "Votre compte ne dispose pas des autorisations nécessaires.",
  suppression: "La suppression de cette annonce a échoué.",
};

const champ =
  "w-full rounded-xl border border-[#DCE8E1] bg-white px-4 py-3.5 text-sm text-[#183B2D] outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100";

const etiquette = "mb-3 block text-lg font-extrabold text-[#064E3B]";

const bouton =
  "inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#047857] px-6 py-3 text-sm font-bold text-white hover:bg-[#064E3B]";

const retour = "cursor-pointer py-3 text-sm font-bold text-[#064E3B]";

const STYLES = `
  @keyframes monte { from { opacity: 0; transform: translateY(28px); } }
  @keyframes glisse { from { opacity: 0; transform: translateX(40px); } }
  @keyframes halo { from { box-shadow: 0 0 0 0 rgba(245,158,11,.7); } to { box-shadow: 0 0 0 18px rgba(245,158,11,0); } }
  @keyframes clignote { 50% { opacity: .4; } }

  .monte { animation: monte .7s ease-out both; }
  .halo { animation: halo 1.8s ease-out infinite; }
  .ampoule { animation: clignote 1.6s ease-in-out infinite; filter: drop-shadow(0 0 4px currentColor); }

  #fenetre:popover-open { animation: monte .35s ease-out; }

  .etape, .manque { display: none; }

  form:has(#e1:checked) .e1,
  form:has(#e2:checked) .e2,
  form:has(#e3:checked) .e3 {
    display: block;
    animation: glisse .4s ease-out;
  }

  form:has(#e2:checked) #e1,
  form:has(#e3:checked) #e1,
  form:has(#e3:checked) #e2 {
    background: #F59E0B;
  }

  form:has([name=title]:invalid) .apres-titre,
  form:has([name=description]:invalid) .apres-description,
  form:has([name=title]:invalid, [name=description]:invalid) .publier {
    opacity: .4;
    pointer-events: none;
  }

  form:has([name=title]:invalid, [name=description]:invalid) .manque {
    display: block;
  }

  @media (prefers-reduced-motion: reduce) {
    .monte, .halo, .ampoule, .etape, #fenetre {
      animation: none !important;
    }
  }
`;

async function getSession() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/connexion");

  const { data: profile, error } = await supabase
    .from("member_directory")
    .select("id,first_name,last_name,membership_kind")
    .eq("id", user.id)
    .maybeSingle();

  if (error) console.error("Erreur profil annonces :", error);

  const eligible =
    profile?.membership_kind === "membre" ||
    profile?.membership_kind === "ancien" ||
    profile?.membership_kind === "nouveau_bachelier";

  return { supabase, user, profile, eligible };
}

/* PUBLICATION AVEC NOTIFICATIONS AUTOMATIQUES */

async function publierAnnonce(formData: FormData) {
  "use server";

  const { supabase, user, profile, eligible } = await getSession();

  if (!eligible) redirect("/annonces?erreur=permission");

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const image = formData.get("image");

  if (title.length < 3 || title.length > 150) {
    redirect("/annonces?erreur=titre");
  }

  if (description.length < 5 || description.length > 10000) {
    redirect("/annonces?erreur=description");
  }

  let imagePath: string | null = null;

  if (image instanceof File && image.size > 0) {
    const extension = EXTENSIONS[image.type];

    if (!extension || image.size > MAX_IMAGE_SIZE) {
      redirect("/annonces?erreur=image");
    }

    imagePath = `${user.id}/${crypto.randomUUID()}.${extension}`;

    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(imagePath, image, {
        contentType: image.type,
        upsert: false,
      });

    if (error) {
      console.error("Erreur upload annonce :", error);
      redirect("/annonces?erreur=publication");
    }
  }

  const { error: insertError } = await supabase
    .from("announcements")
    .insert({
      author_id: user.id,
      title,
      description,
      image_path: imagePath,
      goudi_al_jumaa: formData.get("goudi_al_jumaa") === "on",
    });

  if (insertError) {
    console.error("Erreur insertion annonce :", insertError);

    if (imagePath) {
      const { error } = await supabase.storage
        .from(BUCKET_NAME)
        .remove([imagePath]);

      if (error) console.error("Erreur suppression photo :", error);
    }

    redirect("/annonces?erreur=publication");
  }

  // L'annonce est déjà publiée.
  // Une erreur de notification ne doit jamais annuler sa publication.

  const authorName =
    [profile?.first_name, profile?.last_name]
      .filter(Boolean)
      .join(" ") || "Un membre de Daïra";

  try {
    await sendAnnouncementPush({
      authorId: user.id,
      authorName,
      title,
      description,
    });
  } catch (error) {
    console.error(
      "Erreur lors de l'envoi des notifications Push :",
      error
    );
  }

  revalidatePath("/annonces");

  redirect("/annonces?publie=1");
}

/* SUPPRESSION SÉCURISÉE D'UNE ANNONCE */

async function supprimerAnnonce(formData: FormData) {
  "use server";

  const { supabase, user, eligible } = await getSession();

  if (!eligible) redirect("/annonces?erreur=permission");

  const announcementId = String(formData.get("announcement_id") ?? "");

  if (!announcementId) {
    redirect("/annonces?erreur=suppression");
  }

  const { data: annonce, error: fetchError } = await supabase
    .from("announcements")
    .select("id,author_id,image_path")
    .eq("id", announcementId)
    .eq("author_id", user.id)
    .maybeSingle();

  if (fetchError || !annonce) {
    console.error(
      "Annonce introuvable ou suppression non autorisée :",
      fetchError
    );

    redirect("/annonces?erreur=suppression");
  }

  const { error: deleteError } = await supabase
    .from("announcements")
    .delete()
    .eq("id", announcementId)
    .eq("author_id", user.id);

  if (deleteError) {
    console.error("Erreur suppression annonce :", deleteError);
    redirect("/annonces?erreur=suppression");
  }

  if (annonce.image_path) {
    const { error: imageError } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([annonce.image_path]);

    if (imageError) {
      console.error("Erreur suppression photo annonce :", imageError);
    }
  }

  revalidatePath("/annonces");
  redirect("/annonces");
}

function Guirlande() {
  const couleurs = ["#F59E0B", "#E11D48", "#059669", "#0284C7"];

  return (
    <svg viewBox="0 0 600 60" className="w-full" aria-hidden="true">
      <path
        d="M0 10q100 40 200 0q100 40 200 0q100 40 200 0"
        fill="none"
        stroke="#065F46"
        strokeWidth="2"
      />

      {Array.from({ length: 12 }, (_, i) => {
        const t = [0.18, 0.39, 0.61, 0.82][i % 4];
        const x = Math.floor(i / 4) * 200 + 200 * t;
        const y = 10 + 80 * t * (1 - t);
        const couleur = couleurs[i % 4];

        return (
          <g
            key={i}
            className="ampoule"
            fill={couleur}
            style={{
              color: couleur,
              animationDelay: `${(i % 4) * 0.4}s`,
            }}
          >
            <rect
              x={x - 3}
              y={y - 1}
              width="6"
              height="6"
              fill="#065F46"
            />
            <ellipse cx={x} cy={y + 13} rx="6" ry="9" />
          </g>
        );
      })}

      {[200, 400].map((x) => (
        <g key={x}>
          {[0, 60, 120].map((r) => (
            <ellipse
              key={r}
              cx={x}
              cy="10"
              rx="10"
              ry="4"
              fill="#F472B6"
              transform={`rotate(${r} ${x} 10)`}
            />
          ))}
          <circle cx={x} cy="10" r="3.5" fill="#FDE68A" />
        </g>
      ))}
    </svg>
  );
}

async function AnnoncesContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();

  const params = await searchParams;

  const { supabase, user, profile, eligible } = await getSession();

  if (!profile) {
    return (
      <p className="rounded-2xl bg-red-50 p-6 text-red-800">
        Profil introuvable. Veuillez contacter un administrateur.
      </p>
    );
  }

  if (!eligible) {
    return (
      <div className="rounded-3xl border border-amber-200 bg-white p-8">
        <LockKeyhole size={30} className="text-amber-700" />

        <h2 className="mt-4 text-2xl font-extrabold text-[#064E3B]">
          Accès réservé aux membres
        </h2>

        <p className="mt-3 text-sm leading-7 text-[#64748B]">
          La section Annonces est réservée aux membres et anciens membres de
          la communauté DETBN-UAM.
        </p>
      </div>
    );
  }

  const { data, error } = await supabase
    .from("announcements")
    .select(
      "id,author_id,title,description,image_path,goudi_al_jumaa,created_at"
    )
    .order("created_at", { ascending: false });

  if (error) console.error("Erreur chargement annonces :", error);

  const annonces = await Promise.all(
    ((data ?? []) as Announcement[]).map(async (a) => {
      if (!a.image_path) {
        return { ...a, imageUrl: null };
      }

      try {
        const { data: signed, error: urlError } = await supabase.storage
          .from(BUCKET_NAME)
          .createSignedUrl(a.image_path, 3600);

        if (urlError || !signed?.signedUrl) {
          console.warn(
            `Photo indisponible pour l'annonce ${a.id} :`,
            urlError?.message ?? "URL introuvable"
          );

          return { ...a, imageUrl: null };
        }

        return {
          ...a,
          imageUrl: signed.signedUrl,
        };
      } catch (error) {
        console.warn(
          `Impossible de récupérer la photo de l'annonce ${a.id} :`,
          error
        );

        return { ...a, imageUrl: null };
      }
    })
  );

  const erreur = params.erreur ? ERREURS[params.erreur] : null;

  return (
    <div className="mx-auto max-w-5xl space-y-9">
      <style>{STYLES}</style>

      {params.publie === "1" && (
        <div
          role="status"
          className="monte flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 font-bold text-emerald-900"
        >
          <CheckCircle2 className="text-emerald-600" />
          Nouvelle annonce publiée !
        </div>
      )}

      {erreur && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
        >
          <AlertCircle className="shrink-0" />
          {erreur}
        </div>
      )}

      <header className="monte rounded-3xl bg-gradient-to-br from-[#064E3B] to-[#059669] px-6 py-10 text-center text-white shadow-lg">
        <h1 className="text-3xl font-black sm:text-4xl">
          Le tableau des annonces
        </h1>

        <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-emerald-50">
          Les informations importantes de la communauté DETBN-UAM.
        </p>

        <p className="mt-4 text-sm font-bold">
          {annonces.length} annonce{annonces.length > 1 ? "s" : ""}
        </p>
      </header>

      <div key={annonces[0]?.id ?? "vide"} className="text-center">
        <button
          type="button"
          popoverTarget="fenetre"
          className={`halo ${bouton} !rounded-full !px-8 !py-4 !text-base`}
        >
          <Megaphone size={20} />
          Mettre une annonce
        </button>

        <div
          id="fenetre"
          popover="auto"
          className="m-auto max-h-[90dvh] w-[min(92vw,34rem)] overflow-y-auto overflow-x-hidden rounded-3xl border-0 bg-white p-6 text-left text-[#183B2D] shadow-2xl backdrop:bg-emerald-950/60 sm:p-8"
        >
          <button
            type="button"
            popoverTarget="fenetre"
            popoverTargetAction="hide"
            aria-label="Fermer"
            className="mb-4 ml-auto block"
          >
            <X size={22} />
          </button>

          {erreur && (
            <p role="alert" className="mb-4 text-sm text-red-700">
              {erreur}
            </p>
          )}

          <form action={publierAnnonce}>
            <button type="submit" disabled hidden />

            <div className="flex gap-3">
              {[1, 2, 3].map((n) => (
                <input
                  key={n}
                  id={`e${n}`}
                  type="radio"
                  name="etape"
                  defaultChecked={n === 1}
                  aria-label={`Étape ${n} sur 3`}
                  className="h-2 flex-1 cursor-pointer appearance-none rounded-full bg-emerald-100 checked:bg-amber-500"
                />
              ))}
            </div>

            <div className="etape e1 mt-6">
              <label htmlFor="title" className={etiquette}>
                Quel est le nom de votre affiche ?
              </label>

              <input
                id="title"
                name="title"
                required
                minLength={3}
                maxLength={150}
                placeholder="Nom de l’annonce"
                className={champ}
              />

              <div className="mt-5 text-right">
                <label htmlFor="e2" className={`apres-titre ${bouton}`}>
                  Suivant
                </label>
              </div>
            </div>

            <div className="etape e2 mt-6">
              <label htmlFor="description" className={etiquette}>
                Décrivez votre annonce
              </label>

              <textarea
                id="description"
                name="description"
                required
                minLength={5}
                maxLength={10000}
                rows={6}
                placeholder="Date, lieu, informations utiles…"
                className={champ}
              />

              <label className="mt-3 flex items-center gap-3 rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-950">
                <input
                  type="checkbox"
                  name="goudi_al_jumaa"
                  className="h-5 w-5 accent-amber-600"
                />
                Un Goudi al Jumaa est prévu
              </label>

              <div className="mt-5 flex justify-between">
                <label htmlFor="e1" className={retour}>
                  Retour
                </label>

                <label
                  htmlFor="e3"
                  className={`apres-description ${bouton}`}
                >
                  Suivant
                </label>
              </div>
            </div>

            <div className="etape e3 mt-6">
              <p className={etiquette}>
                Ajoutez une photo (facultatif)
              </p>

              <ImagePreview />

              <p className="manque mt-3 text-sm text-red-700">
                Remplissez d’abord le nom et la description.
              </p>

              <div className="mt-5 flex justify-between">
                <label htmlFor="e2" className={retour}>
                  Retour
                </label>

                <button type="submit" className={`publier ${bouton}`}>
                  <Send size={16} />
                  Publier l’annonce
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <section className="mx-auto max-w-2xl space-y-6">
        {error && (
          <p
            role="alert"
            className="rounded-2xl bg-red-50 p-5 text-red-800"
          >
            Impossible de charger les annonces.
          </p>
        )}

        {!error && annonces.length === 0 && (
          <p className="rounded-3xl border-2 border-dashed border-[#DCE8E1] px-6 py-14 text-center text-[#64748B]">
            Aucune annonce pour le moment. Mettez la première !
          </p>
        )}

        {annonces.map((a, i) => (
          <Fragment key={a.id}>
            {i > 0 && <Guirlande />}

            <article
              className="monte overflow-hidden rounded-[2rem] border-4 border-white bg-white text-center shadow-xl ring-2 ring-amber-200"
              style={{
                animationDelay: `${Math.min(i * 0.12, 0.6)}s`,
              }}
            >
              {a.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={a.imageUrl}
                  alt={a.title}
                  className="max-h-[640px] w-full bg-[#F3F7F4] object-contain"
                />
              )}

              <div className="px-6 py-7 sm:px-10">
                {a.goudi_al_jumaa && (
                  <span className="mb-3 inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                    Goudi al Jumaa prévu
                  </span>
                )}

                <h2 className="break-words font-serif text-2xl font-bold text-[#064E3B] sm:text-3xl">
                  {a.title}
                </h2>

                <p className="mt-4 whitespace-pre-wrap break-words font-serif text-lg leading-8 text-[#334155]">
                  {a.description}
                </p>

                {!a.imageUrl && a.image_path && (
                  <p className="mt-4 text-xs text-amber-800">
                    La photo n’est pas disponible.
                  </p>
                )}

                <time
                  dateTime={a.created_at}
                  className="mt-5 block text-xs text-[#64748B]"
                >
                  {new Intl.DateTimeFormat("fr-FR", {
                    dateStyle: "long",
                  }).format(new Date(a.created_at))}
                </time>

                {a.author_id === user.id && (
                  <details className="mt-6 border-t border-[#E5EBE7] pt-5">
                    <summary className="mx-auto inline-flex cursor-pointer list-none items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm font-bold text-red-700 transition hover:bg-red-100">
                      <Trash2 size={17} />
                      Supprimer mon annonce
                    </summary>

                    <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-5">
                      <p className="text-sm font-semibold text-red-900">
                        Voulez-vous vraiment supprimer cette annonce ?
                      </p>

                      <p className="mt-2 text-xs leading-5 text-red-700">
                        Cette action est définitive. La photo associée sera
                        également supprimée.
                      </p>

                      <form action={supprimerAnnonce} className="mt-4">
                        <input
                          type="hidden"
                          name="announcement_id"
                          value={a.id}
                        />

                        <button
                          type="submit"
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-700"
                        >
                          <Trash2 size={17} />
                          Confirmer la suppression
                        </button>
                      </form>
                    </div>
                  </details>
                )}
              </div>
            </article>
          </Fragment>
        ))}
      </section>

      <p className="flex items-start gap-3 rounded-2xl border border-[#DCEFE5] bg-[#F5FAF7] p-5 text-xs leading-6 text-[#52665C]">
        <ShieldCheck size={20} className="shrink-0 text-emerald-700" />
        Les annonces sont réservées aux membres et anciens membres. Chacun
        peut publier des annonces et ajouter des photos.
      </p>
    </div>
  );
}

export default function AnnoncesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto h-96 max-w-5xl animate-pulse rounded-3xl bg-emerald-100" />
      }
    >
      <AnnoncesContent searchParams={searchParams} />
    </Suspense>
  );
}