import type { RarityAuraConfig } from "./rarity-aura.config";

/** Transparent aura only: the consumer provides the item, position and levitation. */
export const createRarityAuraPainter = (config: RarityAuraConfig) => {
    const { level, count, radius, color: baseColor } = config;
    const alpha = Math.min(1, config.alpha * 1.6);
    const color = (opacity: number) => baseColor.replace(/\)$/, ` / ${Math.max(0, Math.min(1, opacity))})`);

    return (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => {
        ctx.clearRect(0, 0, width, height);
        if (width <= 0 || height <= 0) return;
        ctx.save();
        ctx.translate(width / 2, height / 2);
        // Keep the original 240% reference: the 312% canvas enlarges the aura by 30%.
        ctx.scale(height / (92 * 2.4), height / (92 * 2.4));
        ctx.globalCompositeOperation = "screen";
        const rx = radius * (.9 + .1 * Math.sin(time * 1.5)), ry = 62 + level * 3;

        const gradient = (x: number, y: number, r: number, opacity: number) => {
            const g = ctx.createRadialGradient(x, y, 0, x, y, r);
            g.addColorStop(0, color(opacity));
            g.addColorStop(.4, color(opacity * .45));
            g.addColorStop(1, color(0));
            return g;
        };
        const star = (x: number, y: number, size: number, opacity: number) => {
            ctx.save(); ctx.globalAlpha = opacity; ctx.shadowColor = color(1); ctx.shadowBlur = 7;
            const g = ctx.createRadialGradient(x, y, 0, x, y, size * 2.4);
            g.addColorStop(0, "rgba(255,255,255,.85)"); g.addColorStop(.2, color(.9)); g.addColorStop(1, color(0));
            ctx.fillStyle = g; ctx.fillRect(x - size * 2.4, y - size * 2.4, size * 4.8, size * 4.8);
            ctx.strokeStyle = color(.95); ctx.lineWidth = .65;
            ctx.beginPath(); ctx.moveTo(x - size, y); ctx.lineTo(x + size, y);
            ctx.moveTo(x, y - size * 1.25); ctx.lineTo(x, y + size * 1.25); ctx.stroke(); ctx.restore();
        };

        ctx.save(); ctx.scale(.7, 1.35);
        ctx.fillStyle = gradient(0, 0, 63 + level * 5, alpha * .24);
        ctx.fillRect(-110, -110, 220, 220); ctx.restore();

        const streams = 2 + level;
        for (let j = 0; j < streams; j++) {
            const offset = j * Math.PI * 2 / streams;
            const trace = () => {
                ctx.beginPath();
                for (let n = 0; n <= 64; n++) {
                    const p = n / 64, angle = p * (7 + level * .4) - time * (.65 + level * .1) + offset;
                    const envelope = Math.pow(Math.sin(p * Math.PI), .55);
                    const x = Math.sin(angle) * rx * envelope, y = (p - .5) * ry * 2;
                    if (n === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                }
            };
            const g = ctx.createLinearGradient(0, -ry, 0, ry);
            g.addColorStop(0, color(0)); g.addColorStop(.24, color(alpha * .35));
            g.addColorStop(.6, color(alpha * .75)); g.addColorStop(1, color(0));
            ctx.save(); ctx.strokeStyle = g; ctx.shadowColor = color(alpha); ctx.shadowBlur = 5 + level;
            ctx.lineWidth = 4 + level * .7; ctx.globalAlpha = .13; trace(); ctx.stroke();
            ctx.lineWidth = .65 + level * .12; ctx.globalAlpha = 1; trace(); ctx.stroke(); ctx.restore();
        }

        if (level >= 2) for (let j = 0; j < level - 1; j++) {
            const a = time * (j % 2 ? -.38 : .47) + j * 2.2;
            ctx.save(); ctx.translate(0, j % 2 ? 13 : -13); ctx.rotate((j % 2 ? 1 : -1) * .4);
            ctx.beginPath(); ctx.ellipse(0, 0, rx + 4 + j * 2, ry * .38, 0, a, a + Math.PI * 1.05);
            ctx.strokeStyle = color(alpha * (j % 2 ? .26 : .42)); ctx.lineWidth = .75;
            ctx.shadowColor = color(.65); ctx.shadowBlur = 5; ctx.stroke(); ctx.restore();
        }

        if (level >= 4) for (let j = 0; j < level - 1; j++) {
            const a = time * .4 + j * 2.1;
            ctx.beginPath();
            for (let n = 0; n <= 18; n++) {
                const angle = a + n * .035, noise = Math.sin(n * 2.9 + time * 2 + j) * 2.6;
                const x = Math.cos(angle) * (rx + noise), y = Math.sin(angle) * (ry * .82 + noise);
                if (n === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.save(); ctx.strokeStyle = color(.5); ctx.lineWidth = .85;
            ctx.shadowColor = color(.9); ctx.shadowBlur = 7; ctx.stroke(); ctx.restore();
        }

        for (let i = 0; i < count; i++) {
            const phase = (time * (.07 + level * .009) + i * .618034) % 1;
            const envelope = Math.sin(phase * Math.PI), angle = i * 2.399 + time * (i % 2 ? .2 : -.16);
            const x = Math.sin(angle) * (rx * .45 + (i * 17) % 31) * (.45 + .55 * envelope);
            const y = ry - phase * ry * 2;
            const twinkle = .35 + .65 * Math.pow(Math.sin(time * (3 + i % 4) + i), 4);
            const opacity = envelope * twinkle * alpha, size = .45 + i % 4 * .22 + level * .09;
            ctx.save(); ctx.globalAlpha = opacity; ctx.fillStyle = color(1);
            ctx.shadowColor = color(.9); ctx.shadowBlur = 2 + level;
            ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.fill(); ctx.restore();
            if (level >= 3 && i % 8 === 0) star(x, y, 1.5 + level * .3, opacity * .85);
        }
        if (level === 5) for (let i = 0; i < 3; i++) {
            const a = time * .55 + i * Math.PI * 2 / 3;
            star(Math.cos(a) * (rx + 7), Math.sin(a) * ry * .75, 3, .35 + .25 * Math.sin(time * 2 + i) ** 2);
        }
        ctx.restore();
    };
};
