import "server-only";

import fs from "fs/promises";
import path from "path";
import Groq from "groq-sdk";
import { getQasidaBySlug, getQasidaText } from "@/features/qasidas/catalog";

const AUDIO_DIR = path.join(process.cwd(), "public", "audio", "xassidas");

export function getQasidaAudioPublicPath(slug: string) {
  return `/audio/xassidas/${slug}.wav`;
}

export function getQasidaAudioFilePath(slug: string) {
  return path.join(AUDIO_DIR, `${slug}.wav`);
}

export async function ensureQasidaAudio(slug: string) {
  const qasida = await getQasidaBySlug(slug);
  if (!qasida) {
    throw new Error("Texte d'apprentissage introuvable.");
  }
  if (!qasida.audio) {
    throw new Error("Aucune configuration audio pour ce texte.");
  }

  const filePath = getQasidaAudioFilePath(slug);
  try {
    await fs.access(filePath);
    return { filePath, publicPath: getQasidaAudioPublicPath(slug), cached: true as const };
  } catch {
    // continue to generate
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("Configuration audio manquante (GROQ_API_KEY).");
  }

  const groq = new Groq({ apiKey });
  let response: Awaited<ReturnType<typeof groq.audio.speech.create>>;
  try {
    response = await groq.audio.speech.create({
      model: qasida.audio.model,
      voice: qasida.audio.voice,
      response_format: "wav",
      input: getQasidaText(qasida),
    });
  } catch (error: unknown) {
    const err = error as { status?: number; code?: string; error?: { code?: string; message?: string }; message?: string };
    const code = err?.code ?? err?.error?.code;
    if (err?.status === 400 && code === "model_terms_required") {
      throw new Error(
        "Le modèle audio Groq nécessite une validation des conditions dans la console Groq (Playground du modèle). Ouvrez la page du modèle puis acceptez les conditions, et réessayez.",
      );
    }
    const msg = err?.error?.message || err?.message || "La génération audio a échoué.";
    throw new Error(msg);
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  await fs.mkdir(AUDIO_DIR, { recursive: true });

  const tmpPath = `${filePath}.tmp`;
  await fs.writeFile(tmpPath, buffer);
  await fs.rename(tmpPath, filePath);

  return { filePath, publicPath: getQasidaAudioPublicPath(slug), cached: false as const };
}
