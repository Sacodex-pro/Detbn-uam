import { NextResponse } from "next/server";
import * as webpush from "web-push";
import { supabaseAdmin } from "@/lib/supabase/admin";



const MEMBERSHIP_KINDS = [
    "membre",
    "ancien",
    "nouveau_bachelier",
];

export async function GET(request: Request) {
    try {
        // Sécuriser l'accès au Cron.
        const cronSecret = process.env.CRON_SECRET;
        const authorization = request.headers.get("authorization");

        if (!cronSecret || authorization !== `Bearer ${cronSecret}`) {
            return NextResponse.json(
                { error: "Accès non autorisé." },
                { status: 401 }
            );
        }

        // Vérifier la configuration VAPID.
        const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
        const privateKey = process.env.VAPID_PRIVATE_KEY;
        const subject = process.env.VAPID_SUBJECT;

        if (!publicKey || !privateKey || !subject) {
            throw new Error("Configuration VAPID incomplète.");
        }

        webpush.setVapidDetails(subject, publicKey, privateKey);

        // Récupérer les membres autorisés.
        const { data: members, error: membersError } =
            await supabaseAdmin
                .from("member_directory")
                .select("id")
                .in("membership_kind", MEMBERSHIP_KINDS);

        if (membersError) {
            throw new Error(
                `Erreur récupération des membres : ${membersError.message}`
            );
        }

        const memberIds = (members ?? []).map((member) => member.id);

        if (memberIds.length === 0) {
            return NextResponse.json({
                success: true,
                message: "Aucun membre à notifier.",
            });
        }

        // Récupérer les abonnements Push.
        const { data: subscriptions, error: subscriptionsError } =
            await supabaseAdmin
                .from("push_subscriptions")
                .select("endpoint,p256dh,auth")
                .in("user_id", memberIds);

        if (subscriptionsError) {
            throw new Error(
                `Erreur récupération des abonnements : ${subscriptionsError.message}`
            );
        }

        if (!subscriptions || subscriptions.length === 0) {
            return NextResponse.json({
                success: true,
                message: "Aucun abonnement aux notifications.",
            });
        }

        // Préparer la notification.
        const payload = JSON.stringify({
            title: "Goudi al-jumaas – DETBN-UAM",
            body: "Le Goudi al-jumaas commence maintenant. Rendez-vous au Bâtiment 7.",
            url: "/reunions",
            tag: `goudi-al-jumaas-${new Date().toISOString().slice(0, 10)}`,
        });

        // Envoyer les notifications.
        const results = await Promise.allSettled(
            subscriptions.map(async (subscription) => {
                try {
                    await webpush.sendNotification(
                        {
                            endpoint: subscription.endpoint,
                            keys: {
                                p256dh: subscription.p256dh,
                                auth: subscription.auth,
                            },
                        },
                        payload
                    );

                    return "sent";
                } catch (error: unknown) {
                    const statusCode =
                        typeof error === "object" &&
                            error !== null &&
                            "statusCode" in error
                            ? Number(error.statusCode)
                            : 0;

                    // Supprimer les abonnements expirés.
                    if (statusCode === 404 || statusCode === 410) {
                        const { error: deleteError } = await supabaseAdmin
                            .from("push_subscriptions")
                            .delete()
                            .eq("endpoint", subscription.endpoint);

                        if (deleteError) {
                            console.error(
                                "Erreur suppression abonnement :",
                                deleteError
                            );
                        }

                        return "expired";
                    }

                    throw error;
                }
            })
        );

        const envoyees = results.filter(
            (result) =>
                result.status === "fulfilled" && result.value === "sent"
        ).length;

        const echouees = results.filter(
            (result) => result.status === "rejected"
        ).length;

        const expirees = results.filter(
            (result) =>
                result.status === "fulfilled" &&
                result.value === "expired"
        ).length;

        console.log("Résultat Goudi al-jumaas :", {
            total: subscriptions.length,
            envoyees,
            echouees,
            expirees,
        });

        return NextResponse.json({
            success: true,
            total: subscriptions.length,
            envoyees,
            echouees,
            expirees,
        });
    } catch (error) {
        console.error("Erreur Cron Goudi :", error);

        return NextResponse.json(
            {
                success: false,
                error:
                    error instanceof Error
                        ? error.message
                        : "Erreur interne.",
            },
            { status: 500 }
        );
    }
}