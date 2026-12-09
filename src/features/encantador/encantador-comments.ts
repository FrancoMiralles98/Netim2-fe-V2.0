import type { ItemWeightRarity } from "netim2-shared";

const WELCOME_COMMENTS = [
    "Acercate, veamos si tu equipo tiene arreglo... mágico, claro.",
    "El pedestal está listo. Tu suerte... eso ya veremos.",
    "La magia nunca falla. Los materiales, a veces.",
    "Bienvenido. ¿Otra vez buscando ese bonus perfecto?",
    "Mostrame qué trajiste.",
] as const;

const ADDITION_SUCCESS_COMMENTS = [
    "¿Viste? Ahora imaginate lo que podría salir en el próximo intento.",
    "Bien, bien... ahora empieza a parecer un equipo decente.",
    "Perfecto. Aunque todavía le falta algo, ¿no creés?",
    "Un bonus nuevo. Dale, que todavía hay espacio para más.",
    "Qué maravilla. Ahora traeme más recursos y seguimos.",
    "La magia está de tu lado. Yo no desperdiciaría esta oportunidad.",
    "Mirá cómo brilla...",
] as const;

const ADDITION_FAILURE_COMMENTS = [
    "Falló. Pero tranquilo, tus bonus siguen ahí... por ahora.",
    "La magia dijo que no.",
    "Bueno... por lo menos no empeoró. Algo es algo.",
    "No salió. ¿Probamos otra vez o ya te rendiste?",
    "La magia no quiso colaborar. Quizás le caigas mal.",
    "El encantamiento falló.",
    "Qué pena... bueno, ¿tenés más materiales?",
    "La próxima puede salir.",
] as const;

const RARITY_ORDER: readonly ItemWeightRarity[] = ["Comun", "Magico", "Raro", "Epico", "Unico", "Ancestral"];
const RARITY_NAMES: Record<ItemWeightRarity, string> = {
    Comun: "Común", Magico: "Mágico", Raro: "Raro", Epico: "Épico", Unico: "Único", Ancestral: "Ancestral",
};

const RARITY_COMMENTS: Record<ItemWeightRarity, readonly string[]> = {
    Comun: [
        "Común... bueno, alguien tiene que empezar desde abajo.",
        "Común. Tranquilo, todavía hay margen para decepcionarnos.",
        "La magia respondió... con el mínimo esfuerzo.",
        "Bueno, al menos no puede bajar más de rareza.",
    ],

    Magico: [
        "Mágico. Ahora sí, un poquito de dignidad.",
        "Ese verde le queda bien. Aunque tampoco nos emocionemos.",
        "Mágico... algo es algo. ¿Seguimos?",
        "La magia empieza a despertar.",
        "Ya superamos lo básico.",
    ],

    Raro: [
        "Raro. Mirá vos, parece que hoy tenés algo de suerte.",
        "Ese azul empieza a gustarme. ¿Te animás a buscar algo mejor?",
        "Interesante... no esperaba tanto de ese equipo.",
        "Raro. No está mal, para alguien como vos.",
    ],

    Epico: [
        "Épico. Bueno, ahora sí estamos hablando de poder.",
        "Ese brillo ámbar... hasta yo tengo que reconocerlo.",
        "Nada mal. Aunque los verdaderos maestros buscan algo más.",
        "Épico... ¿quién diría que ese cacharro llegaría tan lejos?",
        "Esto ya tiene categoría.",
    ],

    Unico: [
        "Único... ahora sí que me estás haciendo trabajar.",
        "Ese rojo es precioso. Casi me dan ganas de quedármelo.",
        "Único. No todos llegan hasta acá.",
        "Ese poder no se ve todos los días. Disfrutalo mientras puedas.",
    ],

    Ancestral: [
        "Ancestral... imposible. Digo... exactamente como lo planeé.",
        "Ese turquesa... hasta los dioses deben estar mirando.",
        "Ancestral. Bueno, supongo que ya no puedo burlarme de tu equipo.",
        "Eso que tenés entre manos vale más que todo tu inventario.",
        "Ancestral... disfrutá el momento, no pienso repetir el milagro gratis.",
    ],
};

const pick = (comments: readonly string[]) => comments[Math.floor(Math.random() * comments.length)];

const PLACEMENT_COMMENTS: Record<ItemWeightRarity, readonly string[]> = {
    Comun: [
        "¿Esto trajiste? Bueno... de algún lado hay que empezar.",
        "Común. Mi pedestal ha visto mejores días.",
        "¿Seguro que querés gastar magia en esto?",
        "No te preocupes, hasta los peores equipos tienen esperanza.",
        "Bueno, por lo menos no me va a dar pena si sale mal.",
    ],

    Magico: [
        "Mágico. Al menos no viniste con las manos vacías.",
        "Ese verde tiene potencial. Poquito, pero tiene.",
        "Esto ya tiene algo de energía. Veamos si merece más.",
        "No está mal. He visto cosas peores... muchas.",
        "Interesante. Quizás podamos convertirlo en algo respetable.",
    ],

    Raro: [
        "Raro. Parece que por fin estás tomando esto en serio.",
        "Ese azul me gusta. Pero todavía podemos exigirle más.",
        "Un equipo Raro... ¿venís a mejorarlo o a presumir?",
        "No está nada mal. Casi parece de un aventurero competente.",
        "Raro. Ahora sí vale la pena gastar un poco de magia.",
        "Tiene potencial. La pregunta es si tenés los recursos.",
    ],

    Epico: [
        "Épico. Ah, por fin algo digno de mi pedestal.",
        "Ese ámbar... ya me estaba aburriendo de tanta chatarra.",
        "Un equipo Épico. ¿Querés poder o todavía más poder?",
        "Interesante. Esta vez hasta voy a prestar atención.",
        "Épico. No esperaba verte con algo tan decente.",
        "Un equipo respetable. Sería una pena dejarlo así.",
    ],

    Unico: [
        "Único... mirá vos, parece que te está yendo bien.",
        "Ese rojo es magnífico. Cuidado, podría encariñarme.",
        "Un equipo Único. ¿Seguro que querés arriesgar semejante belleza?",
        "Esto ya es cosa seria. Espero que sepas lo que hacés.",
        "Único. Me sorprende que todavía no lo hayas arruinado.",
        "Qué pieza tan exquisita... casi me da pena tocarla.",
    ],

    Ancestral: [
        "Ancestral... ¿de dónde sacaste semejante maravilla?",
        "Ese turquesa... cuidado, mi pedestal podría enamorarse.",
        "Un equipo Ancestral. Por primera vez, voy a cobrarte con respeto.",
        "Esto no es un simple equipo. ¿Y vos querés que lo toque?",
        "Ancestral... al fin trajiste algo que merece mis manos.",
        "Impresionante. Espero que no hayas venido a presumir solamente.",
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

/** Only call after a confirmed addition response, never for transport errors. */
export const getEncantadorAdditionComment = (
    outcome: "success" | "failed",
    before: ItemWeightRarity | undefined,
    after: ItemWeightRarity | undefined,
): string => {
    if (outcome === "failed") return pick(ADDITION_FAILURE_COMMENTS);
    const result = pick(ADDITION_SUCCESS_COMMENTS);
    const rarity = getEncantadorRarityChangeComment(before, after);
    return rarity ? `${result} ${rarity}` : result;
};
