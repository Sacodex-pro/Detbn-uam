import "server-only";

import fs from "fs/promises";
import path from "path";

export type ZikrAudio = {
  id: string;
  name: string;
  audioUrl: string;
  photoUrl: string | null;
  fileName: string;
};

const ZIKR_DIR = path.join(process.cwd(), "public", "audio", "zikr");
const AUDIO_EXTS = new Set([".mp3", ".wav", ".m4a", ".ogg", ".webm", ".aac"]);
const IMAGE_EXTS = [".jpg", ".jpeg", ".png", ".webp", ".avif"];

function baseName(file: string) {
  return file.replace(/\.[^.]+$/, "");
}

function prettifyName(name: string) {
  const cleaned = name.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) return "Zikr";
  return cleaned
    .split(" ")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

function normalizeKey(name: string) {
  return baseName(name)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "");
}

async function safeReadDir(dir: string) {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    return entries.filter((e) => e.isFile()).map((e) => e.name);
  } catch {
    return [];
  }
}

function findPhotoUrl(
  audioFile: string,
  dirs: { files: string[]; urlPrefix: string }[],
) {
  const audioKey = normalizeKey(audioFile);

  for (const { files, urlPrefix } of dirs) {
    for (const file of files) {
      const ext = path.extname(file).toLowerCase();
      if (!IMAGE_EXTS.includes(ext)) continue;
      if (normalizeKey(file) === audioKey) {
        return `${urlPrefix}/${encodeURIComponent(file)}`;
      }
    }
  }
  return null;
}

export async function listZikrAudios(): Promise<ZikrAudio[]> {
  const audioFiles = await safeReadDir(ZIKR_DIR);
  const photoDirs = [
    { files: audioFiles, urlPrefix: "/audio/zikr" },
    { files: await safeReadDir(path.join(ZIKR_DIR, "photos")), urlPrefix: "/audio/zikr/photos" },
    { files: await safeReadDir(path.join(process.cwd(), "public", "images", "zikr")), urlPrefix: "/images/zikr" },
    { files: await safeReadDir(path.join(process.cwd(), "public", "images")), urlPrefix: "/images" },
  ];

  const audios = audioFiles.filter((name) => AUDIO_EXTS.has(path.extname(name).toLowerCase()));
  audios.sort((a, b) => a.localeCompare(b, "fr"));

  return audios.map((fileName) => {
    const base = baseName(fileName);
    return {
      id: base.toLowerCase(),
      name: prettifyName(base),
      audioUrl: `/audio/zikr/${encodeURIComponent(fileName)}`,
      photoUrl: findPhotoUrl(fileName, photoDirs),
      fileName,
    };
  });
}
