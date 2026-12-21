import { IdMissionsList, type CharacterSession } from "netim2-shared";
import { getFirstMissionInstruction, tutorialTargetHints } from "./first-mission-tutorial";
import { getSelfKnowledgeInstruction, selfKnowledgeHints } from "./self-knowledge-tutorial";
import type { TutorialDefinition } from "./tutorial.types";
import { getBlacksmithInstruction, blacksmithHints } from "./blacksmith-tutorial";
import { getSpecialistInstruction, specialistHints } from "./specialist-tutorial";
import { getEnchanterInstruction, enchanterHints } from "./enchanter-tutorial";
import { getGoldsmithInstruction, goldsmithHints, goldsmithFragmentTips } from "./goldsmith-tutorial";

export const tutorialDefinitions: readonly TutorialDefinition[] = [
    {
        missionId: IdMissionsList.NOMBRE_TUTORIAL_5, title: "Tutorial orfebrería",
        steps: [{ id: "open-fragment", label: "Obtener piedra" }, { id: "insert", label: "Engarzar" }],
        hints: goldsmithHints, getInstruction: getGoldsmithInstruction,
        tips: [...goldsmithFragmentTips, {
            id: "goldsmith-slots-and-chance", instructionId: "insert", section: "orfebre", target: "goldsmith-insertion",
            title: "Antes de engarzar tu piedra", description: "Revisá la ranura y la probabilidad de éxito antes de confirmar.",
            stepByStep: true,
            details: [
                { label: "Ranuras del equipo", target: "goldsmith-slot", value: "Cada hilo conecta el equipo con una ranura. Una ranura vacía permite preparar una piedra; el hilo azul indica una piedra pendiente de engarzar. Una piedra engarzada ocupa esa ranura y no podés repetir la misma piedra en el equipo." },
                { label: "Chances de éxito", target: "goldsmith-success", value: "Este porcentaje indica la probabilidad de que la piedra quede engarzada y aporte su bonus. Cada intento consume la piedra. Si falla, puede quedar una piedra rota sin efecto en la ranura. La misión actual cuenta el intento, incluso si falla." },
            ],
        }],
    },
    {
        missionId: IdMissionsList.NOMBRE_TUTORIAL_4, title: "Consejos del encantador",
        steps: [{ id: "buy-add", label: "Comprar" }, { id: "add", label: "Añadir" }, { id: "buy-change", label: "Comprar" }, { id: "change", label: "Cambiar" }],
        hints: enchanterHints, getInstruction: getEnchanterInstruction,
        tips: [{
            id: "enchant-equipment-details", instructionId: "add", section: "encantador",
            target: "enchant-equipment-details", stepByStep: true,
            title: "Conocé tu equipo",
            description: "Estos datos ayudan a entender el resultado de los encantamientos.",
            details: [
                { label: "Rareza del equipo", target: "enchant-equipment-rarity", value: "Refleja la calidad de los bonus: su tier y qué tan cerca está su valor del máximo. Cuanto más raro es el equipo, más caro puede venderse en las tiendas. Pasá el cursor por el signo ? para ver más información." },
                { label: "ItemLv", target: "enchant-equipment-level", value: "Es el nivel interno del equipo y ajusta los valores de los bonus generados. A mayor ItemLv, mayores valores pueden alcanzar. El signo ? muestra una explicación con ejemplos." },
                { label: "Tipo de equipo", target: "enchant-equipment-type", value: "Indica si el equipo es Normal o Especial. Los equipos Especiales tienen mayores chances de obtener bonus de tiers altos. Pasá el cursor por el signo ? para conocer más detalles." },
            ],
        }, {
            id: "enchant-possible-bonuses", instructionId: "change", section: "encantador",
            target: "enchant-possible-bonuses",
            title: "Consultá los posibles bonus",
            description: "En Posibles bonus tenés la lista de bonus que puede obtener este equipo. Podés consultar sus tiers y rangos de valores antes de cambiar los bonus actuales.",
            details: [],
        }, ...["buy-change", "change"].map(instructionId => ({
            id: "enchant-added-bonus-explanation", instructionId, section: "encantador" as const,
            target: "enchant-added-bonus", stepByStep: true,
            title: "Conocé el bonus de tu equipo",
            description: "El bonus añadido muestra su efecto, su tier y el valor obtenido respecto al máximo.",
            details: [
                { label: "Nombre y valor del bonus", target: "enchant-added-name", value: "Este es el bonus de tu equipo. El nombre indica qué mejora y el número a su lado es el valor que aporta." },
                { label: "Tier del bonus", target: "enchant-added-tier", value: "La T seguida de un número indica el tier al que pertenece este bonus: T1, T2, T3 o T4. Su color también identifica el tier." },
                { label: "Porcentaje del valor máximo", target: "enchant-added-percentage", optional: true, value: "El porcentaje entre paréntesis compara el valor obtenido con el máximo de ese bonus y tier, ajustado al ItemLv del equipo. Por ejemplo, si obtuviste +5% y el máximo es +10%, aparece (50%). Un (100%) indica que obtuviste el máximo. Si aparece (-), el bonus es negativo." },
            ],
        }))],
    },
    {
        missionId: IdMissionsList.NOMBRE_TUTORIAL_1, title: "Un nuevo comienzo",
        steps: [{ id: "equip", label: "Equiparte" }, { id: "hunt", label: "Combatir" }, { id: "heal", label: "Curarte" }],
        hints: tutorialTargetHints, getInstruction: getFirstMissionInstruction,
    },
    {
        missionId: IdMissionsList.NOMBRE_TUTORIAL_2, title: "Conócete a ti mismo",
        steps: [{ id: "hunt", label: "Combatir" }, { id: "attributes", label: "Atributos" }],
        hints: { ...tutorialTargetHints, ...selfKnowledgeHints },
        getInstruction: getSelfKnowledgeInstruction,
        tips: [{
            id: "experience-points", instructionId: "attributes", section: "perfil", target: "experience",
            title: "La experiencia te da puntos",
            description: "Al completar las bolas de experiencia obtenés puntos para mejorar tu personaje.",
            details: [
                { label: "1.ª bola · 25%", value: "+1 punto de atributo" },
                { label: "2.ª bola · 50%", value: "+1 punto de atributo" },
                { label: "3.ª bola · 75%", value: "+1 punto de atributo" },
                { label: "4.ª bola · 100%", value: "+1 punto de habilidad" },
            ],
            footer: "La última bola también completa el nivel. Los puntos de atributo se asignan desde el Perfil.",
        }],
    },
    {
        missionId: IdMissionsList.NOMBRE_TUTORIAL_3, title: "Consejos del herrero",
        steps: [{ id: "upgrade", label: "Mejorar equipo" }],
        hints: blacksmithHints, getInstruction: getBlacksmithInstruction,
        tips: [{
            id: "forge-requirements", instructionId: "upgrade", section: "herrero", target: "forge-preview",
            placement: "left",
            stepByStep: true,
            title: "Antes de mejorar tu equipo",
            description: "Al colocar un equipo en el yunque, el panel muestra lo necesario para intentar su mejora.",
            details: [
                { label: "Costo en yang", target: "forge-cost", value: "Es el yang requerido para mejorar el equipo. El costo aumenta según la mejora y el nivel del ítem." },
                { label: "Materiales", target: "forge-materials", value: "Son los materiales requeridos para mejorar el equipo. Las mejoras más altas pueden exigir materiales adicionales." },
                { label: "Éxito", target: "forge-success", value: "Indica la probabilidad de que la mejora tenga éxito. Cuanto más alta sea la mejora, menores serán las chances de conseguirla." },
                { label: "Durabilidad", target: "forge-durability", value: "Si la mejora falla, el ítem puede perder durabilidad en vez de romperse. Cuanto menos durabilidad tenga, menor será esa probabilidad y mayor el riesgo de rotura." },
                { label: "Bonificadores", target: "forge-modifiers", placement: "above", value: "Hay materiales que aumentan las chances de mejora y/o protegen el ítem de ser destruido. Seleccioná un bonificador compatible antes de mejorar." },
            ],
            footer: "La misión avanza cuando la mejora de un equipo tiene éxito.",
        }],
    },
    {
        missionId: IdMissionsList.NACE_UN_ESPECIALISTA, title: "Nace un especialista",
        steps: [{ id: "speciality", label: "Especialidad" }, { id: "upgrade-skill", label: "Mejorar habilidad" }],
        hints: specialistHints, getInstruction: getSpecialistInstruction,
        tips: [{
            id: "skill-progression", instructionId: "upgrade-skill", section: "habilidades", target: "skill-points",
            stepByStep: true,
            title: "Conocé los valores de tu habilidad",
            description: "Revisá tus puntos, los valores actuales y la mejora prevista de la habilidad.",
            details: [
                { label: "Puntos disponibles", target: "skill-points", value: "Son los puntos que tenés para mejorar tus habilidades. Obtenés uno al completar la última bola de experiencia y subir de nivel." },
                { label: "Valor actual y siguiente nivel", target: "skill-base-values", optional: true, value: "El valor en azul o naranja indica el daño actual de la habilidad. El verde muestra el valor que tendrá en el siguiente nivel." },
                { label: "Escalado de la habilidad", target: "skill-damage-scaling", optional: true, value: "Muestra cómo aumenta el daño con tus atributos y estadísticas, y con cuáles tiene más afinidad. Al terminar, pasá el cursor por Escalado para ver el detalle." },
            ],
        }],
    },
];

export const getActiveTutorial = (character: Pick<CharacterSession, "mission_option">) => {
    const active = tutorialDefinitions.flatMap(definition => {
        if (character.mission_option.idMissionsDone.includes(definition.missionId)) return [];
        const attempt = character.mission_option.missionsInProgress.find(progress => progress.missionId === definition.missionId);
        return attempt ? [{ definition, attempt }] : [];
    });
    // Las misiones por nivel pueden coexistir: acompaña la última que el jugador aceptó.
    active.sort((a, b) => (Number(b.attempt.startedAt) || 0) - (Number(a.attempt.startedAt) || 0));
    return active[0] ?? null;
};
