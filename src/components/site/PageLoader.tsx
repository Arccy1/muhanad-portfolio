"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { animate, AnimatePresence, motion } from "framer-motion";
import IntroReel from "./IntroReel";

const DURATION_S = 2.6;
const EASE: [number, number, number, number] = [0.65, 0, 0.35, 1];

/**
 * Full-screen loader (name + framed progress bar + "Loading Portfolio…").
 * Plays once when the site is first opened; page switches never show it. Then the showreel
 * opens full screen (if one is set); when it closes, html.site-ready starts the "start" entrance.
 */
export default function PageLoader({ reelSrc }: { reelSrc?: string }) {
  const [visible, setVisible] = useState(true);
  const [reel, setReel] = useState(false);
  const ready = useCallback(() => {
    setReel(false);
    document.documentElement.classList.add("site-ready");
  }, []);
  const finished = useRef(false); // animation end and the timer backup both call finish
  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    setVisible(false);
    if (reelSrc) setReel(true);
    else ready();
  }, [reelSrc, ready]);
  const [progress, setProgress] = useState(0);
  const [dots, setDots] = useState(0);

  useEffect(() => {
    const anim = animate(0, 100, {
      duration: DURATION_S,
      ease: EASE,
      onUpdate: setProgress,
      onComplete: finish,
    });
    // timer backup: animation frames can be throttled (background tab, low-power mode)
    const t = setTimeout(finish, DURATION_S * 1000 + 400);
    const id = setInterval(() => setDots((d) => (d + 1) % 4), 400);
    return () => {
      anim.stop();
      clearTimeout(t);
      clearInterval(id);
    };
  }, [finish]);

  const pct = Math.round(progress);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="page-loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
          className="page-loader fixed inset-0 z-[300] flex flex-col items-center justify-center gap-6 bg-ink"
          role="status"
          aria-live="polite"
          aria-label="Loading portfolio"
        >
          <p className="absolute left-6 top-6 text-xs uppercase tracking-[0.14em] text-zinc-500 sm:left-8 sm:top-7">
            Loading Portfolio
          </p>
          <p className="absolute bottom-6 right-6 text-xs uppercase tracking-[0.14em] text-zinc-500 sm:bottom-7 sm:right-8">
            © {new Date().getFullYear()}, Muhanad El-Mahdy
          </p>

          <span className="font-display text-[clamp(22px,2.4vw,34px)] tracking-[0.12em] text-white">MUHANAD EL-MAHDY</span>

          <div className="relative h-[34px] w-[min(420px,70vw)] border border-brand-500 p-1 shadow-[0_0_24px_rgba(59,130,246,0.45)]">
            <div className="h-full bg-white" style={{ width: `${pct}%` }} />
            {/* difference blend: white over the dark track, black over the white bar */}
            <span className="absolute inset-0 grid place-items-center font-display text-sm tabular-nums text-white mix-blend-difference">
              {pct}%
            </span>
          </div>

          <p className="min-w-[240px] text-center text-sm uppercase tracking-[0.14em] text-brand-300">
            Loading Portfolio
            <span className="inline-block w-[2.2em] text-left">{".".repeat(dots)}</span>
          </p>
        </motion.div>
      )}
      {reel && reelSrc && <IntroReel key="intro-reel" src={reelSrc} onClose={ready} />}
    </AnimatePresence>
  );
}
