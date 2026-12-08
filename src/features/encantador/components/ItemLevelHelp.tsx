import { useId, useRef, useState } from "react";
import { InventoryTooltipPortal } from "../../inventory/components/InventoryTooltipPortal";
import { useCharacterSession } from "../../characterSession/hooks/useCharacterSession";
import { getItemLevelMultiplier, scaleBonusPreview } from "../utils/item-level-preview";

export const ItemLevelHelp = () => {
    const [showHelp, setShowHelp] = useState(false);
    const helpRef = useRef<HTMLButtonElement>(null);
    const tooltipId = useId();
    const { gameConfig } = useCharacterSession();
    const scaling = gameConfig?.encantador.item_level_config;
    const percent = (level: number) => scaling
        ? `${Number((getItemLevelMultiplier(level, scaling) * 100).toFixed(1))}%`
        : "—";

    return (
        <>
            <button
                ref={helpRef}
                type="button"
                className="enchant-item-level__help"
                aria-label="¿Cómo funciona el ItemLv?"
                aria-describedby={showHelp ? tooltipId : undefined}
                onMouseEnter={() => setShowHelp(true)}
                onMouseLeave={() => setShowHelp(false)}
                onFocus={() => setShowHelp(true)}
                onBlur={() => setShowHelp(false)}
                onKeyDown={event => { if (event.key === "Escape") setShowHelp(false); }}
            >?</button>
            {showHelp && (
                <InventoryTooltipPortal anchorRef={helpRef} id={tooltipId}>
                    <div className="w-[270px] max-w-full text-left text-xs leading-relaxed">
                        <h4 className="mb-2 text-center font-semibold text-amber-200">Nivel del ítem · ItemLv</h4>
                        <p>Es el nivel interno del equipo, distinto de su mejora y del nivel requerido para usarlo.</p>
                        <p className="mt-2">A mayor ItemLv, más valor conserva el bonus.</p>
                        {scaling && (
                            <div className="mt-3 border-t border-[#8e683b]/50 pt-2">
                                <p className="mb-2 text-center text-amber-200">Ejemplo: sale un bonus de +20%</p>
                                <div className="space-y-2">
                                    {([0, 100, 110] as const).map(level => (
                                        <div key={level} className="flex items-center justify-between gap-2">
                                            <span className="text-[#e9cf99]">ItemLv {level}</span>
                                            <span className="text-neutral-300">× {percent(level)}</span>
                                            <span aria-hidden="true">→</span>
                                            <span className="text-emerald-200">+{scaleBonusPreview(20, getItemLevelMultiplier(level, scaling))}%</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </InventoryTooltipPortal>
            )}
        </>
    );
};
