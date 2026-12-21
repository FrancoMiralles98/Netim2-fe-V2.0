import type { EquipType } from "netim2-shared";
import { useCharacterSession } from "../../characterSession/hooks/useCharacterSession";
import { ITEM_RARITY_COLORS } from "../../../shared/colors/item-rarity-colors";
import { buildRarityScale } from "../utils/rarity-scale";
import { EncantadorRarityProgress } from "../../../shared/animations/encantador-animations/rarity-progress/EncantadorRarityProgress";
import { EquipmentDetailHelp } from "./EquipmentDetailHelp";

const LABELS = { Comun: "Común", Magico: "Mágico", Raro: "Raro", Epico: "Épico", Unico: "Único", Ancestral: "Ancestral" } as const;

export const EnchantRarityPanel = ({item}: {item: EquipType}) => {
    const {gameConfig} = useCharacterSession();
    const thresholds = gameConfig?.encantador.max_rarity_by_equip_type[item.sub_type_equip];
    const config = gameConfig?.bonus.itemWeightRarity;
    const maxWeight = "maxWeight" in item && typeof item.maxWeight === "number" ? item.maxWeight : undefined;
    const scale = thresholds && config ? buildRarityScale(thresholds,config,maxWeight) : null;
    if (!scale) return <section aria-label="Rareza" className="enchant-equipment__bonuses"><p className="enchant-equipment__empty">Valores de rareza no disponibles para este equipo.</p></section>;

    return <section aria-label="Rarezas del tipo de equipo seleccionado" className="enchant-equipment__bonuses enchant-rarity">
        <h3 className="enchant-item-level__heading">Rarezas del equipo <EquipmentDetailHelp kind="rarity" /></h3>
        <EncantadorRarityProgress value={item.weight} maximum={scale.maximum} segments={scale.segments.map(segment => ({label:LABELS[segment.rarity],color:ITEM_RARITY_COLORS[segment.rarity].color,width:segment.width,minimum:segment.start,minimumExclusive:segment.startExclusive}))} />
        <p className="enchant-rarity__note">Referencia para este tipo de equipo a ItemLv 100.</p>
    </section>;
};
