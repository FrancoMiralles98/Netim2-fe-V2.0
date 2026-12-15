import type { BonusInItem } from "netim2-shared";

/** Media and habilidad share one lock, including their negative counterpart. */
export const countLockedBonuses = (bonuses: BonusInItem[]): number => new Set(
    bonuses.filter(bonus => bonus.blocked === true).map(bonus =>
        bonus.bonusRef === "media" || bonus.bonusRef === "habilidad" ? "media-habilidad" : bonus.bonusRef,
    ),
).size;
