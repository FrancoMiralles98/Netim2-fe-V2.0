import { useId, useRef, useState } from "react";
import { InventoryTooltipPortal } from "../../inventory/components/InventoryTooltipPortal";
import { useCharacterSession } from "../../characterSession/hooks/useCharacterSession";

export const EquipmentDetailHelp = ({ kind }: { kind: "rarity" | "type" }) => {
    const [showHelp, setShowHelp] = useState(false);
    const helpRef = useRef<HTMLButtonElement>(null);
    const tooltipId = useId();
    const { gameConfig } = useCharacterSession();
    const probabilities = gameConfig?.encantador.equipment_tier_bonus_probabilities;
    const isRarity = kind === "rarity";

    return (
        <>
            <button
                ref={helpRef}
                type="button"
                className="enchant-item-level__help"
                aria-label={isRarity ? "¿Cómo funciona la rareza?" : "¿Qué diferencia un equipo normal de uno especial?"}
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
                        <h4 className="mb-2 text-center font-semibold text-amber-200">{isRarity ? "Rareza del equipo" : "Tipo de equipo"}</h4>
                        {isRarity ? <>
                            <p>La rareza refleja la calidad de los bonus explícitos: su tier y qué tan cerca está su valor del máximo posible.</p>
                            <p>Tiers más altos y valores más cercanos al máximo mejoran la valoración del equipo.</p>
                            <p className="mt-2 text-amber-200">Cuanto más raro sea, más caro puede venderse en las tiendas.</p>
                        </> : <>
                            <p>Un equipo <span className="text-amber-200">Especial</span> tiene mayores chances de obtener bonus de tiers altos que uno Normal.</p>
                            {probabilities && (
                                <div className="mt-3 border-t border-[#8e683b]/50 pt-2">
                                    <p className="mb-2 text-center text-amber-200">Ejemplo · chances de Tier 4</p>
                                    <div className="flex justify-between"><span>Normal</span><span className="text-white">{probabilities.normal[4]}%</span></div>
                                    <div className="mt-1 flex justify-between"><span>Especial</span><span className="text-amber-200">{probabilities.special[4]}%</span></div>
                                </div>
                            )}
                        </>}
                    </div>
                </InventoryTooltipPortal>
            )}
        </>
    );
};
