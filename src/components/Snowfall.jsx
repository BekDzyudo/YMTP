import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FaSnowflake } from "react-icons/fa";
import { useTranslation } from "../i18n/LanguageContext";
import { isLite } from "../utils/perfMode";
import { getNewYear } from "../utils/newYear";

// Bosh sahifadagi qor, ekran pastidagi qor uyumi (faqat mavsumda: utils/newYear.js) va uni yoqib-o'chiradigan tugma.
// Bitta canvas, zarralar sichqondan qochadi. Canvas bosishlarni to'smaydi.
const COOKIE = "snowEnabled";
const isSeason = getNewYear() !== null;

const FLEE_RADIUS = 140; // px: sichqondan shu masofagacha zarralar qochadi
const FLEE_FORCE = 2600; // px/s²
const FLEE_DAMPING = 2.5; // qochish tezligi qanchalik tez so'nadi

// 1920x950 ekran uchun zarralar soni, boshqa ekranlarda maydonga mos o'zgaradi
const BASE_AREA = 1920 * 950;
const KINDS = {
  bokeh: { count: 10, size: [34, 46], speed: [26, 42], alpha: [0.25, 0.45] },
  dot: { count: 230, size: [3, 10], speed: [40, 85], alpha: [0.6, 1] },
  flake: { count: 22, size: [16, 26], speed: [46, 88], alpha: [0.75, 1] },
};

// Ekran pastidagi qor uyumi: past holatdan boshlanib, asta-sekin qalinlashadi
const BANK_HEIGHT = 46; // px: to'liq qalinligi
const BANK_START = 0.35;
const BANK_GROW_SECONDS = 25;

const random = ([min, max]) => min + Math.random() * (max - min);

// Cookie: localStorage AuthContext.logout() da to'liq tozalanadi, tizimga kirmagan
// foydalanuvchida esa bu har yuklanishda bo'ladi — tanlov saqlanmay qolardi
const readEnabled = () => {
  const saved = document.cookie.match(new RegExp(`(?:^|; )${COOKIE}=(true|false)`));
  if (saved) return saved[1] === "true";
  return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
};

const saveEnabled = (value) => {
  document.cookie = `${COOKIE}=${value}; path=/; max-age=${60 * 24 * 3600}; SameSite=Lax`;
};

// Har bir tur bir marta chiziladi, keyin tayyor rasm sifatida ko'chiriladi.
// Ko'kish chet oq fonli sahifalarda ham qor ko'rinib turishi uchun.
function createSprite(draw) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.translate(32, 32);
  draw(ctx);
  return canvas;
}

function drawRadial(ctx, stops) {
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 32);
  stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
  ctx.fillStyle = gradient;
  ctx.fillRect(-32, -32, 64, 64);
}

function drawFlake(ctx) {
  const path = new Path2D();
  for (let i = 0; i < 6; i++) {
    const arm = new Path2D("M0 0V-27M0 -10L-6 -16M0 -10L6 -16M0 -18L-6 -24M0 -18L6 -24");
    path.addPath(arm, new DOMMatrix().rotate(i * 60));
  }
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(96, 146, 205, 0.75)";
  ctx.lineWidth = 6;
  ctx.stroke(path);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 3;
  ctx.stroke(path);
}

const createSprites = () => ({
  bokeh: createSprite((ctx) =>
    drawRadial(ctx, [
      [0, "rgba(225, 238, 255, 0.9)"],
      [0.55, "rgba(200, 222, 250, 0.6)"],
      [1, "rgba(180, 208, 245, 0)"],
    ])
  ),
  dot: createSprite((ctx) =>
    drawRadial(ctx, [
      [0, "#fff"],
      [0.55, "#fff"],
      [0.72, "rgba(120, 165, 218, 0.7)"],
      [1, "rgba(120, 165, 218, 0)"],
    ])
  ),
  flake: createSprite(drawFlake),
});

function createParticles(width, height) {
  const scale = Math.min((width * height) / BASE_AREA, 1.5);
  return Object.entries(KINDS).flatMap(([kind, { count, size, speed, alpha }]) =>
    Array.from({ length: Math.max(3, Math.round(count * scale)) }, () => ({
      kind,
      x: Math.random() * width,
      y: Math.random() * height,
      // Nuqtalarning ko'pi juda mayda, yiriklari kam
      size: kind === "dot" ? size[0] + Math.random() ** 2 * (size[1] - size[0]) : random(size),
      speed: random(speed),
      alpha: random(alpha),
      phase: Math.random() * Math.PI * 2,
      sway: random([6, 18]),
      angle: Math.random() * Math.PI,
      spin: random([-0.6, 0.6]),
      vx: 0, // sichqondan qochish tezligi
      vy: 0,
    }))
  );
}

// Uyumning to'lqinsimon usti. Nuqtalar ekran pastki chetidan yuqoriga hisoblanadi
function createBank(ctx, width) {
  const path = new Path2D();
  path.moveTo(0, BANK_HEIGHT * 2);
  for (let x = 0; x <= width + 8; x += 8) {
    const wave = Math.sin(x / 170) * 4 + Math.sin(x / 71 + 1.3) * 2.5 + Math.sin(x / 29 + 4) * 1;
    path.lineTo(x, 8 + wave);
  }
  path.lineTo(width + 8, BANK_HEIGHT * 2);
  path.closePath();
  const fill = ctx.createLinearGradient(0, 0, 0, BANK_HEIGHT);
  fill.addColorStop(0, "#fff");
  fill.addColorStop(0.35, "#f4f8ff");
  fill.addColorStop(1, "#c9dcf5");
  return { path, fill };
}

function drawBank(ctx, bank, dpr, height, elapsed, visible) {
  const t = Math.min(elapsed / BANK_GROW_SECONDS, 1);
  const grown = BANK_START + (1 - BANK_START) * (1 - (1 - t) ** 2);
  ctx.setTransform(dpr, 0, 0, dpr, 0, (height - BANK_HEIGHT * grown * visible + (1 - visible) * 8) * dpr);
  ctx.fillStyle = bank.fill;
  ctx.fill(bank.path);
  // Oq fonda ham uyum chegarasi bilinishi uchun
  ctx.strokeStyle = "rgba(120, 165, 218, 0.35)";
  ctx.lineWidth = 1;
  ctx.stroke(bank.path);
}

function moveParticle(p, dt, time, pointer, width, height) {
  if (pointer) {
    const dx = p.x - pointer.x;
    const dy = p.y - pointer.y;
    const distance = Math.hypot(dx, dy) || 1;
    if (distance < FLEE_RADIUS) {
      const push = FLEE_FORCE * (1 - distance / FLEE_RADIUS) * dt;
      p.vx += (dx / distance) * push;
      p.vy += (dy / distance) * push;
    }
  }
  const damping = Math.exp(-FLEE_DAMPING * dt);
  p.vx *= damping;
  p.vy *= damping;

  p.x += (Math.sin(time * 0.8 + p.phase) * p.sway + p.vx) * dt;
  p.y += (p.speed + p.vy) * dt;
  p.angle += p.spin * dt;

  // Pastga yetgan zarra tepadan qaytadi, yondan chiqqani narigi tomondan kiradi
  if (p.y > height + p.size) {
    p.y = -p.size;
    p.x = Math.random() * width;
    p.vx = p.vy = 0;
  }
  if (p.x < -p.size) p.x = width + p.size;
  else if (p.x > width + p.size) p.x = -p.size;
}

function SnowCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const sprites = createSprites();
    const dpr = Math.min(window.devicePixelRatio || 1, isLite ? 1.5 : 2);
    let width = 0;
    let height = 0;
    let particles = [];
    let bank = null;
    let elapsed = 0;
    let bankVisible = 1;
    let pointer = null;
    let last = null;
    let rafId;

    const resize = () => {
      const nextWidth = canvas.clientWidth;
      const nextHeight = canvas.clientHeight;
      // Telefonda manzil paneli yashirinsa faqat balandlik o'zgaradi — qor qayta boshlanmasin
      if (nextWidth !== width || !particles.length) {
        particles = createParticles(nextWidth, nextHeight);
      }
      width = nextWidth;
      bank = createBank(ctx, width);
      height = nextHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.imageSmoothingQuality = "high"; // o'lcham o'zgarganda canvas sozlamalari tiklanadi
    };

    const frame = (now) => {
      // Boshqa tabdan qaytganda zarralar sakrab ketmasligi uchun qadam cheklangan
      const dt = last === null ? 0 : Math.min((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        moveParticle(p, dt, now / 1000, pointer, width, height);
        const angle = p.kind === "flake" ? p.angle : 0;
        const cos = Math.cos(angle) * dpr;
        const sin = Math.sin(angle) * dpr;
        ctx.setTransform(cos, sin, -sin, cos, p.x * dpr, p.y * dpr);
        ctx.globalAlpha = p.alpha;
        ctx.drawImage(sprites[p.kind], -p.size / 2, -p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      drawBank(ctx, bank, dpr, height, elapsed, bankVisible);
      rafId = requestAnimationFrame(frame);
    };

    // Sahifa oxirida uyum pastga cho'kadi — footerning oxirgi qatorini yopmasin
    const onScroll = () => {
      const { scrollHeight, clientHeight } = document.documentElement;
      const remaining = scrollHeight - clientHeight - window.scrollY;
      bankVisible = Math.min(Math.max(remaining / 150, 0), 1);
    };

    const onPointer = (e) => {
      pointer = { x: e.clientX, y: e.clientY };
    };
    const clearPointer = () => {
      pointer = null;
    };
    // Sensorli ekranda barmoq ko'tarilgach qochish to'xtaydi
    const onPointerUp = (e) => {
      if (e.pointerType !== "mouse") clearPointer();
    };

    const observer = new ResizeObserver(resize);
    resize();
    observer.observe(canvas);
    rafId = requestAnimationFrame(frame);

    const root = document.documentElement;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", clearPointer);
    root.addEventListener("pointerleave", clearPointer);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", clearPointer);
      root.removeEventListener("pointerleave", clearPointer);
    };
  }, []);

  // z: header (30) ustida, modal va chat (50+) ostida
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full z-[35] pointer-events-none print:hidden"
    />
  );
}

function SnowControl() {
  const { t } = useTranslation();
  const [enabled, setEnabled] = useState(readEnabled);

  const toggle = () => {
    saveEnabled(!enabled);
    setEnabled(!enabled);
  };

  const label = t(enabled ? "snow.off" : "snow.on");

  return (
    <>
      {/* Portal: FAB konteynerining z-indexi qorni modal va chat ustiga chiqarib yubormasin */}
      {enabled && createPortal(<SnowCanvas />, document.body)}
      <button
        type="button"
        onClick={toggle}
        title={label}
        aria-label={label}
        aria-pressed={enabled}
        className={`flex items-center justify-center w-14 h-14 rounded-full shadow-2xl cursor-pointer transition-all duration-300 hover:scale-110 active:scale-95 print:hidden ${
          enabled
            ? "bg-gradient-to-br from-[#194882] to-info text-white"
            : "bg-slate-200 text-slate-500"
        }`}
      >
        <FaSnowflake
          className={`text-2xl transition-transform duration-500 ${enabled ? "rotate-180" : ""}`}
        />
      </button>
    </>
  );
}

export default function Snowfall() {
  return isSeason ? <SnowControl /> : null;
}
