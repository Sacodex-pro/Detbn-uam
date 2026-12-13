"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type AdminActionState = {
    status: "idle" | "success" | "error";
    message: string;
};

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function getAuthorizedAdmin() {
    const supabase = await createClient();

    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        return {
            supabase: null,
            error: "Vous devez être connecté pour effectuer cette action.",
        };
    }

    const { data: isAdmin, error: permissionError } =
        await supabase.rpc("is_admin");

    if (permissionError || isAdmin !== true) {
        return {
            supabase: null,
            error: "Accès refusé : cette action est réservée aux administrateurs.",
        };
    }

    return { supabase, error: null };
}

export async function approveBureauRequestAction(
    _previousState: AdminActionState,
    formData: FormData,
): Promise<AdminActionState> {
    const requestId = String(formData.get("request_id") ?? "").trim();

    if (!UUID_PATTERN.test(requestId)) {
        return {
            status: "error",
            message: "Identifiant de demande invalide.",
        };
    }

    const { supabase, error } = await getAuthorizedAdmin();

    if (!supabase) {
        return {
            status: "error",
            message: error ?? "Accès refusé.",
        };
    }

    const { error: approvalError } = await supabase.rpc(
        "approve_bureau_request",
        { p_request_id: requestId },
    );

    if (approvalError) {
        return {
            status: "error",
            message:
                approvalError.message ||
                "La demande n'a pas pu être approuvée.",
        };
    }

    revalidatePath("/administration");

    return {
        status: "success",
        message: "La demande a été approuvée. Le bureau a été actualisé.",
    };
}

export async function rejectBureauRequestAction(
    _previousState: AdminActionState,
    formData: FormData,
): Promise<AdminActionState> {
    const requestId = String(formData.get("request_id") ?? "").trim();
    const reason = String(formData.get("reason") ?? "").trim();

    if (!UUID_PATTERN.test(requestId)) {
        return {
            status: "error",
            message: "Identifiant de demande invalide.",
        };
    }

    if (reason.length < 3) {
        return {
            status: "error",
            message: "Le motif du refus doit contenir au moins 3 caractères.",
        };
    }

    if (reason.length > 1000) {
        return {
            status: "error",
            message: "Le motif ne doit pas dépasser 1 000 caractères.",
        };
    }

    const { supabase, error } = await getAuthorizedAdmin();

    if (!supabase) {
        return {
            status: "error",
            message: error ?? "Accès refusé.",
        };
    }

    const { data, error: rejectionError } = await supabase.rpc(
        "reject_bureau_request",
        {
            p_request_id: requestId,
            p_reason: reason,
        },
    );

    if (rejectionError) {
        return {
            status: "error",
            message:
                rejectionError.message ||
                "La demande n'a pas pu être refusée.",
        };
    }

    if (data !== true) {
        return {
            status: "error",
            message: "La demande n'a pas été refusée. Actualisez la page.",
        };
    }

    revalidatePath("/administration");

    return {
        status: "success",
        message: "La demande a été refusée et le motif a été enregistré.",
    };
}