import type { EnergyPoint } from "./energy-threads-renderer";
import { mixStoneColor } from "./stone-insertion-renderer";
import type { StoneInsertionResult } from "./stone-insertion-timeline";

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => value * value * (3 - 2 * value);
export const getStoneExtractionFrame = (time: number, receivedAt: number | null, result: StoneInsertionResult) => {
    const releaseAt = receivedAt === null ? Infinity : Math.max(1.05, receivedAt) + .75;
    const ending = Math.max(0, time - releaseAt);
    return {
        rise: smooth(clamp(time / 1.05)),
        charge: receivedAt === null ? 0 : clamp((time - Math.max(1.05, receivedAt)) / .75),
        ending,
        released: time >= releaseAt,
        complete: result !== "pending" && time >= releaseAt && ending >= (result === "success" ? 1.9 : 1.1),
    };
};

interface Spark { x: number; y: number; vx: number; vy: number; age: number; life: number; color: string; size: number }
interface IncomingSpark { angle: number; radius: number; age: number; life: number; spin: number }
export const createStoneExtractionVisuals = () => ({ sparks: [] as Spark[], incoming: [] as IncomingSpark[], spawn: 0, incomingSpawn: 0, burst: false });

export const paintStoneExtraction = (
    ctx: CanvasRenderingContext2D, width: number, height: number, origin: EnergyPoint,
    time: number, dt: number, receivedAt: number | null, result: StoneInsertionResult,
    visual: ReturnType<typeof createStoneExtractionVisuals>, image: HTMLImageElement | null,
) => {
    const frame = getStoneExtractionFrame(time, receivedAt, result);
    const start = { x: origin.x / 1003 * width, y: origin.y / 410 * height };
    const top = { x: start.x, y: Math.max(24, origin.y - 127) / 410 * height };
    const p = { x: start.x + Math.sin(frame.rise * Math.PI) * 3, y: start.y + (top.y - start.y) * frame.rise };
    if (time >= 1.05 && !frame.released) {
        p.x = top.x + Math.sin(time * 97) * frame.charge * 2.3;
        p.y = top.y + Math.sin(time * 3.5) * 1.5 + Math.sin(time * 131) * frame.charge * 1.8;
    }
    const halo = mixStoneColor("#efb94e", "#e14b51", time < 1.05 ? 0 : (.5 + .5 * Math.cos(time * Math.PI)) * .35);
    const spark = (point: EnergyPoint, count: number, burst = false) => {
        for (let n = 0; n < count; n++) {
            const angle = Math.random() * Math.PI * 2, speed = burst ? 28 + Math.random() * 82 : 8 + Math.random() * 24;
            visual.sparks.push({ ...point, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, life: .3 + Math.random() * .5, color: burst && result === "failure" ? "#fa8856" : "#ffe5a0", size: .6 + Math.random() * (burst ? 1.9 : .9) });
        }
        if (visual.sparks.length > 180) visual.sparks.splice(0, visual.sparks.length - 180);
    };
    const orb = (point: EnergyPoint, color: string, alpha = 1, scale = 1) => {
        const radius = 20 * scale, gradient = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius);
        gradient.addColorStop(0, "#fff9dccc"); gradient.addColorStop(.2, color + "99"); gradient.addColorStop(.55, color + "35"); gradient.addColorStop(1, color + "00");
        ctx.globalAlpha = alpha; ctx.fillStyle = gradient; ctx.beginPath(); ctx.arc(point.x, point.y, radius, 0, Math.PI * 2); ctx.fill();
        ctx.shadowColor = color; ctx.shadowBlur = 12; ctx.fillStyle = "#fff8db"; ctx.beginPath(); ctx.ellipse(point.x, point.y, 5.3 * scale, 3.5 * scale, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#fff7ce"; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(point.x - 8 * scale, point.y); ctx.lineTo(point.x + 8 * scale, point.y); ctx.moveTo(point.x, point.y - 6 * scale); ctx.lineTo(point.x, point.y + 6 * scale); ctx.stroke();
    };
    ctx.clearRect(0, 0, width, height);
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
    if (!frame.released) {
        orb(p, halo, 1, 1 + frame.charge * .22);
        visual.spawn += dt;
        while (visual.spawn >= .025) { spark(p, time < 1.05 ? 2 : 1 + Math.floor(frame.charge * 3)); visual.spawn -= .025; }
        if (time >= 1.05) {
            visual.incomingSpawn += dt;
            const cadence = .07 - frame.charge * .025;
            while (visual.incomingSpawn >= cadence) {
                visual.incomingSpawn -= cadence;
                visual.incoming.push({ angle: Math.random() * Math.PI * 2, radius: 28 + Math.random() * 36, age: 0, life: .4 + Math.random() * .4, spin: (Math.random() - .5) * 1.6 });
            }
        }
    } else {
        visual.incoming = [];
        if (!visual.burst) { visual.burst = true; spark(top, result === "success" ? 42 : 35, true); }
        if (result === "success") {
            if (frame.ending < .3) orb(top, "#efb94e", (1 - frame.ending / .3) * .6, 1.3);
            if (frame.ending < .8) {
                visual.spawn += dt;
                while (visual.spawn >= .045) { spark(top, 2); visual.spawn -= .045; }
            }
        } else if (frame.ending < .24) orb(top, "#ef6650", 1 - frame.ending / .24);
    }
    visual.incoming = visual.incoming.filter(s => s.age < s.life);
    for (const s of visual.incoming) {
        s.age += dt; const u = clamp(s.age / s.life), r = s.radius * (1 - smooth(u)), angle = s.angle + s.spin * u;
        const x = top.x + Math.cos(angle) * r, y = top.y + Math.sin(angle) * r;
        ctx.globalAlpha = Math.sin(Math.PI * u) * .95; ctx.strokeStyle = "#ffe5a0"; ctx.shadowColor = "#efb94e"; ctx.shadowBlur = 5; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(angle) * 4, y + Math.sin(angle) * 4); ctx.stroke();
    }
    visual.sparks = visual.sparks.filter(s => s.age < s.life);
    for (const s of visual.sparks) {
        s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 35 * dt;
        ctx.globalAlpha = Math.max(0, 1 - s.age / s.life) ** 2; ctx.strokeStyle = s.color; ctx.shadowColor = s.color; ctx.shadowBlur = 4; ctx.lineWidth = s.size;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * .035, s.y - s.vy * .035); ctx.stroke();
    }
    ctx.restore();
    if (frame.released && result === "success" && image?.complete && image.naturalWidth) {
        ctx.save();
        ctx.globalAlpha = clamp(frame.ending / .2) * clamp((1.9 - frame.ending) / .5);
        const size = Math.max(24, width * .045) * (.65 + .35 * smooth(clamp(frame.ending / .22)));
        const scale = size / Math.max(image.naturalWidth, image.naturalHeight);
        const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
        ctx.shadowColor = "#ffda78"; ctx.shadowBlur = 8; ctx.drawImage(image, top.x - w / 2, top.y - h / 2, w, h); ctx.restore();
    }
    return frame.complete;
};
