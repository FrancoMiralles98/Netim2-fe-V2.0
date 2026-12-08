import type { ItemWeightRarity } from "netim2-shared";

const WELCOME_COMMENTS = [
    "Acercate. Colocá tu equipo en el pedestal y veamos qué poder guarda.",
    "Bienvenido. Traé tu equipo; tengo las manos listas y la magia despierta.",
    "Pasá. Los bonus cambian, pero la paciencia también hace su magia.",
    "Mostrame tu equipo. A veces basta un encantamiento para despertar su poder.",
] as const;

const RARITY_ORDER: readonly ItemWeightRarity[] = ["Comun", "Magico", "Raro", "Epico", "Unico", "Ancestral"];
const RARITY_NAMES: Record<ItemWeightRarity, string> = {
    Comun: "Común", Magico: "Mágico", Raro: "Raro", Epico: "Épico", Unico: "Único", Ancestral: "Ancestral",
};

const RARITY_COMMENTS: Record<ItemWeightRarity, readonly string[]> = {
    Comun: [
        "Ahora es Común. Todavía queda magia por despertar en este equipo.",
        "Común, por ahora. El pedestal está listo si querés seguir intentándolo.",
    ],
    Magico: [
        "Ese brillo verde lo confirma: ahora es Mágico. Su energía empieza a despertar.",
        "Mágico. Ya se siente una chispa distinta entre mis manos.",
    ],
    Raro: [
        "Ahora es Raro. Mirá ese azul: sus bonus ya empiezan a hacerse notar.",
        "Raro. No todos los equipos responden así a un encantamiento.",
    ],
    Epico: [
        "Épico. Ese resplandor ámbar anuncia un poder digno de respeto.",
        "Ahora es Épico. Hasta el pedestal siente cómo vibra su energía.",
    ],
    Unico: [
        "Único. Ese rojo no aparece todos los días; cuidá bien este equipo.",
        "Ahora es Único. Hay poder de sobra en estos bonus.",
    ],
    Ancestral: [
        "Ancestral... incluso mis manos sienten su poder. Contemplá esa luz turquesa.",
        "Ahora es Ancestral. Pocas veces he visto responder así a este pedestal.",
    ],
};

const pick = (comments: readonly string[]) => comments[Math.floor(Math.random() * comments.length)];

const PLACEMENT_COMMENTS: Record<ItemWeightRarity, readonly string[]> = {
    Comun: [
        "Un equipo Común. Colocalo bien: veamos qué poder podemos despertar.",
        "Común... todo gran equipo empieza por algún lado. Mostrame sus bonus.",
    ],
    Magico: [
        "Mágico. Ese brillo verde me dice que ya trae algo de poder.",
        "Trajiste un equipo Mágico. Veamos cómo responde al pedestal.",
    ],
    Raro: [
        "Un equipo Raro. Interesante... ya siento su energía azul.",
        "Raro. Este merece que revisemos sus bonus con cuidado.",
    ],
    Epico: [
        "Épico. Ese brillo ámbar llama la atención hasta de un viejo encantador.",
        "Trajiste un equipo Épico. Acercalo; quiero sentir esa energía.",
    ],
    Unico: [
        "Único. Tratemos este equipo con el respeto que merece.",
        "Un equipo Único... ese rojo ya se siente entre mis manos.",
    ],
    Ancestral: [
        "Ancestral... no todos los días llega algo así a mi pedestal.",
        "Un equipo Ancestral. Esa luz turquesa guarda un poder extraordinario.",
    ],
};

export const getEncantadorWelcomeComment = () => pick(WELCOME_COMMENTS);

export const getEncantadorPlacementComment = (rarity: ItemWeightRarity | undefined): string | null =>
    rarity ? pick(PLACEMENT_COMMENTS[rarity]) : null;

/** A different selected item is not a rarity change; call only with one operation's before/after. */
export const getEncantadorRarityChangeComment = (before: ItemWeightRarity | undefined, after: ItemWeightRarity | undefined): string | null => {
    if (!after || before === after) return null;
    if (before && RARITY_ORDER.indexOf(after) < RARITY_ORDER.indexOf(before)) {
        return pick([
            `La energía retrocedió: ahora es ${RARITY_NAMES[after]}. Otro intento podría dar un resultado distinto.`,
            `Perdió parte de su poder y ahora es ${RARITY_NAMES[after]}. La magia también tiene sus caprichos.`,
        ]);
    }
    return pick(RARITY_COMMENTS[after]);
};
