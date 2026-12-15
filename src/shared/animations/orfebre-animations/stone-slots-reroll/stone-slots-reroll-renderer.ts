import { getEnergyThreadEndpoints, sampleEnergyThread, type EnergyPoint } from "../energy-threads-renderer";
import { getEnergyThreadReveal } from "../energy-thread-reveal";
import { getSlotRerollPhase, SLOT_REROLL } from "./stone-slots-reroll-timeline";

interface Spark { x: number; y: number; vx: number; vy: number; life: number; size: number; star: boolean }
export const createSlotRerollVisuals = () => ({ sparks: [] as Spark[], broken: new Set<number>(), celebrated: false });
type Visuals = ReturnType<typeof createSlotRerollVisuals>;
const COLORS = [[224,177,83], [101,151,196], [190,99,111], [160,123,184], [224,177,83]];

export const paintSlotReroll = (ctx: CanvasRenderingContext2D, width: number, height: number, origin: EnergyPoint,
    previousSlots: number, maxSlots: number, resultSlots: number | null, receivedAt: number | null,
    elapsed: number, dt: number, visuals: Visuals, slotImage: HTMLImageElement) => {
    ctx.clearRect(0, 0, width, height);
    const phase = getSlotRerollPhase(elapsed, maxSlots, resultSlots, receivedAt);
    const candidates = getEnergyThreadEndpoints(maxSlots), finalEnds = getEnergyThreadEndpoints(resultSlots ?? 0);
    const sx = width / 1003, sy = height / 410;
    const paletteTime = elapsed * .55 % 4, paletteIndex = Math.floor(paletteTime);
    const mix = (1 - Math.cos((paletteTime - paletteIndex) * Math.PI)) / 2;
    const cycling = COLORS[paletteIndex].map((value, i) => Math.round(value + (COLORS[paletteIndex + 1][i] - value) * mix)).join(",");
    const sample = (end: EnergyPoint, index: number, t: number) => {
        const p = sampleEnergyThread(origin, end, index, t, elapsed);
        return { x: p.x * sx, y: p.y * sy };
    };
    const burst = (p: EnergyPoint, count: number) => {
        for (let i = 0; i < count; i++) {
            const angle = i / count * Math.PI * 2, speed = 18 + Math.random() * 46;
            visuals.sparks.push({ x: p.x, y: p.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                life: .65 + Math.random() * .45, size: 1 + Math.random() * 1.4, star: i % 4 === 0 });
        }
    };
    const glow = (p: EnergyPoint, rgb: string, radius: number, opacity = 1) => {
        ctx.save(); ctx.globalAlpha = opacity;
        const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
        gradient.addColorStop(0, `rgba(${rgb},.8)`); gradient.addColorStop(.22, `rgba(${rgb},.3)`); gradient.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = gradient; ctx.fillRect(p.x-radius, p.y-radius, radius*2, radius*2); ctx.restore();
    };
    const line = (end: EnergyPoint, index: number, start: number, finish: number, rgb: string, alpha = 1) => {
        ctx.save(); ctx.globalAlpha = alpha; ctx.lineCap = "round"; ctx.lineJoin = "round";
        const trace = () => { ctx.beginPath(); for (let i = 0; i <= 60; i++) {
            const p = sample(end, index, start + (finish-start)*i/60);
            if (i === 0) ctx.moveTo(p.x,p.y); else ctx.lineTo(p.x,p.y);
        } };
        ctx.shadowColor = `rgb(${rgb})`; ctx.shadowBlur = 7; ctx.strokeStyle = `rgba(${rgb},.55)`; ctx.lineWidth = 3; trace(); ctx.stroke();
        ctx.shadowBlur = 2; ctx.strokeStyle = `rgb(${rgb})`; ctx.lineWidth = 1.2; trace(); ctx.stroke(); ctx.restore();
    };
    const slot = (end: EnergyPoint, rgb: string, alpha = 1) => {
        const p = { x: end.x*sx, y: end.y*sy };
        glow(p,rgb,25,alpha*.45); ctx.save(); ctx.globalAlpha = alpha;
        if (slotImage.complete && slotImage.naturalWidth) ctx.drawImage(slotImage,p.x-17,p.y-17,34,34);
        ctx.restore();
    };
    const intact = (end: EnergyPoint, index: number, rgb: string, progress = 1, alpha = 1) => {
        line(end,index,0,progress,rgb,alpha);
        if (progress === 1) slot(end,rgb,alpha);
        else glow(sample(end,index,progress),rgb,12,alpha);
    };
    if (phase.type === "retract") {
        const progress = Math.max(0, 1-phase.age/SLOT_REROLL.retract);
        getEnergyThreadEndpoints(previousSlots).forEach((end,index) => {
            line(end,index,0,progress,"119,125,134",progress);
            slot(end,"119,125,134",progress);
        });
    } else if (phase.type === "reveal") {
        candidates.forEach((end,index) => {
            const reveal = getEnergyThreadReveal(index,phase.age);
            if (reveal.progress > 0) intact(end,index,cycling,reveal.progress);
        });
    } else if (phase.type === "wait") {
        candidates.forEach((end,index) => {
            intact(end,index,cycling);
            for (let n=0;n<3;n++) glow(sample(end,index,(elapsed*.19+n/3+index*.071)%1),cycling,4,.7);
        });
    } else if (phase.type === "break") {
        candidates.forEach((end,index) => {
            if (index > phase.index) return;
            if (index < phase.index) { intact(end,index,"224,177,83"); return; }
            const progress = Math.min(1,phase.age/.58);
            if (!visuals.broken.has(index)) {
                visuals.broken.add(index); burst(sample(end,index,.52),30); burst({x:end.x*sx,y:end.y*sy},16);
            }
            line(end,index,0,.52*(1-progress),"241,186,100",1-progress);
            line(end,index,.52+.48*progress,1,"241,186,100",1-progress);
            slot(end,"241,186,100",1-progress);
        });
    } else {
        const move = Math.min(1, phase.age/.45), easing = move*move*(3-2*move);
        finalEnds.forEach((end,index) => {
            const candidate = candidates[index];
            const position = { x: candidate.x+(end.x-candidate.x)*easing, y: candidate.y+(end.y-candidate.y)*easing };
            const fade = Math.min(1,Math.max(0,(phase.age-.9)/.6));
            const rgb = [241,199,108].map((v,i)=>Math.round(v+([119,125,134][i]-v)*fade)).join(",");
            intact(position,index,rgb,1,1-fade*.5);
            if (!visuals.celebrated) {
                for (const t of [.2,.45,.7,.9]) burst(sample(position,index,t),8);
                burst({x:position.x*sx,y:position.y*sy},30);
            }
        });
        visuals.celebrated = true;
    }
    for (const spark of visuals.sparks) {
        spark.life-=dt; spark.x+=spark.vx*dt; spark.y+=spark.vy*dt; spark.vy+=18*dt;
        ctx.save(); ctx.globalAlpha=Math.max(0,Math.min(1,spark.life*1.8)); ctx.fillStyle="#ffe5ac"; ctx.shadowColor="#ffcf65"; ctx.shadowBlur=5;
        if(spark.star){ctx.fillRect(spark.x-spark.size*2,spark.y-.5,spark.size*4,1);ctx.fillRect(spark.x-.5,spark.y-spark.size*2,1,spark.size*4);}
        else ctx.fillRect(spark.x,spark.y,spark.size,spark.size*1.6);
        ctx.restore();
    }
    visuals.sparks = visuals.sparks.filter(spark=>spark.life>0);
    // The item itself is rendered by the scene, above this transparent overlay.
    return phase.type === "done";
};
