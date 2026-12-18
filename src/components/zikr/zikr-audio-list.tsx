"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, X, Volume2 } from "lucide-react";

export type ZikrAudioItem = {
  id: string;
  name: string;
  audioUrl: string;
  photoUrl: string | null;
};

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

function initials(name: string) {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "Z"
  );
}

function seededBars(seed: string, count = 46) {
  let hash = 0;

  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }

  return Array.from({ length: count }, (_, index) => {
    hash = (hash * 1664525 + 1013904223 + index) >>> 0;

    const value = 20 + (hash % 75);

    return value / 100;
  });
}

function VoiceNote({ item }: { item: ZikrAudioItem }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [photoOpen, setPhotoOpen] = useState(false);

  const bars = useMemo(
    () => seededBars(item.id),
    [item.id]
  );

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) return;

    audio.playbackRate = 1;
    audio.defaultPlaybackRate = 1;

    const onPlay = () => setPlaying(true);

    const onPause = () => setPlaying(false);

    const onTime = () => {
      setCurrent(audio.currentTime || 0);
    };

    const onMeta = () => {
      const value = audio.duration;

      setDuration(
        Number.isFinite(value) && value > 0 ? value : 0
      );
    };

    const onEnded = () => {
      setPlaying(false);
      setCurrent(0);
      audio.currentTime = 0;
    };

    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("durationchange", onMeta);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("durationchange", onMeta);
      audio.removeEventListener("ended", onEnded);
    };
  }, []);

  useEffect(() => {
    if (!photoOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPhotoOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [photoOpen]);

  async function toggle() {
    const audio = audioRef.current;

    if (!audio) return;

    if (playing) {
      audio.pause();
      return;
    }

    try {
      audio.playbackRate = 1;
      await audio.play();
    } catch {
      setPlaying(false);
    }
  }

  function seek(event: React.MouseEvent<HTMLDivElement>) {
    const audio = audioRef.current;

    if (!audio || !duration) return;

    const rect = event.currentTarget.getBoundingClientRect();

    const ratio = Math.min(
      1,
      Math.max(0, (event.clientX - rect.left) / rect.width)
    );

    audio.currentTime = ratio * duration;

    setCurrent(audio.currentTime);
  }

  function seekWithKeyboard(
    event: React.KeyboardEvent<HTMLDivElement>
  ) {
    const audio = audioRef.current;

    if (!audio || !duration) return;

    if (event.key === "ArrowRight") {
      event.preventDefault();

      audio.currentTime = Math.min(
        duration,
        audio.currentTime + 5
      );
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();

      audio.currentTime = Math.max(
        0,
        audio.currentTime - 5
      );
    }
  }

  const progress = duration > 0 ? current / duration : 0;

  const shownTime =
    playing || current > 0
      ? formatTime(current)
      : formatTime(duration);

  return (
    <>
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">

        {/* PHOTO DU RÉCITANT */}
        <div className="relative shrink-0">

          {item.photoUrl ? (
            <button
              type="button"
              onClick={() => setPhotoOpen(true)}
              className="h-12 w-12 overflow-hidden rounded-full bg-emerald-800 ring-2 ring-emerald-50 transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:h-14 sm:w-14"
              aria-label={`Afficher la photo de ${item.name}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.photoUrl}
                alt={item.name}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </button>
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-800 text-sm font-bold text-white ring-2 ring-emerald-50 sm:h-14 sm:w-14">
              {initials(item.name)}
            </div>
          )}

          <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-emerald-500 text-white">
            <Volume2 size={10} />
          </span>
        </div>

        {/* LECTEUR AUDIO */}
        <div className="min-w-0 flex-1">

          <div className="mb-2 flex min-w-0 items-center justify-between gap-3">

            <p className="truncate text-sm font-bold text-slate-800 sm:text-[15px]">
              {item.name}
            </p>

            <span className="shrink-0 text-[10px] font-medium text-emerald-700">
              Zikr
            </span>
          </div>

          <div className="flex items-center gap-3">

            {/* BOUTON PLAY */}
            <button
              type="button"
              onClick={toggle}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${playing
                  ? "bg-emerald-800 text-white shadow-md shadow-emerald-900/15"
                  : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                }`}
              aria-label={
                playing
                  ? `Mettre en pause ${item.name}`
                  : `Lire ${item.name}`
              }
            >
              {playing ? (
                <Pause size={19} fill="currentColor" />
              ) : (
                <Play size={19} fill="currentColor" className="ml-0.5" />
              )}
            </button>

            {/* ONDE AUDIO */}
            <div className="min-w-0 flex-1">

              <div
                className="flex h-9 cursor-pointer items-center gap-[2px] overflow-hidden rounded-md"
                onClick={seek}
                role="slider"
                aria-label={`Progression audio de ${item.name}`}
                aria-valuemin={0}
                aria-valuemax={duration || 0}
                aria-valuenow={current}
                tabIndex={0}
                onKeyDown={seekWithKeyboard}
              >
                {bars.map((height, index) => {
                  const barProgress = (index + 1) / bars.length;

                  const active =
                    barProgress <= progress &&
                    (playing || current > 0);

                  return (
                    <span
                      key={index}
                      className="block min-w-[2px] flex-1 rounded-full transition-colors duration-150"
                      style={{
                        height: `${Math.max(
                          14,
                          Math.round(height * 100)
                        )}%`,
                        backgroundColor: active
                          ? "#059669"
                          : "#D1DED8",
                      }}
                    />
                  );
                })}
              </div>

              {/* DURÉE */}
              <div className="mt-0.5 flex items-center justify-between text-[10px] font-medium tabular-nums text-slate-400">
                <span>{shownTime}</span>
                <span>
                  {duration ? formatTime(duration) : "--:--"}
                </span>
              </div>

            </div>
          </div>

          <audio
            ref={audioRef}
            src={item.audioUrl}
            preload="metadata"
          />
        </div>
      </div>

      {/* AGRANDISSEMENT DE LA PHOTO */}
      {photoOpen && item.photoUrl && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Photo de ${item.name}`}
          onClick={() => setPhotoOpen(false)}
        >
          <div
            className="relative w-full max-w-md animate-[fadeIn_0.2s_ease-out]"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="mb-3 flex items-center justify-between gap-4 text-white">

              <div className="min-w-0">
                <p className="truncate text-base font-semibold">
                  {item.name}
                </p>
                <p className="text-xs text-white/60">
                  Récitant
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPhotoOpen(false)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
                aria-label="Fermer la photo"
              >
                <X size={20} />
              </button>

            </div>

            <div className="overflow-hidden rounded-2xl bg-black shadow-2xl ring-1 ring-white/10">

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.photoUrl}
                alt={item.name}
                className="max-h-[75vh] w-full bg-black object-contain"
              />

            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function ZikrAudioList({
  items,
}: {
  items: ZikrAudioItem[];
}) {
  return (
    <div className="space-y-4">
      {items.map((item) => (
        <VoiceNote key={item.id} item={item} />
      ))}
    </div>
  );
}