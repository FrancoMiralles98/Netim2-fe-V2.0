export interface TargetBounds { left: number; top: number; width: number; height: number }

/** Consejo encima de un elemento que está fuera del panel principal. */
export const getAboveSpotlightLayout = (target: TargetBounds, viewportWidth: number) => {
    const margin = 12;
    const rowGap = 10;
    const footerHeight = 44;
    const gap = 30;
    const rowHeight = Math.min(112, target.top - margin - rowGap - footerHeight - gap);
    if (rowHeight < 60) return null;
    const width = Math.max(1, Math.min(360, viewportWidth - margin * 2));
    const height = rowHeight + rowGap + footerHeight;
    const left = Math.max(margin, Math.min(target.left + target.width / 2 - width / 2, viewportWidth - width - margin));
    return { left, top: target.top - height - gap, width, rowHeight, rowGap, height };
};

/** Columna de explicaciones a la izquierda; en pantallas sin espacio se usa el consejo habitual. */
export const getLeftSpotlightLayout = (target: TargetBounds, viewportWidth: number, viewportHeight: number, count: number) => {
    const margin = 12;
    const gap = 96;
    const available = target.left - gap - margin;
    if (available < 240 || count < 1) return null;
    const width = Math.min(400, available, viewportWidth - margin * 2);
    const rowGap = 10;
    const footerHeight = 44;
    const rowHeight = Math.min(112, (viewportHeight - margin * 2 - footerHeight - rowGap * count) / count);
    if (rowHeight < 60) return null;
    const height = count * (rowHeight + rowGap) + footerHeight;
    const top = Math.max(margin, Math.min(target.top - 16, viewportHeight - height - margin));
    return { left: target.left - gap - width, top, width, rowHeight, rowGap, height };
};

/** Mantiene el recuadro y el consejo dentro del viewport, también al redimensionar. */
export const getSpotlightLayout = (target: TargetBounds, viewportWidth: number, viewportHeight: number, cardHeight: number) => {
    const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, Math.max(min, max)));
    const margin = 12;
    const gap = 30;
    const hole = {
        left: clamp(target.left - 8, 0, viewportWidth),
        top: clamp(target.top - 8, 0, viewportHeight),
        right: clamp(target.left + target.width + 8, 0, viewportWidth),
        bottom: clamp(target.top + target.height + 8, 0, viewportHeight),
    };
    const below = viewportHeight - hole.bottom - gap - margin;
    const above = hole.top - gap - margin;
    const isBelow = below >= above;
    const width = Math.max(1, Math.min(360, viewportWidth - margin * 2));
    const maxHeight = Math.max(1, isBelow ? below : above);
    const height = Math.min(cardHeight, maxHeight);
    const startX = (hole.left + hole.right) / 2;
    const left = clamp(startX - width / 2 + 40, margin, viewportWidth - width - margin);
    const top = clamp(isBelow ? hole.bottom + gap : hole.top - gap - height, margin, viewportHeight - height - margin);
    return {
        hole, left, top, width, maxHeight,
        line: { startX, startY: isBelow ? hole.bottom : hole.top,
            endX: left + Math.min(40, width / 2), endY: isBelow ? top : top + height },
    };
};
