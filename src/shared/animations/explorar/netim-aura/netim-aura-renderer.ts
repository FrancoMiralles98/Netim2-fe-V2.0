import { NETIM_AURA_COLORS, type NetimAuraColor } from "./netim-aura-colors";

const fract = (value: number) => value - Math.floor(value);
const seed = (value: number) => fract(Math.sin(value * 127.1 + 311.7) * 43758.5453);
const textures = new Map<NetimAuraColor, HTMLCanvasElement[]>();

function noise(x: number, y: number, offset: number) {
    const ix = Math.floor(x), iy = Math.floor(y);
    let u = fract(x), v = fract(y);
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    const a = seed(ix + iy * 57 + offset), b = seed(ix + 1 + iy * 57 + offset);
    const c = seed(ix + (iy + 1) * 57 + offset), d = seed(ix + 1 + (iy + 1) * 57 + offset);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}

function getTextures(color: NetimAuraColor) {
    const cached = textures.get(color);
    if (cached) return cached;
    const rgb = NETIM_AURA_COLORS[color];
    const clouds = Array.from({ length: 6 }, (_, index) => {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 64;
        const context = canvas.getContext("2d");
        if (!context) return canvas;
        const pixels = context.createImageData(64, 64);
        for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
            const edge = Math.max(0, 1 - ((x - 32) / 32) ** 2 - ((y - 32) / 32) ** 2);
            const n = noise(x / 12, y / 12, index * 81) * .55
                + noise(x / 5, y / 5, index * 81 + 18) * .3
                + noise(x / 2, y / 2, index * 81 + 39) * .15;
            const offset = (y * 64 + x) * 4;
            for (let channel = 0; channel < 3; channel++) {
                pixels.data[offset + channel] = Math.min(255, rgb[channel] * (.76 + n * .45));
            }
            pixels.data[offset + 3] = edge ** 1.6 * Math.max(0, n - .2) * 190;
        }
        context.putImageData(pixels, 0, 0);
        return canvas;
    });
    textures.set(color, clouds);
    return clouds;
}

/** Coordinates include extra space around the artwork so the smoke can dissipate. */
export function createNetimAuraRenderer(back: HTMLCanvasElement, front: HTMLCanvasElement, color: NetimAuraColor) {
    const bg = back.getContext("2d"), fg = front.getContext("2d");
    if (!bg || !fg) return null;
    const clouds = getTextures(color);
    const rgb = NETIM_AURA_COLORS[color];
    let width = 0, height = 0;
    function resize() {
        const rect = back.getBoundingClientRect();
        width = rect.width; height = rect.height;
        const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
        for (const canvas of [back, front]) {
            canvas.width = Math.max(1, Math.round(width * ratio));
            canvas.height = Math.max(1, Math.round(height * ratio));
            canvas.getContext("2d")?.setTransform(ratio, 0, 0, ratio, 0, 0);
        }
    }
    function draw(seconds: number) {
        if (!bg || !fg || !width || !height) return;
        for (const context of [bg, fg]) {
            context.clearRect(0, 0, width, height);
            context.save();
            context.scale(width / 300, height / 350);
            context.globalCompositeOperation = "lighter";
        }
        const cx = 185;
        const glow = bg.createRadialGradient(cx - 23, 230, 0, cx - 23, 230, 65);
        glow.addColorStop(0, `rgba(${rgb.join(",")},.25)`);
        glow.addColorStop(1, `rgba(${rgb.join(",")},0)`);
        bg.fillStyle = glow;
        bg.fillRect(cx - 88, 165, 130, 130);
        for (let i = 0; i < 68; i++) {
            const p = fract(seconds * (.12 + seed(i + 23) * .075) + seed(i + 80));
            const side = i % 2 === 0 ? -1 : 1;
            const x = cx + side * (34 - 15 * p + Math.sin(p * 8 + i * .73) * 10) + (seed(i + 19) - .5) * 14;
            const y = 246 - p * (164 + seed(i + 47) * 25);
            const size = 40 + seed(i + 3) * 25 + p * 23;
            bg.save();
            bg.globalAlpha = Math.sin(p * Math.PI) ** .8 * (.30 + seed(i + 39) * .24);
            bg.translate(x, y); bg.rotate(Math.sin(p * 4 + i) * .65);
            bg.drawImage(clouds[i % 6], -size * .5, -size * .65, size, size * 1.3);
            bg.restore();
        }
        for (let i = 0; i < 18; i++) {
            const p = fract(seconds * (.15 + seed(i + 30) * .06) + seed(i + 140));
            const x = cx - 17 + Math.sin(p * 6 + i * 1.4) * 27;
            const y = 246 - p * 154;
            const size = 34 + seed(i + 50) * 25;
            fg.save(); fg.globalAlpha = Math.sin(p * Math.PI) * .19;
            fg.translate(x, y); fg.rotate(Math.sin(p * 4 + i) * .8);
            fg.drawImage(clouds[i % 6], -size * .5, -size * .7, size, size * 1.4);
            fg.restore();
        }
        bg.restore(); fg.restore();
    }
    return { resize, draw };
}
