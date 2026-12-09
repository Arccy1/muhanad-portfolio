"use client";

import { Children, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import DeckBoard from "./DeckBoard";

const LOCK_MS = 1400; // one switch at a time: camera move + content swap
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

const side = (i: number) => (i % 2 === 0 ? 1 : -1); // even slides come from the right, odd from the left

function canScroll(el: HTMLElement | null | undefined, dir: number) {
  if (!el) return false;
  return dir > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 2 : el.scrollTop > 2;
}

/** Random glyphs that resolve left→right into the real text of every text node in `el`. */
function scramble(el: HTMLElement) {
  if (el.dataset.scrambling) return;
  el.dataset.scrambling = "1";
  const nodes: Text[] = [];
  const walk = (n: Node) => n.childNodes.forEach((c) => (c.nodeType === 3 ? nodes.push(c as Text) : walk(c)));
  walk(el);
  // shortcut: text captured at start, a language switch mid-scramble restores the old text until the next render
  const finals = nodes.map((n) => n.textContent ?? "");
  const total = finals.reduce((a, t) => a + t.length, 0);
  const t0 = performance.now();
  const frame = (now: number) => {
    const p = Math.min(1, (now - t0) / 1000);
    const solved = Math.floor(p * total);
    let k = 0;
    nodes.forEach((n, j) => {
      n.textContent = [...finals[j]]
        .map((ch) => (k++ < solved || ch === " " ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0]))
        .join("");
    });
    if (p < 1) requestAnimationFrame(frame);
    else delete el.dataset.scrambling;
  };
  requestAnimationFrame(frame);
}

/**
 * Home page as full-screen slides: each scroll / swipe / arrow key moves to the next slide,
 * content swaps sideways (alternating right / left) while a 3D board camera swings behind it.
 * A slide taller than the screen scrolls inside first and switches at its edge.
 */
export default function SectionDeck({ labels, children }: { labels: string[]; children: ReactNode }) {
  const slides = Children.toArray(children);
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [moving, setMoving] = useState(false);
  const [dotTop, setDotTop] = useState(0);
  const indexRef = useRef(0);
  const lockedUntil = useRef(0);
  const lastWheel = useRef(0);
  const lastInner = useRef(0);
  const slideEls = useRef<(HTMLDivElement | null)[]>([]);
  const scrollers = useRef<(HTMLDivElement | null)[]>([]);
  const pills = useRef<(HTMLButtonElement | null)[]>([]);
  const noiseRef = useRef<HTMLSpanElement>(null);

  const go = useCallback(
    (to: number) => {
      const from = indexRef.current;
      if (to === from || to < 0 || to >= count || performance.now() < lockedUntil.current) return;
      lockedUntil.current = performance.now() + LOCK_MS;
      indexRef.current = to;
      const sc = scrollers.current[to];
      if (sc) sc.scrollTop = to > from ? 0 : sc.scrollHeight; // arrive at the edge you came from
      setPrev(from);
      setIndex(to);
      setMoving(true);
    },
    [count],
  );

  // Page mode: no window scroll on the home page while the deck is mounted.
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("deck-mode");
    window.scrollTo(0, 0);
    return () => html.classList.remove("deck-mode");
  }, []);

  // After each switch: unlock, park the old slide, run the counter + title scramble.
  useEffect(() => {
    const pill = pills.current[index];
    if (pill) setDotTop(pill.offsetTop + pill.offsetHeight / 2 - 3.5);
    const done = setTimeout(() => { setPrev(null); setMoving(false); }, LOCK_MS);
    const titles = setTimeout(() => slideEls.current[index]?.querySelectorAll<HTMLElement>("h2").forEach(scramble), 450);
    const end = performance.now() + LOCK_MS;
    let tick: ReturnType<typeof setTimeout>;
    const noise = () => {
      if (noiseRef.current) noiseRef.current.textContent = "M" + Array.from({ length: 15 }, () => (Math.random() * 10) | 0).join("");
      if (performance.now() < end) tick = setTimeout(noise, 60);
    };
    noise();
    return () => { clearTimeout(done); clearTimeout(titles); clearTimeout(tick); };
  }, [index]);

  // Input: wheel, keys, touch swipes, and in-page #hash links.
  useEffect(() => {
    const active = () => scrollers.current[indexRef.current];

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 4 || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      const now = performance.now();
      const gap = now - lastWheel.current;
      lastWheel.current = now;
      if (now < lockedUntil.current) return;
      // trackpad inertia from the last switch: wait for a fresh gesture
      if (gap < 180 && now - lockedUntil.current < 1000) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      if (canScroll(active(), dir)) { lastInner.current = now; return; }
      if (now - lastInner.current < 350) { lastInner.current = now; return; } // just hit the edge
      go(indexRef.current + dir);
    };

    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (e.key === " " && t?.closest("button, a, summary, video")) return; // space still presses buttons
      const dir = ["ArrowDown", "PageDown", " "].includes(e.key) ? 1 : ["ArrowUp", "PageUp"].includes(e.key) ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      const sc = active();
      if (sc && canScroll(sc, dir)) sc.scrollBy({ top: dir * sc.clientHeight * 0.85, behavior: "smooth" });
      else go(indexRef.current + dir);
    };

    let startY: number | null = null, atTop = false, atBottom = false;
    const onTouchStart = (e: TouchEvent) => {
      startY = e.touches[0].clientY;
      atTop = !canScroll(active(), -1);
      atBottom = !canScroll(active(), 1);
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (startY === null) return;
      const dy = startY - e.changedTouches[0].clientY;
      startY = null;
      if (dy > 50 && atBottom) go(indexRef.current + 1);
      else if (dy < -50 && atTop) go(indexRef.current - 1);
    };

    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a) return;
      const url = new URL(a.href, location.href);
      if (!url.hash || url.pathname !== location.pathname) return;
      const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      const i = target ? slideEls.current.findIndex((s) => s?.contains(target)) : -1;
      if (i < 0) return;
      e.preventDefault();
      go(i);
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      document.removeEventListener("click", onClick, true);
    };
  }, [go]);

  return (
    <>
      <DeckBoard index={index} count={count} moving={moving} />

      {slides.map((child, i) => (
        <div
          key={i}
          ref={(el) => { slideEls.current[i] = el; }}
          className={`deck-slide${i === index ? " is-in" : i === prev ? " is-out" : ""}`}
          style={{ "--from": `${side(i) * 35}vw`, "--to": `${side(i) * 35}vw` } as CSSProperties}
          aria-hidden={i !== index}
        >
          <div ref={(el) => { scrollers.current[i] = el; }} className="deck-scroll">
            <div className="deck-inner">{child}</div>
          </div>
        </div>
      ))}

      <nav className="deck-pager" aria-label="Sections">
        <span className="deck-dot" style={{ top: dotTop }} />
        {labels.slice(0, count).map((label, i) => (
          <button
            key={label}
            ref={(el) => { pills.current[i] = el; }}
            type="button"
            onClick={() => go(i)}
            aria-label={`Go to ${label}`}
            aria-current={i === index ? "true" : undefined}
            className={`deck-pill${i === index ? " is-on" : ""}`}
          >
            {i === index ? label : String(i + 1).padStart(2, "0")}
          </button>
        ))}
      </nav>
      <span ref={noiseRef} aria-hidden className="deck-noise">M000000000000000</span>
    </>
  );
}
