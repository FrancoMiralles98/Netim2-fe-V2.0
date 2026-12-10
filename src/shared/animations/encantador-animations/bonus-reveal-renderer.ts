import type { BonusTierLv } from "netim2-shared";

export const BONUS_REVEAL_DURATION = 1900 / (1.4 * 1.3 * 1.3);
export const BONUS_REVEAL_AFTERGLOW = 430;

const TIERS = {
    1: { channels: "87.1% 0.15 154.449", radius: 7, core: 2.5, count: 22, life: 210, glow: 4, energy: .65, spread: .23, crossEvery: 12 },
    2: { channels: "80.9% 0.105 251.813", radius: 10, core: 3.7, count: 48, life: 280, glow: 7, energy: .8, spread: .31, crossEvery: 8 },
    3: { channels: "87.9% 0.169 91.605", radius: 13, core: 5.5, count: 92, life: 370, glow: 10, energy: .95, spread: .39, crossEvery: 5 },
    4: { channels: "80.8% 0.114 19.571", radius: 15, core: 7, count: 160, life: 460, glow: 15, energy: 1, spread: .44, crossEvery: 3 },
} as const satisfies Record<BonusTierLv, object>;

// Bonus 6/7 has no numeric tier. Keep its existing white visual identity.
const NEUTRAL = { channels: "96% 0 0", radius: 10, core: 4, count: 48, life: 280, glow: 7, energy: .8, spread: .31, crossEvery: 8 };

export const createBonusRevealPainter = (tier?: BonusTierLv) => {
    const config = tier ? TIERS[tier] : NEUTRAL;
    const strength = tier ?? 2;
    const color = (alpha: number) => `oklch(${config.channels} / ${Math.max(0, Math.min(1, alpha))})`;
    const particles = Array.from({ length: config.count }, (_, i) => ({
        at: i / config.count, life: config.life + i % 5 * 30,
        dy: ((i * 37) % 101) / 50 - 1, vx: 12 + strength * 7 + i % 7 * 4,
        size: .45 + strength * .16 + i % 4 * .22, cross: i % config.crossEvery === 0,
    }));

    return (ctx: CanvasRenderingContext2D, width: number, height: number, elapsed: number) => {
        ctx.clearRect(0, 0, width, height);
        const progress = Math.min(1, elapsed / BONUS_REVEAL_DURATION);
        const x = progress * width, cy = height / 2;
        const fade = elapsed > BONUS_REVEAL_DURATION
            ? Math.max(0, 1 - (elapsed - BONUS_REVEAL_DURATION) / BONUS_REVEAL_AFTERGLOW)
            : Math.min(1, progress * 15);
        ctx.save();
        const tail = 30 + strength * 13;
        const trail = ctx.createLinearGradient(x - tail, 0, x + 8, 0);
        trail.addColorStop(0, color(0));
        trail.addColorStop(.7, color((.06 + strength * .035) * fade));
        trail.addColorStop(1, color(0));
        ctx.fillStyle = trail;
        ctx.beginPath(); ctx.ellipse(x - tail * .42, cy, tail * .55, 2 + strength, 0, 0, Math.PI * 2); ctx.fill();
        const radius = Math.min(config.radius, height * .47);
        const halo = ctx.createRadialGradient(x, cy, 0, x, cy, radius);
        halo.addColorStop(0, `rgba(255,255,255,${config.energy * fade})`);
        halo.addColorStop(.3, color(.8 * config.energy * fade));
        halo.addColorStop(.62, color(.35 * config.energy * fade));
        halo.addColorStop(1, color(0));
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(x, cy, radius, 0, Math.PI * 2); ctx.fill();
        const core = ctx.createRadialGradient(x - 1, cy - 1, 0, x, cy, config.core);
        core.addColorStop(0, `rgba(255,255,255,${config.energy * fade})`);
        core.addColorStop(.45, color(.98 * fade));
        core.addColorStop(1, color(.12 * fade));
        ctx.shadowColor = color(.9); ctx.shadowBlur = config.glow; ctx.fillStyle = core;
        ctx.beginPath(); ctx.arc(x, cy, config.core, 0, Math.PI * 2); ctx.fill();
        for (const particle of particles) {
            const age = elapsed - particle.at * BONUS_REVEAL_DURATION;
            if (age < 0 || age > particle.life) continue;
            const a = age / particle.life;
            const px = particle.at * width - a * particle.vx;
            const py = cy + particle.dy * height * config.spread * Math.sin(a * Math.PI * .6);
            ctx.globalAlpha = Math.sin(a * Math.PI) * config.energy;
            ctx.shadowBlur = config.glow * .6; ctx.fillStyle = color(1);
            ctx.beginPath(); ctx.arc(px, py, particle.size * (1 - a * .65), 0, Math.PI * 2); ctx.fill();
            if (particle.cross) {
                const ray = 1.6 + strength * .45;
                ctx.fillRect(px - ray, py - .4, ray * 2, .8);
                ctx.fillRect(px - .4, py - ray, .8, ray * 2);
            }
        }
        ctx.restore();
    };
};
