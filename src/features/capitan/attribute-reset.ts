import type { AttributesRefKeys, CharacterRace, CharacterSession } from "netim2-shared";

// Bases raciales del backend: character/const/statsProgress/attribute-base-by-race.const.ts.
// GameConfig publica los caps, no las bases; no deben usarse como puntos iniciales.
const ATTRIBUTE_BASE_BY_RACE: Record<CharacterRace, Record<AttributesRefKeys, number>> = {
    guerrero: { VIT: 5, STR: 6, INT: 2, DEX: 3 },
    ninja: { VIT: 3, STR: 4, INT: 3, DEX: 6 },
    sura: { VIT: 3, STR: 5, INT: 5, DEX: 3 },
    chaman: { VIT: 3, STR: 3, INT: 6, DEX: 4 },
};

export const getAttributeRefundPoints = (character: Pick<CharacterSession, "raza" | "atributos">, attribute: AttributesRefKeys): number =>
    Math.max(0, character.atributos[attribute].lvPoints - ATTRIBUTE_BASE_BY_RACE[character.raza][attribute]);
