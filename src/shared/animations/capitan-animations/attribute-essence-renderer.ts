import type { AttributesRefKeys } from "netim2-shared";

export type AttributeEssenceValues = Readonly<Record<AttributesRefKeys, number>>;
export const ATTRIBUTE_ESSENCES = [
    { stat: "VIT", name: "Vitalidad", color: "#fb7185" },
    { stat: "STR", name: "Fuerza", color: "#a78bfa" },
    { stat: "INT", name: "Inteligencia", color: "#e879f9" },
    { stat: "DEX", name: "Destreza", color: "#34d399" },
] as const;

/** La comparación usa los mismos valores totales que los círculos del Perfil. */
export const getAttributeEssenceWidths = (values: AttributeEssenceValues): Record<AttributesRefKeys, number> => {
    const totals = ATTRIBUTE_ESSENCES.map(({ stat }) => Number.isFinite(values[stat]) ? Math.max(0, values[stat]) : 0);
    const min = Math.min(...totals), max = Math.max(...totals);
    return Object.fromEntries(ATTRIBUTE_ESSENCES.map(({ stat }, index) => [stat,
        max === min ? (max === 0 ? 7 : 14.5) : 7 + (totals[index] - min) / (max - min) * 15,
    ])) as Record<AttributesRefKeys, number>;
};

/** Curva ascendente desde el centro de la medalla hacia cada círculo. */
export const sampleAttributeEssence = (index: number, t: number, time: number) => {
    const x = (index + .5) / 4, u = 1 - t;
    const wave = Math.sin(Math.PI * t) * Math.sin(t * 12 - time * 1.8 + index * 1.7) * .006;
    return {
        x: u ** 3 * .5 + 3 * u * u * t * (.5 + (x - .5) * .12) + 3 * u * t * t * x + t ** 3 * x + wave,
        y: u ** 3 * .78 + 3 * u * u * t * .56 + 3 * u * t * t * .49 + t ** 3 * .25,
    };
};

const noise = (seed: number) => { const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return value - Math.floor(value); };

export const paintAttributeEssences = (ctx: CanvasRenderingContext2D, width: number, height: number, values: AttributeEssenceValues, time: number, highlightedStat: AttributesRefKeys | null = null) => {
    ctx.clearRect(0, 0, width, height);
    const widths = getAttributeEssenceWidths(values);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ATTRIBUTE_ESSENCES.forEach(({ stat, color }, index) => {
        const thickness = widths[stat];
        const brightness = highlightedStat === stat ? 1.6 : 1;
        const point = (t: number) => {
            const p = sampleAttributeEssence(index, Math.max(0, Math.min(1, t)), time);
            return { x: p.x * width, y: p.y * height };
        };
        const trace = () => {
            ctx.beginPath();
            for (let n = 0; n <= 48; n++) {
                const p = point(n / 48);
                if (n === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
            }
        };
        // El halo acompaña una nube de granos, sin convertirla en una barra sólida.
        ctx.globalAlpha = .1 * brightness;
        ctx.strokeStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = highlightedStat === stat ? 19 : 13;
        ctx.lineWidth = thickness * .85;
        trace(); ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = .18 * brightness;
        ctx.lineWidth = .7;
        trace(); ctx.stroke();

        const count = Math.round(90 + thickness * 3);
        for (let n = 0; n < count; n++) {
            const seed = n + index * 197;
            const t = (noise(seed + 1) + time * (.12 + noise(seed + 3) * .075)) % 1;
            const p = point(t), next = point(t + .003), previous = point(t - .003);
            const dx = next.x - previous.x, dy = next.y - previous.y;
            const length = Math.hypot(dx, dy) || 1;
            const envelope = Math.sin(Math.PI * t) ** .35;
            const offset = ((noise(seed + 11) - .5) * thickness
                + Math.sin(t * 17 + time * 2 + seed) * thickness * .12) * (.35 + envelope * .65);
            const px = p.x - dy / length * offset, py = p.y + dx / length * offset;
            ctx.globalAlpha = Math.min(1, envelope * (.28 + noise(seed + 15) * .58) * (.75 + Math.sin(time * 3 + seed) * .25) * brightness);
            ctx.fillStyle = n % 9 === 0 ? "#fff1ef" : color;
            ctx.beginPath();
            ctx.arc(px, py, .5 + noise(seed + 21) * 1.1, 0, Math.PI * 2);
            ctx.fill();
            if (n % 7 === 0) {
                ctx.strokeStyle = color;
                ctx.lineWidth = .65;
                ctx.beginPath(); ctx.moveTo(px - dx / length * 3, py - dy / length * 3); ctx.lineTo(px, py); ctx.stroke();
            }
        }
        const end = point(1);
        const glow = ctx.createRadialGradient(end.x, end.y, 0, end.x, end.y, 33);
        glow.addColorStop(0, color); glow.addColorStop(1, "transparent");
        ctx.globalAlpha = .12 * brightness;
        ctx.fillStyle = glow;
        ctx.fillRect(end.x - 33, end.y - 33, 66, 66);
    });
    ctx.restore();
};
