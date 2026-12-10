import type { EquipType, PiedraType } from "netim2-shared";
import type { EnergyThreadState } from "../../shared/animations/orfebre-animations/energy-threads-renderer";

export const getStoneThreadState = (
    item: Pick<EquipType, "piedras">,
    slot: number,
    addedStone?: Pick<PiedraType, "idItem">,
): EnergyThreadState => {
    if (item.piedras[slot]?.idItem === 0) return "broken";
    if (addedStone) return item.piedras.some(stone => stone.idItem === addedStone.idItem) ? "duplicate" : "added";
    return item.piedras[slot] ? "embedded" : "empty";
};
