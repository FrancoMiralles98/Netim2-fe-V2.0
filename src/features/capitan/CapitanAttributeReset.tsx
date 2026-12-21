import { useState, type CSSProperties } from "react";
import type { AttributesRefKeys, CharacterSession } from "netim2-shared";
import { StatCircle } from "../game/components/profile/StatCircle";
import { AttributeEssenceThreads } from "../../shared/animations/capitan-animations/AttributeEssenceThreads";
import { ATTRIBUTE_ESSENCES, type AttributeEssenceValues } from "../../shared/animations/capitan-animations/attribute-essence-renderer";
import "./capitan-attribute-reset.css";
import { useAttributeReset } from "./useAttributeReset";
import { useCharacterSession } from "../characterSession/hooks/useCharacterSession";
import { AttributeResetModal } from "./AttributeResetModal";

export const CapitanAttributeReset = ({ character }: { character: CharacterSession }) => {
    const [highlightedStat, setHighlightedStat] = useState<AttributesRefKeys | null>(null);
    const reset = useAttributeReset(character.id);
    const { gameConfig } = useCharacterSession();
    const materialId = reset.selection ? gameConfig?.capitan.reset_atributos[reset.selection] : undefined;
    const values = Object.fromEntries(ATTRIBUTE_ESSENCES.map(({ stat }) => [stat,
        character.atributos[stat].lvPoints + character.atributos[stat].bonusPoints,
    ])) as AttributeEssenceValues;

    return (
        <div className="capitan-attribute-reset" aria-label="Energía de los atributos del personaje">
            <p className="capitan-reset-instruction">Seleccioná uno de los atributos para restablecerlo.</p>
            <AttributeEssenceThreads values={values} highlightedStat={highlightedStat} />
            {ATTRIBUTE_ESSENCES.map(({ stat, name, color }, index) => (
                <div key={stat} className="capitan-reset-attribute" style={{ left: `${(index + .5) / 4 * 100}%`, "--essence-color": color } as CSSProperties}
                    onMouseEnter={() => setHighlightedStat(stat)} onMouseLeave={() => setHighlightedStat(null)}
                    onFocus={() => setHighlightedStat(stat)} onBlur={() => setHighlightedStat(null)}>
                    <StatCircle stat={stat} especialidad={character.especialidad} byLevel={character.atributos[stat].lvPoints} byBonifications={character.atributos[stat].bonusPoints} onSelect={() => reset.select(stat)} isSelectPending={reset.isPending} />
                    <p>{name}</p>
                </div>
            ))}
            <div className="capitan-reset-medallion">
                <span aria-hidden="true" className="capitan-reset-medallion-halo" />
                <img src={`/game/${character.raza}-${character.genero}.png`} alt={`Medalla de ${character.raza} ${character.genero}`} />
            </div>
            {reset.selection && materialId !== undefined && <AttributeResetModal character={character} attribute={reset.selection} materialId={materialId} onCancel={reset.cancel} onConfirm={() => void reset.confirm()} />}
        </div>
    );
};
