import { sampleEnergyThread, type EnergyPoint } from "./energy-threads-renderer";
import { getStoneInsertionFrame, type StoneInsertionResult } from "./stone-insertion-timeline";

interface Spark { x: number; y: number; vx: number; vy: number; age: number; life: number; color: string; size: number }
export const createStoneInsertionVisuals = () => ({ sparks: [] as Spark[], spawn: 0, burst: false, sparkGlows: new Map<string, HTMLCanvasElement>() });
export const mixStoneColor = (a: string, b: string, t: number) => "#" + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");

// Small, bounded palette: render each particle's glow once instead of blurring
// up to 180 separate paths on every animation frame.
const SPARK_COLORS = Array.from({ length: 25 }, (_, index) => mixStoneColor("#ffe5a0", "#ffa1a5", index / 24));
const getSparkGlow = (ctx: CanvasRenderingContext2D, color: string, cache: Map<string, HTMLCanvasElement>) => {
    const cached = cache.get(color);
    if (cached) return cached;
    const canvas = ctx.canvas.ownerDocument.createElement("canvas");
    canvas.width = 24; canvas.height = 24;
    const glow = canvas.getContext("2d");
    if (!glow) return null;
    const gradient = glow.createRadialGradient(12, 12, 0, 12, 12, 12);
    gradient.addColorStop(0, color + "b0"); gradient.addColorStop(.25, color + "55"); gradient.addColorStop(1, color + "00");
    glow.fillStyle = gradient; glow.fillRect(0, 0, 24, 24);
    cache.set(color, canvas);
    return canvas;
};

export const paintStoneInsertion = (
    ctx: CanvasRenderingContext2D, width: number, height: number, origin: EnergyPoint, end: EnergyPoint,
    index: number, time: number, dt: number, receivedAt: number | null, result: StoneInsertionResult,
    visual: ReturnType<typeof createStoneInsertionVisuals>,
) => {
    const frame = getStoneInsertionFrame(time, receivedAt, result);
    const point = (t: number) => {
        const p = sampleEnergyThread(origin, end, index, t, time);
        return { x: p.x / 1003 * width, y: p.y / 410 * height };
    };
    const halo = mixStoneColor("#efb94e", "#e14b51", frame.heat);
    const core = mixStoneColor("#ffe5a0", "#ffa1a5", frame.heat);
    const spark = (p: EnergyPoint, count: number, burst = false) => {
        for (let n = 0; n < count; n++) {
            const angle = Math.random() * Math.PI * 2, speed = burst ? 28 + Math.random() * 82 : 8 + Math.random() * 24;
            visual.sparks.push({ ...p, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, life: .3 + Math.random() * .5, color: burst && result === "failure" ? "#fa8856" : SPARK_COLORS[Math.round(frame.heat * 24)], size: .6 + Math.random() * (burst ? 1.9 : .9) });
        }
        if (visual.sparks.length > 180) visual.sparks.splice(0, visual.sparks.length - 180);
    };
    ctx.clearRect(0, 0, width, height);
    ctx.save(); ctx.lineCap = "round"; ctx.globalCompositeOperation = "lighter";
    ctx.beginPath();
    for (let n = 0; n <= 90; n++) {
        const p = point(n / 90);
        if (n === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.shadowColor = halo; ctx.shadowBlur = 5; ctx.strokeStyle = halo; ctx.globalAlpha = .75; ctx.lineWidth = 3; ctx.stroke();
    ctx.shadowBlur = 2; ctx.strokeStyle = core; ctx.lineWidth = 1.2; ctx.stroke();
    const p = point(frame.progress);
    if (frame.moving) {
        p.x += Math.sin(time * 97) * frame.charge * 2.3;
        p.y += Math.sin(time * 131) * frame.charge * 1.8;
        const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 20);
        gradient.addColorStop(0, "#fff9dccc"); gradient.addColorStop(.2, halo + "99"); gradient.addColorStop(.55, halo + "35"); gradient.addColorStop(1, halo + "00");
        ctx.globalAlpha = 1; ctx.fillStyle = gradient; ctx.beginPath(); ctx.arc(p.x, p.y, 20, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 12; ctx.fillStyle = "#fff8db"; ctx.beginPath(); ctx.ellipse(p.x, p.y, 5.3, 3.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#fff7ce"; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(p.x - 8, p.y); ctx.lineTo(p.x + 8, p.y); ctx.moveTo(p.x, p.y - 6); ctx.lineTo(p.x, p.y + 6); ctx.stroke();
        visual.spawn += dt;
        const cadence = .022 - frame.charge * .008;
        while (visual.spawn >= cadence) { spark(p, 2 + Math.floor(frame.charge * 5)); visual.spawn -= cadence; }
    }
    if (frame.burst && !visual.burst) { visual.burst = true; spark(result === "success" ? point(0) : p, result === "success" ? 42 : 35, true); }
    if (frame.phase === "ending" && result === "success" && frame.ending >= .65) {
        const impact = point(0), alpha = Math.max(0, 1 - (frame.ending - .65) / .8);
        const glow = ctx.createRadialGradient(impact.x, impact.y, 0, impact.x, impact.y, 33);
        glow.addColorStop(0, "#fff4c8bb"); glow.addColorStop(.3, "#efb94e66"); glow.addColorStop(1, "#efb94e00");
        ctx.globalAlpha = alpha; ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(impact.x, impact.y, 33, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
    let alive = 0;
    for (const s of visual.sparks) {
        s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 35 * dt;
        if (s.age >= s.life) continue;
        visual.sparks[alive++] = s;
        ctx.globalAlpha = (1 - s.age / s.life) ** 2;
        const glow = getSparkGlow(ctx, s.color, visual.sparkGlows);
        if (glow) {
            const size = 8 + s.size * 3;
            ctx.drawImage(glow, s.x - size / 2, s.y - size / 2, size, size);
        }
        ctx.strokeStyle = s.color; ctx.lineWidth = s.size;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * .035, s.y - s.vy * .035); ctx.stroke();
    }
    visual.sparks.length = alive;
    ctx.restore();
    return frame.complete;
};
