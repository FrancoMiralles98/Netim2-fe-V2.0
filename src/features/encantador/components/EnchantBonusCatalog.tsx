import { useState } from "react";
import type { BonusTierLv, GetEnchantBonusesResponse } from "netim2-shared";
import { useCharacterSession } from "../../characterSession/hooks/useCharacterSession";
import { BONUS_TIER_COLORS } from "../../../shared/colors/bonus-tier-colors";
import { getItemLevelMultiplier, scaleBonusPreview } from "../utils/item-level-preview";

export const EnchantBonusCatalog = ({ bonuses, isSpecial, itemLv }: { bonuses: GetEnchantBonusesResponse; isSpecial: boolean; itemLv: number }) => {
    const { gameConfig } = useCharacterSession();
    const [group, setGroup] = useState<"explicit" | "6_7">("explicit");
    const [tier, setTier] = useState<BonusTierLv>(1);
    const [simulationOpen, setSimulationOpen] = useState(false);
    const [simulatedLevel, setSimulatedLevel] = useState(itemLv);
    const previewLevel = simulationOpen ? simulatedLevel : itemLv;
    const maxLevel = Math.max(100, itemLv);
    const scaling = gameConfig?.encantador.item_level_config;
    const multiplier = scaling ? getItemLevelMultiplier(previewLevel, scaling) : undefined;
    const formatPercent = (value: number) => `${Number((value * 100).toFixed(1))}%`;
    const entries = group === "explicit" ? bonuses.tiers[tier] : bonuses.bonus6_7;
    const tierChance = gameConfig?.encantador.equipment_tier_bonus_probabilities[isSpecial ? "special" : "normal"][tier];

    return (
        <div className="enchant-catalog">
            <div className="enchant-catalog__filters">
                <label>
                    Grupo
                    <select value={group} onChange={event => setGroup(event.target.value as typeof group)}>
                        <option value="explicit">Explícitos</option>
                        <option value="6_7">Bonus 6 / 7</option>
                    </select>
                </label>
                {group === "explicit" && (
                    <label>
                        Tier
                        <select value={tier} onChange={event => setTier(Number(event.target.value) as BonusTierLv)}>
                            {([1, 2, 3, 4] as const).map(value => <option key={value} value={value}>{value}</option>)}
                        </select>
                    </label>
                )}
            </div>
            {group === "explicit" && (
                <p className="enchant-catalog__tier-chance" aria-live="polite">
                    Las chances de obtener un bonus de <span className={BONUS_TIER_COLORS[tier].text}>Tier {tier}</span> es de <span className="enchant-catalog__chance-value">{tierChance !== undefined ? `${tierChance}%` : "No disponible"}</span>
                </p>
            )}
            <div key={`${group}-${tier}`} className="custom-scrollbar enchant-catalog__list" role="region" aria-label="Lista de posibles bonus" tabIndex={0}>
                <table>
                    <thead><tr><th scope="col">Posible bonus</th><th scope="col">Rango · ItemLv {previewLevel}</th></tr></thead>
                    <tbody>
                        {entries.map(bonus => {
                            const suffix = bonus.displayFormat === "porcentage" ? "%" : "";
                            return (
                                <tr key={bonus.bonus_ref_name}>
                                    <td>{bonus.full_name}</td>
                                    <td><span className="text-emerald-200">{multiplier === undefined ? "No disponible" : `${scaleBonusPreview(bonus.values.min, multiplier)}–${scaleBonusPreview(bonus.values.max, multiplier)}${suffix}`}</span></td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                {entries.length === 0 && <p className="enchant-equipment__empty">No hay bonus disponibles para este filtro.</p>}
            </div>
            <div className="enchant-item-level">
                <button type="button" className="enchant-item-level__summary" aria-expanded={simulationOpen} aria-controls="enchant-item-level-simulation" onClick={() => {
                    if (!simulationOpen) setSimulatedLevel(itemLv);
                    setSimulationOpen(!simulationOpen);
                }}>
                    <span>
                        <span className="enchant-item-level__title">ItemLv {previewLevel}</span>
                        <span>{multiplier === undefined ? "Escalado no disponible" : `${formatPercent(multiplier)} del valor base`}</span>
                    </span>
                    <span>{simulationOpen ? "Cerrar simulación ↑" : "Simular ItemLv ↓"}</span>
                </button>
                {simulationOpen && (
                    <div id="enchant-item-level-simulation" className="enchant-item-level__simulation">
                        <div className="enchant-item-level__labels">
                            <label htmlFor="enchant-item-level-range">Simular ItemLv <output htmlFor="enchant-item-level-range">{simulatedLevel}</output></label>
                            <span>{simulatedLevel === itemLv ? "Vista del equipo actual" : "Simulación"}</span>
                        </div>
                        <input id="enchant-item-level-range" type="range" min={0} max={maxLevel} step={1} value={simulatedLevel} disabled={!scaling} onChange={event => setSimulatedLevel(Number(event.target.value))} />
                        <div className="enchant-item-level__labels">
                            <span>0 · {scaling ? formatPercent(getItemLevelMultiplier(0, scaling)) : "—"}</span>
                            <span>{maxLevel} · {maxLevel === 100 ? "valor base" : scaling ? formatPercent(getItemLevelMultiplier(maxLevel, scaling)) : "—"}</span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
