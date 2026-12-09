"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Volume2, VolumeX, X } from "lucide-react";
import { asset } from "@/lib/utils";

function youtubeId(src: string) {
  return src.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/i)?.[1];
}

/**
 * Full-screen showreel shown right after the first-open loader. Starts muted (browsers only
 * allow autoplay without sound), with a sound toggle; closes on X, Esc or when the reel ends.
 */
export default function IntroReel({ src, onClose }: { src: string; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const url = asset(src);
  const yt = youtubeId(url);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function toggleSound() {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (!v.muted) void v.play();
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6, ease: "easeInOut" }}
      className="fixed inset-0 z-[250] flex items-center justify-center bg-ink/95 p-4 sm:p-10"
      role="dialog"
      aria-modal="true"
      aria-label="Showreel"
    >
      <div className="relative aspect-video w-full max-w-6xl overflow-hidden rounded-2xl border border-white/10 bg-black shadow-[0_0_60px_rgba(59,130,246,0.35)]">
        {yt ? (
          <iframe
            className="h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&mute=1&rel=0&playsinline=1`}
            title="Showreel"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : (
          <video
            ref={videoRef}
            className="h-full w-full object-contain"
            src={url}
            autoPlay
            muted
            playsInline
            controls
            onEnded={onClose}
            onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
          />
        )}
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Close showreel"
        className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-ink/70 text-white transition-colors hover:border-brand-500 hover:text-brand-300 sm:right-8 sm:top-8"
      >
        <X size={20} />
      </button>

      {!yt && (
        <button
          type="button"
          onClick={toggleSound}
          className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-brand-500 px-5 py-3 text-sm font-medium uppercase tracking-[0.08em] text-white shadow-[0_0_24px_rgba(59,130,246,0.5)] transition-colors hover:bg-brand-600 sm:bottom-8"
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          {muted ? "Sound on" : "Sound off"}
        </button>
      )}
    </motion.div>
  );
}
