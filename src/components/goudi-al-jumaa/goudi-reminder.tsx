"use client";

import { useEffect, useRef, useState } from "react";
import {
    Bell,
    BellRing,
    CalendarDays,
    Clock,
    CheckCircle2,
    Moon,
    Volume2,
    VolumeX,
} from "lucide-react";

const STORAGE_KEY = "goudi_al_jumaa_notifications";
const TIME_ZONE = "Africa/Dakar";

function getDakarTime() {
    return new Date(
        new Date().toLocaleString("en-US", { timeZone: TIME_ZONE })
    );
}

function getNextThursday() {
    const now = getDakarTime();
    const next = new Date(now);

    const daysUntilThursday = (4 - now.getDay() + 7) % 7;

    next.setDate(now.getDate() + daysUntilThursday);
    next.setHours(20, 30, 0, 0);

    if (next.getTime() <= now.getTime()) {
        next.setDate(next.getDate() + 7);
    }

    return next;
}

function getRemainingTime(target: Date) {
    const difference = Math.max(
        0,
        target.getTime() - getDakarTime().getTime()
    );

    return {
        days: Math.floor(difference / 86400000),
        hours: Math.floor((difference % 86400000) / 3600000),
        minutes: Math.floor((difference % 3600000) / 60000),
        seconds: Math.floor((difference % 60000) / 1000),
    };
}

export default function GoudiReminder() {
    const [enabled, setEnabled] = useState(false);
    const [permission, setPermission] = useState("default");
    const [ringing, setRinging] = useState(false);

    const [remaining, setRemaining] = useState({
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
    });

    const [nextDate, setNextDate] = useState("");
    const [ready, setReady] = useState(false);

    const audioContextRef = useRef<AudioContext | null>(null);
    const alarmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const audioIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    function stopAlarm() {
        if (audioIntervalRef.current) {
            clearInterval(audioIntervalRef.current);
            audioIntervalRef.current = null;
        }

        if (alarmTimerRef.current) {
            clearTimeout(alarmTimerRef.current);
            alarmTimerRef.current = null;
        }

        if (audioContextRef.current) {
            audioContextRef.current.close().catch(() => { });
            audioContextRef.current = null;
        }

        if ("vibrate" in navigator) {
            navigator.vibrate(0);
        }

        setRinging(false);
    }

    function playAlarm() {
        stopAlarm();

        const AudioContextClass =
            window.AudioContext ||
            (window as typeof window & {
                webkitAudioContext?: typeof AudioContext;
            }).webkitAudioContext;

        if (AudioContextClass) {
            const context = new AudioContextClass();
            audioContextRef.current = context;

            const playTone = () => {
                if (context.state === "closed") return;

                const oscillator = context.createOscillator();
                const gain = context.createGain();

                oscillator.type = "square";
                oscillator.frequency.value = 880;

                gain.gain.setValueAtTime(0.001, context.currentTime);
                gain.gain.exponentialRampToValueAtTime(
                    0.35,
                    context.currentTime + 0.04
                );
                gain.gain.setValueAtTime(0.35, context.currentTime + 0.5);
                gain.gain.exponentialRampToValueAtTime(
                    0.001,
                    context.currentTime + 0.65
                );

                oscillator.connect(gain);
                gain.connect(context.destination);

                oscillator.start();
                oscillator.stop(context.currentTime + 0.7);
            };

            context.resume().then(() => {
                playTone();

                audioIntervalRef.current = setInterval(() => {
                    playTone();
                }, 1000);
            }).catch(() => { });
        }

        if ("vibrate" in navigator) {
            navigator.vibrate([1000, 400, 1000, 400, 1000]);
        }

        setRinging(true);

        alarmTimerRef.current = setTimeout(() => {
            stopAlarm();
        }, 30000);
    }

    useEffect(() => {
        const stored = localStorage.getItem(STORAGE_KEY) === "true";

        setEnabled(stored);

        if ("Notification" in window) {
            setPermission(Notification.permission);
        }

        setReady(true);

        const update = () => {
            const now = getDakarTime();
            const target = getNextThursday();

            setRemaining(getRemainingTime(target));

            setNextDate(
                target.toLocaleDateString("fr-FR", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                })
            );
        };

        update();

        const timer = setInterval(update, 1000);

        return () => {
            clearInterval(timer);
            stopAlarm();
        };
    }, []);

    useEffect(() => {
        if (!ready || !enabled || permission !== "granted") return;

        const checkReminder = () => {
            const now = getDakarTime();

            const isThursday = now.getDay() === 4;
            const isReminderTime =
                now.getHours() === 20 && now.getMinutes() === 30;

            const todayKey = `goudi_notified_${now.getFullYear()}_${now.getMonth()}_${now.getDate()}`;

            if (
                isThursday &&
                isReminderTime &&
                !localStorage.getItem(todayKey)
            ) {
                localStorage.setItem(todayKey, "true");

                new Notification("Goudi al jumaa", {
                    body: "C'est l'heure du Goudi al jumaa ! Prépare-toi pour ce rendez-vous spirituel.",
                    tag: "goudi-al-jumaa",
                    vibrate: [1000, 400, 1000, 400, 1000],
                } as NotificationOptions);

                playAlarm();
            }
        };

        checkReminder();

        const timer = setInterval(checkReminder, 10000);

        return () => clearInterval(timer);
    }, [enabled, permission, ready]);

    async function activateNotifications() {
        if (!("Notification" in window)) {
            alert("Ton navigateur ne prend pas en charge les notifications.");
            return;
        }

        try {
            const AudioContextClass =
                window.AudioContext ||
                (window as typeof window & {
                    webkitAudioContext?: typeof AudioContext;
                }).webkitAudioContext;

            if (AudioContextClass) {
                const context = new AudioContextClass();
                await context.resume();
                await context.close();
            }

            const result = await Notification.requestPermission();

            setPermission(result);

            if (result === "granted") {
                setEnabled(true);
                localStorage.setItem(STORAGE_KEY, "true");

                new Notification("Goudi al jumaa", {
                    body: "Ton rappel du jeudi à 20 h 30 est activé.",
                });
            }
        } catch {
            alert("Impossible d'activer les notifications sur cet appareil.");
        }
    }

    function deactivateNotifications() {
        stopAlarm();
        setEnabled(false);
        localStorage.setItem(STORAGE_KEY, "false");
    }

    const timeUnits = [
        { label: "Jours", value: remaining.days },
        { label: "Heures", value: remaining.hours },
        { label: "Minutes", value: remaining.minutes },
        { label: "Secondes", value: remaining.seconds },
    ];

    return (
        <div className="space-y-7">
            <header>
                <p className="text-xs font-bold uppercase tracking-[2px] text-emerald-600">
                    Espace membre
                </p>

                <h1 className="mt-2 text-2xl font-extrabold text-emerald-950 sm:text-3xl">
                    Goudi al jumaa
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-500">
                    Un rendez-vous spirituel chaque jeudi soir. Prépare-toi pour
                    ce moment de recueillement et de partage.
                </p>
            </header>

            <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-700 p-6 text-white shadow-lg sm:p-10">
                <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                        <Moon size={25} />
                    </div>

                    <div>
                        <p className="text-sm font-medium text-emerald-100">
                            Rendez-vous hebdomadaire
                        </p>
                        <p className="text-xs text-emerald-200">
                            Chaque jeudi à 20 h 30
                        </p>
                    </div>
                </div>

                <div className="mt-9">
                    <p className="text-sm font-medium text-emerald-100">
                        Compte à rebours
                    </p>

                    <h2 className="mt-2 text-3xl font-black sm:text-4xl">
                        Goudi al jumaa
                    </h2>

                    <p className="mt-2 text-sm text-emerald-100">
                        {nextDate} à 20 h 30 · Heure de Dakar
                    </p>
                </div>

                <div className="mt-8 grid grid-cols-4 gap-2 sm:gap-4">
                    {timeUnits.map((unit) => (
                        <div
                            key={unit.label}
                            className="rounded-2xl border border-white/10 bg-white/10 p-3 text-center sm:p-5"
                        >
                            <p className="text-2xl font-black sm:text-4xl">
                                {String(unit.value).padStart(2, "0")}
                            </p>
                            <p className="mt-2 text-[10px] font-semibold uppercase text-emerald-100 sm:text-xs">
                                {unit.label}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            <section className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-8">
                <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                        {enabled ? <BellRing size={24} /> : <Bell size={24} />}
                    </div>

                    <div className="flex-1">
                        <h2 className="text-lg font-bold text-emerald-950">
                            Notification et sonnerie
                        </h2>



                        <div className="mt-5 flex flex-wrap gap-3">
                            {!enabled ? (
                                <button
                                    onClick={activateNotifications}
                                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800"
                                >
                                    <Bell size={17} />
                                    Activer les rappels
                                </button>
                            ) : (
                                <button
                                    onClick={deactivateNotifications}
                                    className="rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-bold text-emerald-800 hover:bg-emerald-100"
                                >
                                    Désactiver les rappels
                                </button>
                            )}
                        </div>

                        {enabled && (
                            <p className="mt-4 flex items-center gap-2 text-xs font-semibold text-emerald-700">
                                <CheckCircle2 size={16} />
                                Rappel hebdomadaire activé
                            </p>
                        )}

                        {permission === "denied" && (
                            <p className="mt-4 text-xs leading-6 text-red-600">
                                Les notifications sont bloquées. Autorise-les dans les
                                paramètres du navigateur.
                            </p>
                        )}
                    </div>
                </div>
            </section>

            {ringing && (
                <section className="animate-pulse rounded-3xl border-2 border-emerald-500 bg-emerald-50 p-6 text-center">
                    <BellRing size={35} className="mx-auto text-emerald-700" />

                    <h2 className="mt-3 text-xl font-black text-emerald-950">
                        C'est l'heure du Goudi al jumaa !
                    </h2>

                    <p className="mt-2 text-sm text-emerald-700">
                        La sonnerie est en cours.
                    </p>

                    <button
                        onClick={stopAlarm}
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-600 px-6 py-3 font-bold text-white hover:bg-red-700"
                    >
                        <VolumeX size={18} />
                        Arrêter la sonnerie
                    </button>
                </section>
            )}

            <section className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-100 bg-white p-5">
                    <CalendarDays className="text-emerald-700" size={23} />
                    <h3 className="mt-4 font-bold text-slate-900">Chaque jeudi</h3>
                    <p className="mt-1 text-sm text-slate-500">
                        Un rendez-vous chaque semaine.
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-white p-5">
                    <div className="flex items-center gap-2 text-emerald-700">
                        <Clock size={23} />
                        <Volume2 size={23} />
                    </div>
                    <h3 className="mt-4 font-bold text-slate-900">20 h 30 précises</h3>
                    <p className="mt-1 text-sm text-slate-500">
                        Alerte sonore et notification · Heure de Dakar.
                    </p>
                </div>
            </section>

            <p className="text-center text-xs leading-6 text-slate-400">
                Que ce rendez-vous soit un moment de paix, de spiritualité
                et de fraternité.
            </p>
        </div>
    );
}
