"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Volume2, VolumeX, LoaderCircle } from "lucide-react";

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

type Props = {
  src: string;
  title: string;
  subtitle?: string;
  defaultPlaybackRate?: number;
};

export function AudioPlayer({ src, title, subtitle, defaultPlaybackRate = 1 }: Props) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(defaultPlaybackRate);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  async function loadAudioIfNeeded() {
    const audio = audioRef.current;
    if (!audio) return false;
    if (audio.dataset.loaded === "true") return true;

    const res = await fetch(src, { cache: "no-store" });
    if (!res.ok) {
      let message = "Impossible de charger l'audio.";
      try {
        const data = (await res.json()) as { error?: string };
        if (data?.error) message = data.error;
      } catch {
        // ignore json parse error
      }
      throw new Error(message);
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    objectUrlRef.current = url;
    audio.src = url;
    audio.load();
    audio.dataset.loaded = "true";
    return true;
  }

  async function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;
    setError(null);

    if (isPlaying) {
      audio.pause();
      return;
    }

    try {
      setIsLoading(true);
      await loadAudioIfNeeded();
      await audio.play();
    } catch (e) {
      const message =
        e instanceof Error && e.message
          ? e.message
          : "Impossible de lire l'audio pour le moment. Vérifiez la configuration audio puis réessayez.";
      setError(message);
      setIsPlaying(false);
    } finally {
      setIsLoading(false);
    }
  }

  function handleSeek(value: number) {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = value;
    setCurrentTime(value);
  }

  function restart() {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    setCurrentTime(0);
  }

  return (
    <div className="rounded-2xl border border-[#DCE7E1] bg-white p-5 shadow-sm sm:p-6">
      <audio
        ref={audioRef}
        preload="none"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsLoading(true)}
        onCanPlay={() => setIsLoading(false)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onError={() => {
          setIsLoading(false);
          setIsPlaying(false);
          if (audioRef.current?.src) {
            setError("L'audio n'a pas pu être lu. Réessayez dans un instant.");
          }
        }}
      />

      <div className="flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[2px] text-[#059669]">Lecture audio</p>
            <h3 className="mt-2 text-lg font-bold text-[#17211D]">{title}</h3>
            {subtitle && <p className="mt-1 text-sm text-[#64748B]">{subtitle}</p>}
          </div>
          <div className="hidden sm:flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#166534] ring-1 ring-emerald-100">
            <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
            Audio
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            {error}
          </div>
        )}

        <div className="space-y-2">
          <div className="relative">
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={Math.min(currentTime, duration || 0)}
              onChange={(e) => handleSeek(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[#E5EBE7] accent-[#064E3B]"
              aria-label="Progression de la lecture"
              disabled={!duration}
            />
          </div>
          <div className="flex items-center justify-between text-xs tabular-nums text-[#64748B]">
            <span>{formatTime(currentTime)}</span>
            <span>{duration ? formatTime(duration) : "--:--"}</span>
          </div>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#064E3B] text-white shadow-lg shadow-emerald-900/10 transition hover:bg-[#059669] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064E3B]"
              aria-label={isPlaying ? "Mettre en pause" : "Lire l'audio"}
            >
              {isLoading ? (
                <LoaderCircle size={20} className="animate-spin" aria-hidden="true" />
              ) : isPlaying ? (
                <Pause size={20} aria-hidden="true" />
              ) : (
                <Play size={20} className="ml-0.5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={restart}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE7E1] text-[#52625C] transition hover:bg-[#F5F7F5] hover:text-[#064E3B]"
              aria-label="Revenir au début"
            >
              <RotateCcw size={18} aria-hidden="true" />
            </button>
            <p className="ml-2 text-sm text-[#64748B]">
              {isLoading && !isPlaying ? "Préparation de l'audio..." : isPlaying ? "Lecture en cours" : "Prêt à écouter"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-[#52625C]">
              <span className="sr-only">Vitesse</span>
              <select
                value={playbackRate}
                onChange={(e) => setPlaybackRate(Number(e.target.value))}
                className="rounded-lg border border-[#DCE7E1] bg-white px-2.5 py-2 text-sm text-[#17211D] outline-none focus:border-[#059669]"
                aria-label="Vitesse de lecture"
              >
                <option value={0.75}>0,75×</option>
                <option value={1}>1×</option>
                <option value={1.25}>1,25×</option>
                <option value={1.5}>1,5×</option>
              </select>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = !muted;
                  setMuted(next);
                  if (audioRef.current) audioRef.current.muted = next;
                }}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE7E1] text-[#52625C] transition hover:bg-[#F5F7F5] hover:text-[#064E3B]"
                aria-label={muted ? "Réactiver le son" : "Couper le son"}
                aria-pressed={muted}
              >
                {muted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setVolume(v);
                  setMuted(v === 0);
                  if (audioRef.current) {
                    audioRef.current.volume = v;
                    audioRef.current.muted = v === 0;
                  }
                }}
                className="h-2 w-24 cursor-pointer appearance-none rounded-full bg-[#E5EBE7] accent-[#064E3B]"
                aria-label="Volume"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
