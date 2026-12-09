"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { animate, AnimatePresence, motion, type AnimationPlaybackControls } from "framer-motion";

const LABELS: Record<string, string> = {
  "/": "Home",
  "/portfolio": "Portfolio",
  "/about": "About",
  "/services": "Services",
  "/showreel": "Showreel",
  "/contact": "Contact",
  "/cv": "CV",
  "/start": "Project",
};

function labelFor(path: string): string {
  if (LABELS[path]) return LABELS[path];
  if (path.startsWith("/portfolio/")) return "Project";
  return LABELS["/" + path.split("/")[1]] ?? "Page";
}

const FIRST_LOAD_S = 1.6; // intro count on the first visit
const NAV_MIN_MS = 650; // a page switch always shows the counter at least this long
const EASE: [number, number, number, number] = [0.65, 0, 0.35, 1];

/**
 * Full-screen loader (counter + framed progress bar + "Loading …"): plays once on the
 * first visit and again on every page switch, finishing when the new page has rendered.
 */
export default function PageLoader() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);
  const [label, setLabel] = useState(() => labelFor(pathname));
  const [progress, setProgress] = useState(0);
  const [dots, setDots] = useState(0);
  const anim = useRef<AnimationPlaybackControls | null>(null);
  const navStart = useRef(0);
  const pending = useRef<string | null>(null);
  const value = useRef(0);

  function run(to: number, duration: number, ease: typeof EASE | "easeOut", done?: () => void) {
    anim.current?.stop();
    anim.current = animate(value.current, to, {
      duration,
      ease,
      onUpdate: (v) => {
        value.current = v;
        setProgress(v);
      },
      onComplete: done,
    });
  }

  // First visit: count 0 → 100, then reveal the page.
  useEffect(() => {
    run(100, FIRST_LOAD_S, EASE, () => setVisible(false));
    // timer backup: animation frames can be throttled (low-power mode), the reveal must not be
    const t = setTimeout(() => setVisible(false), FIRST_LOAD_S * 1000 + 300);
    return () => {
      anim.current?.stop();
      clearTimeout(t);
    };
  }, []);

  // Blinking "…" while visible.
  useEffect(() => {
    if (!visible) return;
    const id = setInterval(() => setDots((d) => (d + 1) % 4), 400);
    return () => clearInterval(id);
  }, [visible]);

  // Internal link clicks start the loader before Next.js swaps the page.
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      if (url.pathname.startsWith("/admin") || url.pathname.startsWith("/api")) return;
      pending.current = url.pathname;
      navStart.current = performance.now();
      value.current = 0;
      setProgress(0);
      setLabel(labelFor(url.pathname));
      setVisible(true);
      run(85, 1.4, "easeOut");
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // New page rendered: finish the count, then fade out.
  useEffect(() => {
    if (!pending.current) return;
    pending.current = null;
    const wait = Math.max(0, NAV_MIN_MS - (performance.now() - navStart.current));
    const t = setTimeout(() => run(100, 0.35, EASE, () => setVisible(false)), wait);
    const backup = setTimeout(() => setVisible(false), wait + 650); // same reason as above
    return () => {
      clearTimeout(t);
      clearTimeout(backup);
    };
  }, [pathname]);

  // Safety net: never leave the site covered if a navigation is cancelled.
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => setVisible(false), 8000);
    return () => clearTimeout(t);
  }, [visible, label]);

  const pct = Math.round(progress);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="page-loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
          className="page-loader fixed inset-0 z-[300] flex flex-col items-center justify-center bg-ink"
          role="status"
          aria-live="polite"
          aria-label={`Loading ${label}`}
        >
          <p className="absolute left-6 top-6 text-[10px] uppercase tracking-[0.35em] text-zinc-500 sm:left-8 sm:top-8">
            Loading {label}
          </p>
          <p className="absolute bottom-6 right-6 text-[10px] uppercase tracking-[0.35em] text-zinc-500 sm:bottom-8 sm:right-8">
            © {new Date().getFullYear()}, Muhanad El-Mahdy
          </p>

          <div className="flex flex-col items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-brand-500/50 bg-brand-600/10 font-display text-xl text-brand-500 shadow-glow-sm">
              M
            </span>
            <span className="font-display text-base tracking-[0.2em] text-white">MUHANAD EL-MAHDY</span>
          </div>

          <div className="relative mt-9 h-7 w-[min(320px,78vw)] rounded-[4px] border border-brand-500 p-[3px] shadow-glow">
            <div className="h-full rounded-[2px] bg-white" style={{ width: `${pct}%` }} />
            {/* difference blend: white over the dark track, black over the white bar */}
            <span className="absolute inset-y-0 left-2.5 flex items-center text-[11px] font-semibold tabular-nums text-white mix-blend-difference">
              {pct}%
            </span>
          </div>

          <p className="mt-4 text-xs font-medium uppercase tracking-[0.3em] text-white">
            Loading {label}
            <span className="inline-block w-[2.2em] text-left">{".".repeat(dots)}</span>
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
