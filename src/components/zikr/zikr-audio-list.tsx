"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, X } from "lucide-react";

export type ZikrAudioItem = {
  id: string;
  name: string;
  audioUrl: string;
  photoUrl: string | null;
};

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function initials(name: string) {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "Z"
  );
}

function seededBars(seed: string, count = 42) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return Array.from({ length: count }, (_, i) => {
    h = (h * 1664525 + 1013904223 + i) >>> 0;
    const v = 20 + (h % 75);
    return v / 100;
  });
}

function VoiceNote({ item }: { item: ZikrAudioItem }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [photoOpen, setPhotoOpen] = useState(false);
  const bars = useMemo(() => seededBars(item.id), [item.id]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = 1;
    audio.defaultPlaybackRate = 1;

    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onTime = () => setCurrent(audio.currentTime || 0);
    const onMeta = () => {
      const d = audio.duration;
      setDuration(Number.isFinite(d) && d > 0 ? d : 0);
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
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPhotoOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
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
      // ignore
    }
  }

  function seek(e: React.MouseEvent<HTMLDivElement>) {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    audio.currentTime = ratio * duration;
    setCurrent(audio.currentTime);
  }

  const progress = duration > 0 ? current / duration : 0;
  const shownTime = playing || current > 0 ? formatTime(current) : formatTime(duration);

  return (
    <div className="flex items-end gap-2.5 sm:gap-3">
      <div className="relative shrink-0 self-end">
        {item.photoUrl ? (
          <button
            type="button"
            onClick={() => setPhotoOpen(true)}
            className="block h-11 w-11 overflow-hidden rounded-full bg-[#064E3B] ring-2 ring-white shadow-sm transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064E3B] sm:h-12 sm:w-12"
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
          <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-[#064E3B] text-sm font-bold text-white ring-2 ring-white shadow-sm sm:h-12 sm:w-12">
            {initials(item.name)}
          </div>
        )}
        <span className="pointer-events-none absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#00A884] text-white ring-2 ring-[#F8FAF8]">
          <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor" aria-hidden="true">
            <path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z" />
          </svg>
        </span>
      </div>

      <div className="min-w-0 max-w-[620px] flex-1">
        <div className="rounded-2xl rounded-bl-md bg-[#DCF8C6] px-3 py-2.5 shadow-[0_1px_0.5px_rgba(11,20,26,0.13)] sm:px-4 sm:py-3">
          <p className="mb-2 truncate pr-4 text-[13px] font-semibold text-[#075E54]">{item.name}</p>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggle}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#667781] transition hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#075E54]"
              aria-label={playing ? `Mettre en pause ${item.name}` : `Lire ${item.name}`}
            >
              {playing ? (
                <Pause size={26} fill="currentColor" aria-hidden="true" />
              ) : (
                <Play size={26} fill="currentColor" className="ml-0.5" aria-hidden="true" />
              )}
            </button>

            <div className="min-w-0 flex-1">
              <div
                className="flex h-9 cursor-pointer items-center gap-[2px]"
                onClick={seek}
                role="slider"
                aria-label="Progression audio"
                aria-valuemin={0}
                aria-valuemax={duration || 0}
                aria-valuenow={current}
                tabIndex={0}
                onKeyDown={(e) => {
                  const audio = audioRef.current;
                  if (!audio || !duration) return;
                  if (e.key === "ArrowRight") audio.currentTime = Math.min(duration, audio.currentTime + 5);
                  if (e.key === "ArrowLeft") audio.currentTime = Math.max(0, audio.currentTime - 5);
                }}
              >
                {bars.map((h, i) => {
                  const barProgress = (i + 1) / bars.length;
                  const active = barProgress <= progress && (playing || current > 0);
                  return (
                    <span
                      key={i}
                      className="block w-[3px] shrink-0 rounded-full"
                      style={{
                        height: `${Math.max(14, Math.round(h * 100))}%`,
                        backgroundColor: active ? "#34B7F1" : "#9FB3A8",
                      }}
                    />
                  );
                })}
              </div>
              <div className="mt-1 flex items-center justify-between gap-3 text-[11px] tabular-nums text-[#667781]">
                <span>{shownTime}</span>
                <span>{duration ? formatTime(duration) : "--:--"}</span>
              </div>
            </div>
          </div>

          <audio ref={audioRef} src={item.audioUrl} preload="metadata" />
        </div>
      </div>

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
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-4 text-white">
              <div className="min-w-0">
                <p className="truncate text-base font-semibold">{item.name}</p>
                <p className="text-sm text-white/70">Zakir</p>
              </div>
              <button
                type="button"
                onClick={() => setPhotoOpen(false)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                aria-label="Fermer la photo"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <div className="overflow-hidden rounded-2xl bg-[#111] shadow-2xl ring-1 ring-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.photoUrl}
                alt={item.name}
                className="max-h-[75vh] w-full object-contain bg-black"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ZikrAudioList({ items }: { items: ZikrAudioItem[] }) {
  return (
    <div className="space-y-5">
      {items.map((item) => (
        <VoiceNote key={item.id} item={item} />
      ))}
    </div>
  );
}
