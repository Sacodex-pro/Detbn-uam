
"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

const CORAN_PATH = "/coran";

export async function startKamilAction() {
    const supabase = await createClient();

    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        throw new Error("Vous devez être connecté pour lancer un Kamil.");
    }

    // Vérifier qu'aucun Kamil n'est déjà actif
    const { data: activeKamil, error: activeError } = await supabase
        .from("quran_kamils")
        .select("id")
        .eq("status", "active")
        .maybeSingle();

    if (activeError) {
        throw new Error("Impossible de vérifier le Kamil en cours.");
    }

    if (activeKamil) {
        throw new Error("Un Kamil est déjà en cours.");
    }

    // Récupérer le dernier numéro
    const { data: lastKamil, error: lastError } = await supabase
        .from("quran_kamils")
        .select("kamil_number")
        .order("kamil_number", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (lastError) {
        throw new Error("Impossible de récupérer le dernier Kamil.");
    }

    const nextKamilNumber = (lastKamil?.kamil_number ?? 0) + 1;

    // Créer le nouveau Kamil
    const { error: insertError } = await supabase
        .from("quran_kamils")
        .insert({
            kamil_number: nextKamilNumber,
            started_by: user.id,
            status: "active",
        });

    if (insertError) {
        if (insertError.code === "23505") {
            throw new Error("Un Kamil vient déjà d'être lancé.");
        }

        throw new Error(insertError.message);
    }

    revalidatePath(CORAN_PATH);
}

export async function reserveJuzAction(formData: FormData) {
    const supabase = await createClient();

    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        throw new Error("Vous devez être connecté pour participer.");
    }

    const juzNumber = Number(formData.get("juz_number"));

    if (!Number.isInteger(juzNumber) || juzNumber < 1 || juzNumber > 30) {
        throw new Error("Numéro de Juz invalide.");
    }

    const { data: activeKamil, error: kamilError } = await supabase
        .from("quran_kamils")
        .select("id")
        .eq("status", "active")
        .maybeSingle();

    if (kamilError) {
        throw new Error("Impossible de vérifier le Kamil en cours.");
    }

    if (!activeKamil) {
        throw new Error("Aucun Kamil n'est actuellement disponible.");
    }

    const { error: insertError } = await supabase
        .from("quran_juz_assignments")
        .insert({
            kamil_id: activeKamil.id,
            juz_number: juzNumber,
            user_id: user.id,
        });

    if (insertError) {
        if (insertError.code === "23505") {
            throw new Error("Ce Juz est déjà réservé.");
        }

        throw new Error(insertError.message);
    }

    revalidatePath(CORAN_PATH);
}

export async function confirmJuzAction(formData: FormData) {
    const supabase = await createClient();

    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        throw new Error("Vous devez être connecté.");
    }

    const assignmentId = String(formData.get("assignment_id") ?? "");

    if (!assignmentId) {
        throw new Error("Réservation invalide.");
    }

    const { error } = await supabase.rpc("confirm_quran_juz", {
        assignment_id: assignmentId,
    });

    if (error) {
        throw new Error(error.message);
    }

    revalidatePath(CORAN_PATH);
}