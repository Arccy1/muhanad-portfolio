"use client";

import { useEffect, useRef } from "react";

// Camera per slide: the board tilts like a 3D scene and pans sideways so the chip sits
// opposite the content (content enters from the right on even slides, from the left on odd).
const CAMERA = [
  "translate3d(-26vw, 0, 0) rotateX(58deg) rotateZ(-38deg)",
  "translate3d(24vw, 2vh, 120px) rotateX(56deg) rotateZ(38deg)",
  "translate3d(-24vw, -2vh, 60px) rotateX(60deg) rotateZ(-20deg)",
  "translate3d(26vw, 0, 160px) rotateX(54deg) rotateZ(24deg)",
];
const LAST = "translate3d(0, 22vh, -120px) rotateX(64deg) rotateZ(-45deg)";

const SIZE = 2400;
const C = SIZE / 2;
type Pts = [number, number][];

/** Paints the circuit traces once into the canvas and returns the lit paths for the pulses. */
function paintBoard(ctx: CanvasRenderingContext2D): Pts[] {
  const dim: Pts[] = [], lit: Pts[] = [], faint: Pts[] = [], pads: [number, number][] = [];
  const sides = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  for (const [dx, dy] of sides) {
    for (let k = 0; k < 13; k++) {
      const off = (k - 6) * 20;
      let x = C + dx * 150 + (dy ? off : 0), y = C + dy * 150 + (dx ? off : 0);
      const pts: Pts = [[x, y]];
      let len = 60 + Math.random() * 80;
      x += dx * len; y += dy * len; pts.push([x, y]);
      const bend = Math.random() > 0.5 ? 1 : -1, diag = 80 + Math.random() * 200;
      x += dx * diag + (dy ? bend * diag : 0); y += dy * diag + (dx ? bend * diag : 0); pts.push([x, y]);
      len = 200 + Math.random() * 600;
      x += dx * len; y += dy * len; pts.push([x, y]);
      (Math.random() > 0.55 ? lit : dim).push(pts);
      pads.push([x, y]);
    }
  }
  for (let i = 0; i < 40; i++) {
    let x = Math.random() * SIZE, y = Math.random() * SIZE;
    const pts: Pts = [[x, y]];
    for (let s = 0; s < 3; s++) {
      if (Math.random() > 0.5) x += (Math.random() - 0.5) * 600;
      else y += (Math.random() - 0.5) * 600;
      pts.push([x, y]);
    }
    faint.push(pts);
  }
  const stroke = (list: Pts[], color: string, width: number, blur = 0, glow = "transparent") => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.shadowBlur = blur; ctx.shadowColor = glow;
    for (const pts of list) {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
  };
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  ctx.globalAlpha = 0.45; stroke(faint, "#1e3a8a", 3);
  ctx.globalAlpha = 1; stroke(dim, "#1e3a8a", 3);
  stroke(lit, "#3B82F6", 3.5, 26, "rgba(59,130,246,.7)"); // wide soft glow
  stroke(lit, "#60a5fa", 3, 8, "#3B82F6"); // tight bright core
  ctx.shadowBlur = 0; ctx.fillStyle = "#0b1530"; ctx.strokeStyle = "#1e40af"; ctx.lineWidth = 2;
  for (const [x, y] of pads) { ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  return lit;
}

function pixelTexture(): string {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d");
  if (!x) return "none";
  const cols = ["#1d4ed8", "#2563eb", "#3b82f6", "#60a5fa", "#93c5fd", "#dbeafe", "#ffffff", "#1e40af"];
  for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
    x.fillStyle = cols[(Math.random() * cols.length) | 0];
    x.fillRect(i * 4, j * 4, 4, 4);
  }
  return `url(${c.toDataURL()})`;
}

/** Fixed 3D circuit board with a glowing chip; the "camera" moves to a new spot per slide. */
export default function DeckBoard({ index, count, moving }: { index: number; count: number; moving: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pulsesRef = useRef<SVGGElement>(null);
  const chipRef = useRef<HTMLDivElement>(null);

  // Random layout is drawn on the client only (no hydration mismatch), once.
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const lit = paintBoard(ctx);
    const ns = "http://www.w3.org/2000/svg";
    for (const pts of lit) {
      if (Math.random() < 0.4) continue;
      const d = "M" + pts.map((p) => p.join(" ")).join(" L");
      const delay = `${(-Math.random() * 3.2).toFixed(2)}s`;
      for (const cls of ["deck-pulse deck-pulse--halo", "deck-pulse"]) {
        const path = document.createElementNS(ns, "path");
        path.setAttribute("class", cls);
        path.setAttribute("d", d);
        path.style.animationDelay = delay;
        pulsesRef.current?.appendChild(path);
      }
    }
    chipRef.current?.style.setProperty("--pix", pixelTexture());
  }, []);

  const camera = index === count - 1 ? LAST : CAMERA[index % CAMERA.length];

  return (
    <div aria-hidden className={`deck-scene${moving ? " is-moving" : ""}`}>
      <div className="deck-board" style={{ transform: camera, opacity: index === 0 ? 1 : 0.55 }}>
        <div className="deck-floor-glow" />
        <canvas ref={canvasRef} width={SIZE} height={SIZE} />
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`}>
          <g ref={pulsesRef} />
        </svg>
        <div ref={chipRef} className="deck-chip">
          <div className="deck-face deck-top" />
          <div className="deck-face deck-side deck-s1" />
          <div className="deck-face deck-side deck-s2" />
          <div className="deck-face deck-side deck-s3" />
          <div className="deck-face deck-side deck-s4" />
        </div>
      </div>
      <div className="deck-vignette" />
    </div>
  );
}
