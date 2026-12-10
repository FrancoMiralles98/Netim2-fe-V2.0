export const THREAD_REVEAL = { delay: .16, duration: .9, stagger: .1, arrivalDuration: .23 } as const;

/** Tiempo en segundos del reloj de animación, que se detiene al pausar. */
export const getEnergyThreadReveal = (index: number, elapsed: number) => {
    const start = THREAD_REVEAL.delay + index * THREAD_REVEAL.stagger;
    const linear = Math.min(1, Math.max(0, (elapsed - start) / THREAD_REVEAL.duration));
    const progress = linear < .5 ? 2 * linear * linear : 1 - (-2 * linear + 2) ** 2 / 2;
    const arrival = Math.min(1, Math.max(0, (elapsed - start - THREAD_REVEAL.duration) / THREAD_REVEAL.arrivalDuration));
    return { progress, reached: linear === 1, flash: Number.isFinite(elapsed) ? Math.sin(arrival * Math.PI) : 0 };
};
