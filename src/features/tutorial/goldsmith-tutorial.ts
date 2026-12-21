import { IdItem, type CharacterSession, type InventoryItem, type MissionListEntry } from "netim2-shared";
import type { TutorialInstruction, TutorialTipDefinition } from "./tutorial.types";

// El fragmento se recibe en el Orfebre y también puede consultarse desde Perfil.
// Compartir el ID recuerda el consejo entre pantallas y pasos del mismo intento.
export const goldsmithFragmentTips: readonly TutorialTipDefinition[] = (["perfil", "orfebre"] as const).flatMap(section =>
    ["open-fragment", "insert"].map(instructionId => ({
        id: "goldsmith-received-items", instructionId, section, target: "goldsmith-fragment",
        title: "Obtuviste un Fragmento Superficial Netim",
        description: "Este ítem se puede obtener de los Netims. Al abrirlo podés conseguir piedras con diferentes bonus para tu equipo.",
        stepByStep: true,
        details: [
            { label: "Fragmento Superficial Netim", target: "goldsmith-fragment", value: "Este ítem se puede obtener de los Netims. Guardá los fragmentos que consigas para obtener piedras con las que mejorar tu equipo." },
            { label: "Piedras con diferentes bonus", target: "goldsmith-fragment", value: "Al abrir un fragmento podés conseguir una piedra con diferentes bonus. Seleccioná el ítem y pulsá Abrir; después llevá la piedra al Orfebre para engarzarla en un equipo con ranuras libres." },
            { label: "Tu equipo tiene una ranura libre", target: "goldsmith-inventory-slot-equipment", optional: true, value: "Este equipo tiene una ranura vacía: ese espacio significa que podés engarzar una piedra para que aporte sus bonus. Después de abrir el fragmento, colocá el equipo en el Orfebre y añadí la piedra para preparar el engarce." },
        ],
    })),
);

type Equipment = Extract<InventoryItem, { type: "equip" }>;
export const isUsableGoldsmithStone = (item: InventoryItem) => item.type === "utility"
    && item.type_utility === "piedra" && item.idItem !== 0 && item.cantidad > 0;

/** Las ranuras llenas, las piedras rotas y los duplicados no sirven para este intento. */
export const getGoldsmithInventoryTargets = (item: InventoryItem, atGoldsmith = false, equipment?: Equipment): string | undefined => {
    if (item.type === "utility" && item.type_utility === "chest" && item.idItem === IdItem.FRAGMENTO_SUPERFICIAL_NETIM && item.cantidad > 0) return "goldsmith-fragment";
    if (!atGoldsmith) return undefined;
    if (item.type === "equip" && item.slot > item.piedras.length) return "goldsmith-equipment";
    if (isUsableGoldsmithStone(item) && equipment && equipment.slot > equipment.piedras.length
        && !equipment.piedras.some(stone => stone.idItem === item.idItem)) return "goldsmith-stone";
    return undefined;
};

export const getGoldsmithInstruction = (mission: MissionListEntry, character?: CharacterSession): TutorialInstruction | null => {
    if (mission.status === "ready_to_claim") return {
        id: "complete", title: "¡Primer intento de engarce completado!",
        description: "Ya realizaste tu primer intento. Revisá el resultado en el equipo y abrí Misiones para reclamar tus recompensas.",
        section: "misiones", action: "Ver misión completada", targets: ["mission-journal"],
    };
    if (mission.status !== "in_progress" || !mission.progress) return null;
    const progress = mission.progress;
    const objectives = mission.sequentialSteps
        ? mission.steps.find(step => step.id === progress.activeStepId)?.objectives ?? []
        : mission.steps.flatMap(step => step.objectives);
    const objective = objectives.find(objective =>
        (progress.objectivesProgress.find(entry => entry.objectiveId === objective.id)?.count ?? 0) < objective.quantity);
    if (objective?.type !== "action") return null;
    const event = objective.action.event;
    if (event !== "try_equipment_stone_added" && event !== "equipment_stone_added" && event !== "chest_opened") return null;
    const count = progress.objectivesProgress.find(entry => entry.objectiveId === objective.id)?.count ?? 0;
    const counter = { count: Math.min(count, objective.quantity), total: objective.quantity };
    const hasStone = character?.inventario.some(item => isUsableGoldsmithStone(item)
        && (!('stoneId' in objective.action) || objective.action.stoneId === undefined || item.idItem === objective.action.stoneId));
    const hasFragment = character?.inventario.some(item => item.idItem === IdItem.FRAGMENTO_SUPERFICIAL_NETIM && item.type === "utility" && item.type_utility === "chest" && item.cantidad > 0);

    if (event === "chest_opened" || (character && !hasStone)) {
        if (!hasFragment && character) return {
            id: "open-fragment", title: "Conseguí otro fragmento Netim",
            description: "No te quedan piedras ni fragmentos para abrir. Podés conseguir Fragmentos Superficiales Netim al combatir contra Netims y abrirlos para obtener piedras.",
            section: "explorar", action: "Ir a Explorar", targets: ["explore"], progress: counter,
            contextualMessages: { explore: { title: "Buscá fragmentos Netim", description: "Entrá a Explorar para conseguir más fragmentos de los Netims. Después abrilos desde tu inventario." } },
        };
        return {
            id: "open-fragment", title: "Abrí tu fragmento Netim",
            description: "Entrá al Perfil y buscá el Fragmento Superficial Netim en tu inventario. Abrí uno para obtener una piedra.",
            section: "perfil", action: "Ir al inventario", targets: ["goldsmith-open-fragment", "goldsmith-fragment", "inventory", "profile"],
            contextualMessages: {
                profile: { title: "Abrí el Perfil", description: "Entrá al Perfil para encontrar el fragmento que recibiste con la misión." },
                inventory: { title: "Buscá el fragmento Netim", description: "Seleccioná el Fragmento Superficial Netim en tu inventario." },
                "goldsmith-fragment": { title: "Seleccioná el fragmento", description: "Hacé clic en el fragmento resaltado para abrir sus acciones." },
                "goldsmith-open-fragment": { title: "Abrí un fragmento", description: "Pulsá Abrir para obtener una piedra. Cerrá la ventana de recompensas cuando termine la apertura." },
            },
        };
    }

    return {
        id: "insert", title: "Engarzá una piedra en tu equipo",
        description: "Visitá al Orfebre, colocá un equipo con una ranura libre y añadí una piedra. Revisá las chances antes de confirmar el engarce.",
        section: "orfebre", action: "Ir al Orfebre", progress: counter,
        targets: ["goldsmith-insert", "goldsmith-add-stone", "goldsmith-stone", "goldsmith-place", "goldsmith-equipment", "goldsmith-inventory", "goldsmith"],
        contextualMessages: {
            goldsmith: { title: "Visitá al Orfebre", description: "Ya tenés una piedra. Abrí el taller del Orfebre para preparar el engarce." },
            "goldsmith-inventory": { title: "Elegí un equipo con ranuras", description: "Buscá un equipo con una ranura libre. Si está equipado, primero desequipalo desde el Perfil." },
            "goldsmith-equipment": { title: "Seleccioná el equipo", description: "Abrí las acciones del equipo resaltado: tiene espacio para una piedra." },
            "goldsmith-place": { title: "Colocá el equipo en el artefacto", description: "Pulsá Añadir al orfebre. Los hilos mostrarán sus ranuras." },
            "goldsmith-stone": { title: "Seleccioná tu piedra", description: "Abrí las acciones de la piedra resaltada en el inventario." },
            "goldsmith-add-stone": { title: "Prepará la piedra", description: "Pulsá Añadir piedra para colocarla en la primera ranura libre. Todavía no se consume." },
            "goldsmith-insert": { title: "Confirmá el engarce", description: "Revisá el porcentaje de éxito y pulsá Añadir piedra junto a la ranura. La piedra se consume al intentarlo y puede romperse si falla." },
        },
    };
};

export const goldsmithHints: Readonly<Record<string, string>> = {
    profile: "Abrí el Perfil para encontrar el fragmento Netim.",
    inventory: "Buscá el Fragmento Superficial Netim en el inventario.",
    "goldsmith-fragment": "Seleccioná el fragmento para ver sus acciones.",
    "goldsmith-open-fragment": "Pulsá Abrir para obtener una piedra.",
    explore: "Los Netims pueden darte fragmentos que contienen piedras.",
    goldsmith: "Visitá al Orfebre para preparar el engarce.",
    "goldsmith-inventory": "Elegí un equipo con una ranura libre.",
    "goldsmith-equipment": "Seleccioná el equipo resaltado.",
    "goldsmith-place": "Pulsá Añadir al orfebre para colocar el equipo.",
    "goldsmith-stone": "Seleccioná una piedra compatible con el equipo.",
    "goldsmith-add-stone": "Colocá la piedra en la primera ranura disponible.",
    "goldsmith-insert": "Revisá las chances y confirmá el intento de engarce.",
    "mission-journal": "Abrí Misiones para reclamar las recompensas del tutorial.",
};
