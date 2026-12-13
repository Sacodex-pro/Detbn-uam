import { NextResponse } from "next/server";
import fs from "fs/promises";
import { createClient } from "@/lib/supabase/server";
import { ensureQasidaAudio } from "@/features/qasidas/audio";
import { getQasidaBySlug } from "@/features/qasidas/catalog";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  const { slug } = await params;
  const qasida = await getQasidaBySlug(slug);
  if (!qasida) {
    return NextResponse.json({ error: "Texte d'apprentissage introuvable." }, { status: 404 });
  }

  try {
    const { filePath } = await ensureQasidaAudio(slug);
    const file = await fs.readFile(filePath);
    return new NextResponse(file, {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Content-Length": String(file.byteLength),
        "Cache-Control": "private, max-age=3600",
        "Content-Disposition": `inline; filename="${slug}.wav"`,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Impossible de générer l'audio.";
    const status = message.includes("GROQ_API_KEY") ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
