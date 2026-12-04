import type { ForgeUpgradeOutcome } from "netim2-shared";

const WELCOME_COMMENTS = [
    "Pasá, que el yunque todavía está caliente. ¿Qué vamos a mejorar hoy?",
    "Bienvenido a mi forja. Traé tu equipo y veamos de qué está hecho.",
    "¿Venís por una mejora? Llegaste justo: hoy tengo buen pulso. Creo.",
    "Acercate al fuego. Hasta el mejor guerrero necesita un buen herrero.",
    "¿Otra visita? Mostrame ese equipo antes de que se enfríe el martillo.",
    "Bienvenido. Yo pongo el martillo; vos, los materiales y la fe.",
] as const;

export const getForgeWelcomeComment = () => WELCOME_COMMENTS[Math.floor(Math.random() * WELCOME_COMMENTS.length)];

const FORGE_COMMENTS: Record<ForgeUpgradeOutcome, readonly string[]> = {
    success: [
        "¿Viste? Y vos dudando de mí.",
        "Ahora que salió... no vas a parar acá, ¿no?",
        "Ahora sí tenés un objeto digno de mostrar.",
        "¿Otra? Aprovechá antes de que se me pase la racha.",
        "No te acostumbres, eh.",
        "Una más y después vemos... te prometo.",
        "Si salió esta, la próxima está regalada.",
        "¿Te conformás con eso? Pensé que querías algo bueno.",
        "Ya que llegaste hasta acá, sería cobarde frenar.",
        "Una más. ¿Qué podría malir sal?",
    ],
    destroyed: [
        "Te prometo que yo soy bueno para estas cosas.",
        "Doy lo mejor de mi, pero tampoco hago milagros.",
        "Mirá el lado bueno: ya no ocupa espacio en el inventario.",
    ],
    durability_loss: [
        "La próxima seguro sube. Fuente: yo.",
        "Sobrevivió. Yo lo llamaría victoria.",
        "Bueno... ahora tenés una versión más humilde.",
        "Un golpecito más y lo juntábamos con pala.",
        "Está un poco peor... pero sigue siendo tuyo.",
        "¿Durabilidad? Detalles.",
        "No quedó mejor, pero podría haber quedado mucho peor.",
        "Eso crujió feo... mejor no preguntes.",
        "Mirá, mientras no se parta en dos, seguimos.",
        "Todavía sirve. Creo.",
        "Unas marcas le dan personalidad.",
        "Está más frágil, pero también más... exclusivo.",
    ],
    protected_failure: [
        "Yo que vos no pruebo tanto la paciencia de los dioses.",
        "Hoy la bendición hizo más trabajo que yo.",
        "Menos mal que venías preparado.",
        "Ese objeto tiene más suerte que vos.",
        "La protección funcionó. Mi martillo también, técnicamente.",
        "Sin esa protección estarías llorando ahora mismo.",
        "Hoy alguien allá arriba te quiere bastante.",
    ],
    downgraded: [
        "Bueno... Por lo menos sigue entero jejeje.",
        "¿Te acordás del nivel anterior? Bueno, volvió.",
        "No todo puede ser progreso en esta vida.",
        "Pensalo como una oportunidad para volver a mejorarlo.",
        "Sigue entero. No seas desagradecido.",
    ],
};

export const getForgeComment = (outcome: ForgeUpgradeOutcome) => {
    const comments = FORGE_COMMENTS[outcome];
    return comments[Math.floor(Math.random() * comments.length)];
};
