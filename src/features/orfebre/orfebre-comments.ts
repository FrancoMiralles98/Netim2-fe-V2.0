import type { CleanStonesResponse, ExtractStoneResponse, InsertStoneResponse, RerollStoneSlotsResponse } from "netim2-shared";

const WELCOME_COMMENTS = [
    "Bienvenido. ¿Venís a darle un poco más de brillo a ese equipo?",
    "Acercate. Las piedras guardan poder... si sabemos dónde ponerlas.",
    "Pasá, tengo las herramientas listas. ¿Engarzamos algo hoy?",
    "Bienvenido a mi taller. Mostrame tu equipo y elegimos por dónde empezar.",
    "¿Una piedra nueva o una que ya no quiere salir? Para eso estoy.",
    "Llegaste justo. Hoy tengo pulso de artista y paciencia de orfebre.",
] as const;

export const getOrfebreWelcomeComment = () => WELCOME_COMMENTS[Math.floor(Math.random() * WELCOME_COMMENTS.length)];

type OrfebreEvent = InsertStoneResponse["event"]["type"] | ExtractStoneResponse["event"]["type"] | CleanStonesResponse["event"]["type"] | RerollStoneSlotsResponse["event"]["type"];

const COMMENTS: Record<OrfebreEvent, readonly string[]> = {
    stone_slots_rerolled: [
        "Listo. Las ranuras están listas para un nuevo comienzo.",
        "El equipo tiene una nueva distribución. Veamos qué piedras elegís ahora.",
    ],
    stone_inserted: [
        "Entró como si hubiera nacido para estar ahí.",
        "¿Viste? Cuando traés buen material, yo hago magia.",
        "Quedó preciosa. Ahora no me digas que vas a parar acá.",
        "Una menos. ¿Cuántas ranuras te quedan?",
        "Así sí. Ahora empieza a parecer un equipo serio.",
        "Bien engarzada. No la saques por capricho después.",
        "Quedó tan bien que hasta me daría pena que la reemplaces.",
        "Esta salió limpia. Aprovechá que tengo buen pulso hoy.",
    ],
    stone_insert_failed: [
        "Bueno... ahora tenés una piedra más pequeña. Mucho más pequeña.",
        "La piedra no aguantó la presión. Literalmente.",
        "¿Era cara? Decime que no era cara.",
        "Ups... espero que no le tuvieras cariño.",
        "Yo puse el pulso. La piedra puso la fragilidad.",
        "No todas las piedras nacieron para ser engarzadas.",
        "¿Otra? Esta vez prometo mirarla con más cariño.",
    ],
    stone_extracted: [
        "Intacta. Eso sí que es saber cuándo retirarse.",
        "Recuperada entera. Hoy estamos finos.",
        "¿Ves? Sacarla también tiene su arte.",
        "Salió perfecta. Ahora tratá de no romperla en otra cosa.",
        "Una extracción de manual.",
        "Ni una marca. Después dicen que cobro caro.",
        "Listo. Piedra recuperada y reputación intacta.",
        "Con este pulso podría operar dragones.",
    ],
    stone_extraction_failed: [
        "La piedra decidió quedarse. Después cambió de opinión violentamente.",
        "No pude salvarla. Al menos el equipo no explotó.",
        "Eso estaba más pegado de lo que parecía.",
        "Se resistió hasta el final. Admirable, inútil, pero admirable.",
        "Ahora entiendo por qué no quería salir.",
        "No la recuperamos, pero aprendimos algo: estaba muy bien puesta.",
        "La próxima traeme una piedra con menos apego al equipo.",
    ],
    broken_stones_cleaned: [
        "Listo. Borramos toda evidencia del desastre.",
        "Como nueva. Nadie tiene por qué saber lo que pasó acá.",
        "Fuera los restos. Ahora intentemos no repetir la historia.",
        "Ranura limpia. ¿Otra piedra para romper?",
        "Ahí tenés espacio otra vez. Elegí mejor esta vez.",
        "Ni un fragmento quedó. Profesionalismo.",
        "Todo despejado. Volvemos a tentar a la suerte.",
        "Ranura libre. Dale, que seguro esta vez sale.",
    ],
};

export const getOrfebreComment = (event: OrfebreEvent) => {
    const comments = COMMENTS[event];
    return comments[Math.floor(Math.random() * comments.length)];
};
