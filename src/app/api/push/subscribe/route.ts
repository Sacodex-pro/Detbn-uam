import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
    try {
        const supabase = await createClient();

        // 1. Vérifier l'utilisateur connecté
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
            return NextResponse.json(
                { error: "Vous devez être connecté." },
                { status: 401 }
            );
        }

        // 2. Récupérer les informations de l'abonnement
        const body = await request.json();

        const endpoint = body?.endpoint;
        const p256dh = body?.keys?.p256dh;
        const auth = body?.keys?.auth;

        if (
            typeof endpoint !== "string" ||
            typeof p256dh !== "string" ||
            typeof auth !== "string" ||
            !endpoint.startsWith("https://")
        ) {
            return NextResponse.json(
                { error: "Abonnement Push invalide." },
                { status: 400 }
            );
        }

        // 3. Vérifier le statut du membre
        const { data: member, error: memberError } = await supabase
            .from("member_directory")
            .select("membership_kind")
            .eq("id", user.id)
            .maybeSingle();

        if (memberError) {
            console.error("Erreur vérification membre :", memberError);

            return NextResponse.json(
                { error: "Impossible de vérifier votre compte." },
                { status: 500 }
            );
        }

        const allowedKinds = [
            "membre",
            "ancien",
            "nouveau_bachelier",
        ];

        if (!member || !allowedKinds.includes(member.membership_kind)) {
            return NextResponse.json(
                {
                    error: "Vous n'êtes pas autorisé à activer les notifications.",
                },
                { status: 403 }
            );
        }

        // 4. Enregistrer l'abonnement avec la fonction SQL sécurisée
        const { error: saveError } = await supabase.rpc(
            "save_push_subscription",
            {
                p_endpoint: endpoint,
                p_p256dh: p256dh,
                p_auth: auth,
            }
        );

        if (saveError) {
            console.error("Erreur enregistrement Push :", saveError);

            return NextResponse.json(
                {
                    error: "Impossible d'enregistrer cet appareil.",
                    details: saveError.message,
                    code: saveError.code,
                },
                { status: 500 }
            );
        }

        // 5. Confirmer l'enregistrement
        return NextResponse.json({
            success: true,
            message: "Notifications activées.",
        });

    } catch (error) {
        console.error("Erreur API Push :", error);

        return NextResponse.json(
            { error: "Une erreur interne est survenue." },
            { status: 500 }
        );
    }
}