import { getEnergyThreadReveal } from "./energy-thread-reveal";

export interface EnergyPoint { x: number; y: number }
export type EnergyThreadState = "empty" | "embedded" | "added" | "duplicate" | "broken";

export const ENERGY_THREAD_COLORS = {
    empty: { halo: "#454950", strand: "rgba(82,87,96,.38)", core: "#777d86", particle: "#8c929b" },
    embedded: { halo: "#efb94e", strand: "rgba(255,199,91,.65)", core: "#fff5c9", particle: "#fffbe3" },
    added: { halo: "#284d7c", strand: "rgba(52,96,154,.38)", core: "#6284ac", particle: "#7d9bbd" },
    duplicate: { halo: "#e14b51", strand: "rgba(255,88,98,.65)", core: "#ffd0d3", particle: "#ffe6e8" },
    broken: { halo: "#e14b51", strand: "rgba(255,88,98,.65)", core: "#ffd0d3", particle: "#ffe6e8" },
} as const satisfies Record<EnergyThreadState, { halo: string; strand: string; core: string; particle: string }>;

// Coordinates in the 1003 × 410 reference, spread to the right of the item.
const ENDPOINTS: readonly EnergyPoint[] = [
    { x: 535, y: 85 }, { x: 547, y: 141 }, { x: 565, y: 204 },
    { x: 576, y: 261 }, { x: 565, y: 319 }, { x: 548, y: 365 },
];
const DISTRIBUTIONS: readonly (readonly number[])[] = [
    [], [3], [1, 4], [0, 3, 5], [0, 2, 3, 5], [0, 1, 2, 4, 5], [0, 1, 2, 3, 4, 5],
];

export function getEnergyThreadEndpoints(slots: number): readonly EnergyPoint[] {
    const count = Number.isFinite(slots) ? Math.min(6, Math.max(0, Math.trunc(slots))) : 0;
    return DISTRIBUTIONS[count].map(index => ENDPOINTS[index]);
}

export const sampleEnergyThread = (origin: EnergyPoint, end: EnergyPoint, index: number, t: number, time: number): EnergyPoint => {
    const u = 1 - t, startY = origin.y + (index - 2.5) * 2;
    return {
        x: u ** 3 * origin.x + 3 * u * u * t * (origin.x + 73) + 3 * u * t * t * (end.x - 63) + t ** 3 * end.x,
        y: u ** 3 * startY + 3 * u * u * t * startY + 3 * u * t * t * end.y + t ** 3 * end.y
            + Math.sin(Math.PI * t) * Math.sin(t * 11 - time * 1.7 + index * 1.3) * 3.6,
    };
};

/** Transparent overlay; widths are CSS pixels, independent of canvas size/DPR. */
export function paintEnergyThreads(
    ctx: CanvasRenderingContext2D, width: number, height: number,
    slots: number, time: number, origin: EnergyPoint = { x: 374, y: 246 },
    states: readonly EnergyThreadState[] = [],
    revealElapsed = Infinity,
    hiddenSlots: readonly number[] = [],
) {
    ctx.clearRect(0, 0, width, height);
    const scaleX = width / 1003, scaleY = height / 410;
    getEnergyThreadEndpoints(slots).forEach((end, index) => {
        if (hiddenSlots.includes(index)) return;
        const reveal = getEnergyThreadReveal(index, revealElapsed);
        if (reveal.progress <= 0) return;
        const colors = ENERGY_THREAD_COLORS[states[index] ?? "embedded"];
        const sample = (t: number) => {
            const p = sampleEnergyThread(origin, end, index, t, time);
            return { x: p.x * scaleX, y: p.y * scaleY };
        };
        const trace = () => {
            ctx.beginPath();
            for (let n = 0; n <= 64; n++) {
                const p = sample(n / 64 * reveal.progress);
                if (n === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
            }
        };
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.globalCompositeOperation = "lighter";
        // Exactly 3 px for the filament; the diffuse halo isn't another strand.
        ctx.shadowColor = colors.halo;
        ctx.shadowBlur = 7;
        ctx.strokeStyle = colors.strand;
        ctx.lineWidth = 3;
        trace(); ctx.stroke();
        ctx.shadowBlur = 2;
        ctx.strokeStyle = colors.core;
        ctx.lineWidth = 1.2;
        trace(); ctx.stroke();
        for (let n = 0; n < 3; n++) {
            const t = (time * .19 + n / 3 + index * .071) % 1;
            if (t > reveal.progress) continue;
            const p = sample(t);
            ctx.globalAlpha = Math.sin(Math.PI * t) * .85;
            ctx.shadowColor = colors.core;
            ctx.shadowBlur = 5;
            ctx.fillStyle = colors.particle;
            ctx.beginPath(); ctx.arc(p.x, p.y, .7 + n * .1, 0, Math.PI * 2); ctx.fill();
        }
        if (!reveal.reached || reveal.flash > 0) {
            const tip = sample(reveal.progress);
            ctx.globalAlpha = reveal.reached ? reveal.flash * .8 : .9;
            ctx.shadowColor = colors.core;
            ctx.shadowBlur = reveal.reached ? 12 : 8;
            ctx.fillStyle = colors.core;
            ctx.beginPath();
            ctx.arc(tip.x, tip.y, reveal.reached ? 2 + reveal.flash * 2 : 1.7, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    });
}
