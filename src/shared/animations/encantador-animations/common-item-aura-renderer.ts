/** First approved gray aura: soft oval strands, diffuse halo and rising motes. */
export const paintCommonItemAura = (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => {
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.scale(width / 240, height / 300);
    // Levitation belongs to the parent so equipment and aura travel together.
    const cy = 150;
    const breath = .88 + .12 * Math.sin(time * 1.05);
    const base = ctx.createRadialGradient(120, cy, 12, 120, cy, 108);
    base.addColorStop(0, "rgba(175,177,181,0.015)");
    base.addColorStop(.48, "rgba(156,159,164,0.055)");
    base.addColorStop(1, "rgba(130,134,140,0)");
    ctx.save();
    ctx.translate(120, cy); ctx.scale(.78, 1.22); ctx.translate(-120, -cy);
    ctx.fillStyle = base; ctx.fillRect(0, 0, 240, 300); ctx.restore();
    for (let i = 0; i < 22; i++) {
        const a = i * Math.PI * 2 / 22 + time * (i % 2 ? .12 : -.1);
        const x = 120 + Math.cos(a) * 43 * breath + Math.sin(time * .5 + i * 2) * 6;
        const y = cy + Math.sin(a) * 79 * breath;
        const radius = 27 + 6 * Math.sin(i * 2 + time * .6);
        const mist = ctx.createRadialGradient(x, y, 0, x, y, radius);
        mist.addColorStop(0, "rgba(183,186,191,0.055)");
        mist.addColorStop(.45, "rgba(145,149,155,0.028)");
        mist.addColorStop(1, "rgba(136,140,147,0)");
        ctx.fillStyle = mist; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    ctx.save(); ctx.filter = "blur(1.4px)";
    for (let i = 0; i < 7; i++) {
        const a = i * .93 + time * .16;
        ctx.beginPath();
        for (let j = 0; j <= 40; j++) {
            const p = j / 40, angle = a + p * 1.4;
            const radius = 1 + Math.sin(p * Math.PI) * .07 + Math.sin(time * .65 + i) * .04;
            const x = 120 + Math.cos(angle) * 43 * radius;
            const y = cy + Math.sin(angle) * 80 * radius;
            if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(193,196,202,${.055 + .018 * Math.sin(time + i)})`;
        ctx.lineWidth = 1.8; ctx.stroke();
    }
    ctx.restore();
    for (let i = 0; i < 9; i++) {
        const phase = (time * .055 + i * .113) % 1;
        const x = 120 + Math.sin(i * 2.4 + time * .2) * (32 + i % 3 * 8);
        const y = cy + 86 - phase * 172;
        ctx.fillStyle = `rgba(197,200,205,${Math.sin(phase * Math.PI) * .22})`;
        ctx.beginPath(); ctx.arc(x, y, .55 + i % 3 * .18, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
};
