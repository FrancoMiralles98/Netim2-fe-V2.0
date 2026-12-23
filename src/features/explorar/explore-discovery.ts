import type { MobSummary } from "netim2-shared";

export function filterDiscoveredMobs<T extends Pick<MobSummary, "discovery">>(mobs: readonly T[], discovery: number): T[] {
    const limit = (Number.isFinite(discovery) ? Math.max(0, discovery) : 0) + 1;
    return mobs.filter(mob => Number.isFinite(mob.discovery) && mob.discovery >= 0 && mob.discovery <= limit);
}
