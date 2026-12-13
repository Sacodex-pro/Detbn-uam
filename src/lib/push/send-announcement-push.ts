import * as webpush from "web-push";
import { supabaseAdmin } from "@/lib/supabase/admin";

type AnnouncementNotification = {
    authorId: string;
    authorName: string;
    title: string;
    description: string;
};

const MEMBERSHIP_KINDS = [
    "membre",
    "ancien",
    "nouveau_bachelier",
];

export async function sendAnnouncementPush({
    authorId,
    authorName,
    title,
    description,
}: AnnouncementNotification): Promise<void> {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT;

    if (!publicKey || !privateKey || !subject) {
        throw new Error("Configuration VAPID incomplète.");
    }

    webpush.setVapidDetails(subject, publicKey, privateKey);

    // Récupérer les membres autorisés, sauf l'auteur.
    const { data: members, error: membersError } = await supabaseAdmin
        .from("member_directory")
        .select("id")
        .in("membership_kind", MEMBERSHIP_KINDS)
        .neq("id", authorId);

    if (membersError) {
        throw new Error(
            `Erreur récupération des membres : ${membersError.message}`
        );
    }

    const memberIds = (members ?? []).map((member) => member.id);

    if (memberIds.length === 0) {
        console.log("Aucun autre membre à notifier.");
        return;
    }

    // Récupérer les abonnements Push des autres membres.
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
        console.log("Aucun membre n'a activé les notifications.");
        return;
    }

    const extrait =
        description.length > 120
            ? `${description.slice(0, 117)}...`
            : description;

    const payload = JSON.stringify({
        title: "Nouvelle annonce sur Daïra",
        body: `${authorName} : ${title}\n${extrait}`,
        url: "/annonces",
        tag: `annonce-${Date.now()}`,
    });

    // Envoyer les notifications à tous les appareils abonnés.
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

                // Nettoyer les abonnements expirés ou invalides.
                if (statusCode === 404 || statusCode === 410) {
                    const { error: deleteError } = await supabaseAdmin
                        .from("push_subscriptions")
                        .delete()
                        .eq("endpoint", subscription.endpoint);

                    if (deleteError) {
                        console.error(
                            "Erreur suppression abonnement expiré :",
                            deleteError
                        );
                    }

                    return "expired";
                }

                throw error;
            }
        })
    );

    const sent = results.filter(
        (result) =>
            result.status === "fulfilled" && result.value === "sent"
    ).length;

    const failed = results.filter(
        (result) => result.status === "rejected"
    ).length;

    const expired = results.filter(
        (result) =>
            result.status === "fulfilled" && result.value === "expired"
    ).length;

    console.log("Résultat des notifications Push :", {
        total: subscriptions.length,
        envoyees: sent,
        echouees: failed,
        expirees: expired,
    });
}