export interface MobPathNode { id: string; x: number; y: number; available: boolean }
interface Point { x: number; y: number }

/** Ubicaciones interiores independientes del recorrido y sus puntos de conexión. */
export const getNetimRouteLayout = (count: number) => {
    const gaps = [{ x: .55, y: 200 }, { x: .3, y: 475 }];
    const positions = Array.from({ length: Math.max(0, count) }, (_, index) => ({
        x: gaps[index % gaps.length].x,
        y: gaps[index % gaps.length].y + Math.floor(index / gaps.length) * 600,
    }));
    return { positions, height: (positions.at(-1)?.y ?? 0) + 220 };
};

/** Las posiciones reservadas y la curva no cambian cuando aparecen más mobs. */
export const getMobRouteLayout = (count: number) => {
    const stops = [
        { x: 0, y: 0 }, { x: .56, y: 0 },
        { x: .94, y: 170 }, { x: .3, y: 260 }, { x: 0, y: 390 },
    ];
    const capacity = Math.ceil(Math.max(0, count) / stops.length) * stops.length;
    const positions = Array.from({ length: capacity }, (_, index) => ({
        x: stops[index % stops.length].x,
        y: stops[index % stops.length].y + Math.floor(index / stops.length) * 600,
    }));
    return { positions, height: Math.max(500, (positions.at(-1)?.y ?? 0) + 220) };
};

/** Recorre las filas en zigzag para evitar diagonales que crucen todo el tablero. */
export const orderMobPathNodes = (nodes: readonly MobPathNode[]): MobPathNode[] => {
    const rows: MobPathNode[][] = [];
    for (const node of [...nodes].sort((a, b) => a.y - b.y || a.x - b.x)) {
        const row = rows.at(-1);
        if (row && Math.abs(row[0].y - node.y) < 24) row.push(node);
        else rows.push([node]);
    }
    return rows.flatMap((row, index) => row.sort((a, b) => index % 2 ? b.x - a.x : a.x - b.x));
};

const sampleCurve = (from: Point, first: Point, second: Point, to: Point, t: number): Point => {
    const u = 1 - t;
    return {
        x: u ** 3 * from.x + 3 * u ** 2 * t * first.x + 3 * u * t ** 2 * second.x + t ** 3 * to.x,
        y: u ** 3 * from.y + 3 * u ** 2 * t * first.y + 3 * u * t ** 2 * second.y + t ** 3 * to.y,
    };
};

export const buildMobPaths = (nodes: readonly MobPathNode[], width: number, order: "rows" | "sequence" = "rows") => {
    const ordered = order === "sequence" ? [...nodes] : orderMobPathNodes(nodes);
    if (!ordered.length) return { origin: null, paths: [] };
    const origin = { x: Math.max(12, ordered[0].x - 90), y: Math.max(18, ordered[0].y - 95) };
    const paths = ordered.map((to, index) => {
        const from = index === 0 ? origin : ordered[index - 1];
        const sameRow = Math.abs(to.y - from.y) < 24;
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const wave = (index % 2 ? -1 : 1) * Math.min(48, Math.max(20, Math.abs(dx) * .2));
        const side = from.x > width / 2 ? 1 : -1;
        const edgeX = Math.max(12, Math.min(width - 12, from.x + side * 90));
        let first = sameRow ? { x: from.x + dx * .32, y: from.y + wave }
            : { x: edgeX, y: from.y + dy * .2 };
        let second = sameRow ? { x: from.x + dx * .68, y: to.y - wave }
            : { x: edgeX, y: from.y + dy * .8 };
        if (order === "sequence") {
            const previous = index > 1 ? ordered[index - 2] : origin;
            const next = ordered[index + 1] ?? { x: to.x, y: to.y + 210 };
            first = { x: Math.max(12, Math.min(width - 12, from.x + (to.x - previous.x) / 6)), y: Math.max(12, from.y + (to.y - previous.y) / 6) };
            second = { x: Math.max(12, Math.min(width - 12, to.x - (next.x - from.x) / 6)), y: Math.max(12, to.y - (next.y - from.y) / 6) };
        }
        return {
            id: to.id,
            available: to.available,
            d: `M${from.x},${from.y} C${first.x},${first.y} ${second.x},${second.y} ${to.x},${to.y}`,
            markers: [.22, .5, .78].map(t => sampleCurve(from, first, second, to, t)),
        };
    });
    return { origin, paths };
};
