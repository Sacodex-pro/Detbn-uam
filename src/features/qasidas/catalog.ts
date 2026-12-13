import "server-only";

import fs from "fs/promises";
import path from "path";

export type Qasida = {
  slug: string;
  title: string;
  subtitle?: string;
  excerpt: string;
  language: "ar";
  verses: string[];
  audio?: {
    provider: "groq";
    model: string;
    voice: string;
    format: "wav";
  };
};

const CONTENT_DIR = path.join(process.cwd(), "content", "apprentissage");

const DEFAULT_AUDIO = {
  provider: "groq" as const,
  model: "canopylabs/orpheus-arabic-saudi",
  voice: "abdullah",
  format: "wav" as const,
};

function slugToTitle(slug: string) {
  return slug
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\p{L}/gu, (m) => m.toUpperCase());
}

function normalizeVerses(content: string) {
  return content
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
}

async function readQasidaFile(fileName: string): Promise<Qasida | null> {
  if (!fileName.toLowerCase().endsWith(".txt")) return null;
  const slug = fileName.slice(0, -4).trim();
  if (!slug || !/^[a-z0-9-_]+$/i.test(slug)) return null;

  const fullPath = path.join(CONTENT_DIR, fileName);
  let content = "";
  try {
    content = await fs.readFile(fullPath, "utf8");
  } catch {
    return null;
  }

  const verses = normalizeVerses(content);
  if (verses.length === 0) return null;

  return {
    slug,
    title: slugToTitle(slug),
    subtitle: "Leçon d'apprentissage",
    excerpt: verses[0],
    language: "ar",
    verses,
    audio: { ...DEFAULT_AUDIO },
  };
}

export async function listQasidas(): Promise<Qasida[]> {
  try {
    const entries = await fs.readdir(CONTENT_DIR, { withFileTypes: true });
    const files = entries
      .filter((e) => e.isFile() && e.name.toLowerCase().endsWith(".txt"))
      .map((e) => e.name)
      .sort((a, b) => a.localeCompare(b, "fr"));

    const items = await Promise.all(files.map((name) => readQasidaFile(name)));
    return items.filter((q): q is Qasida => q !== null);
  } catch {
    return [];
  }
}

export async function getQasidaBySlug(slug: string): Promise<Qasida | null> {
  const safe = slug.trim();
  if (!safe || !/^[a-z0-9-_]+$/i.test(safe)) return null;
  return readQasidaFile(`${safe}.txt`);
}

export function getQasidaText(q: Qasida) {
  return q.verses.join("\n");
}
