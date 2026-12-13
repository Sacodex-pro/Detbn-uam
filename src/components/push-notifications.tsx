"use client";

import { useEffect, useState } from "react";
import { Bell, BellRing, Loader2, ShieldCheck } from "lucide-react";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding)
        .replace(/-/g, "+")
        .replace(/_/g, "/");

    const rawData = window.atob(base64);

    return Uint8Array.from(
        Array.from(rawData).map((char) => char.charCodeAt(0))
    );
}

export default function PushNotifications() {
    const [loading, setLoading] = useState(false);
    const [checking, setChecking] = useState(true);
    const [message, setMessage] = useState("");
    const [active, setActive] = useState(false);

    // Enregistrer ou synchroniser l'abonnement avec Supabase
    async function synchroniserAbonnement(
        subscription: PushSubscription
    ) {
        const response = await fetch("/api/push/subscribe", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(subscription),
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.details || result.error ||
                "Impossible de synchroniser les notifications."
            );
        }

        return true;
    }

    // Vérifier automatiquement l'activation au chargement
    useEffect(() => {
        let cancelled = false;

        async function verifierAbonnement() {
            try {
                if (
                    !("serviceWorker" in navigator) ||
                    !("PushManager" in window) ||
                    !("Notification" in window)
                ) {
                    return;
                }

                if (Notification.permission !== "granted") {
                    return;
                }

                const registration =
                    await navigator.serviceWorker.register("/sw.js");

                await navigator.serviceWorker.ready;

                const subscription =
                    await registration.pushManager.getSubscription();

                if (!subscription) {
                    return;
                }

                // Vérifier également que Supabase possède l'abonnement
                await synchroniserAbonnement(subscription);

                if (!cancelled) {
                    setActive(true);
                    setMessage("");
                }
            } catch (error) {
                console.error(
                    "Vérification des notifications :",
                    error
                );

                if (!cancelled) {
                    setActive(false);
                }
            } finally {
                if (!cancelled) {
                    setChecking(false);
                }
            }
        }

        verifierAbonnement();

        return () => {
            cancelled = true;
        };
    }, []);

    // Activer les notifications
    async function activerNotifications() {
        setLoading(true);
        setMessage("");

        try {
            if (
                !("serviceWorker" in navigator) ||
                !("PushManager" in window)
            ) {
                throw new Error(
                    "Ton navigateur ne prend pas en charge les notifications Push."
                );
            }

            if (!("Notification" in window)) {
                throw new Error(
                    "Les notifications ne sont pas disponibles sur cet appareil."
                );
            }

            const publicKey =
                process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

            if (!publicKey) {
                throw new Error(
                    "La clé publique VAPID est introuvable."
                );
            }

            const permission = await Notification.requestPermission();

            if (permission !== "granted") {
                throw new Error(
                    "Tu dois autoriser les notifications dans ton navigateur."
                );
            }

            const registration =
                await navigator.serviceWorker.register("/sw.js");

            await navigator.serviceWorker.ready;

            let subscription =
                await registration.pushManager.getSubscription();

            if (!subscription) {
                const applicationServerKey = Uint8Array.from(
                    urlBase64ToUint8Array(publicKey)
                ).buffer as ArrayBuffer;

                subscription = await registration.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey,
                });
            }
            await synchroniserAbonnement(subscription);

            setActive(true);
            setMessage(
                "Les notifications sont maintenant activées."
            );

        } catch (error) {
            console.error("Activation Push :", error);

            setMessage(
                error instanceof Error
                    ? error.message
                    : "Une erreur est survenue."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <section className="overflow-hidden rounded-2xl border border-[#DCEAE1] bg-white p-5 shadow-sm sm:rounded-[24px] sm:p-6">

            <div className="flex items-start gap-4">

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-[#047857]">
                    {active ? (
                        <BellRing size={22} />
                    ) : (
                        <Bell size={22} />
                    )}
                </div>

                <div className="min-w-0 flex-1">

                    <h2 className="text-base font-extrabold text-[#17211D]">
                        Notifications Daïra
                    </h2>

                    <p className="mt-1 text-sm leading-6 text-[#64748B]">
                        Reste informé des nouvelles annonces publiées
                        par les autres membres, même lorsque tu
                        n'utilises pas Daïra.
                    </p>

                </div>
            </div>

            <button
                type="button"
                onClick={activerNotifications}
                disabled={loading || checking || active}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
                {checking ? (
                    <>
                        <Loader2
                            size={17}
                            className="animate-spin"
                        />
                        Vérification...
                    </>
                ) : loading ? (
                    <>
                        <Loader2
                            size={17}
                            className="animate-spin"
                        />
                        Activation en cours...
                    </>
                ) : active ? (
                    <>
                        <ShieldCheck size={17} />
                        Notifications activées
                    </>
                ) : (
                    <>
                        <Bell size={17} />
                        Activer les notifications
                    </>
                )}
            </button>

            {message && (
                <p
                    role="status"
                    className="mt-3 text-xs text-[#64748B]"
                >
                    {message}
                </p>
            )}

        </section>
    );
}