import { IdMob, type MissionListEntry } from "netim2-shared";
import type { TutorialInstruction } from "./tutorial.types";

export const firstMissionInstructions: Record<"equip" | "hunt" | "heal" | "complete", TutorialInstruction> = {
    equip: {
        id: "equip", title: "Prepará tu arma",
        description: "Abrí el Perfil para equiparte un arma.",
        section: "perfil", action: "Ir al inventario",
        targets: ["equip-weapon", "unequip-weapon", "inventory-weapon", "equipped-weapon", "inventory", "profile"],
        contextualMessages: {
            profile: { title: "Abrí el Perfil", description: "Entrá al Perfil para preparar tu arma." },
            inventory: { title: "Buscá un arma", description: "Elegí un arma que puedas usar en tu inventario." },
            "inventory-weapon": { title: "Seleccioná tu arma", description: "Hacé clic en el arma resaltada para abrir sus acciones." },
            "equip-weapon": { title: "Equipá el arma", description: "Pulsá Equipar para colocar el arma en tu equipo." },
            "equipped-weapon": { title: "Ya tenés un arma equipada", description: "El objetivo sigue pendiente. Abrí las acciones del arma equipada." },
            "unequip-weapon": { title: "Retirá el arma", description: "Pulsá Desequipar. Después podrás equiparla nuevamente para registrar el objetivo." },
        },
    },
    hunt: {
        id: "hunt", title: "Tu primer combate",
        description: "Entrá a Explorar para enfrentarte a un Perro Salvaje.",
        section: "explorar", action: "Ir a Explorar",
        targets: ["fight-confirm", "fight-dog", "wild-dog", "travel-city1", "explore"],
        contextualMessages: {
            explore: { title: "Abrí Explorar", description: "Entrá a Explorar para buscar tu primer enemigo." },
            "travel-city1": { title: "Viajá a Afueras de la ciudad", description: "Seleccioná esta zona para encontrar al Perro Salvaje." },
            "wild-dog": { title: "Seleccioná al Perro Salvaje", description: "Abrí la ficha del enemigo resaltado." },
            "fight-dog": { title: "Prepará el combate", description: "Pulsá Pelear para elegir cuántos enemigos enfrentar." },
            "fight-confirm": { title: "Confirmá tu primer combate", description: "Dejá la cantidad en 1 y confirmá para enfrentarte al Perro Salvaje." },
        },
    },
    heal: {
        id: "heal", title: "Recuperá tus fuerzas",
        description: "Volvé al Perfil para recuperar vida con tus pociones.",
        section: "perfil", action: "Ir a curación",
        targets: ["quick-heal-confirm", "quick-heal", "profile"],
        contextualMessages: {
            profile: { title: "Volvé al Perfil", description: "Entrá al Perfil para recuperar vida después del combate." },
            "quick-heal": { title: "Abrí la curación rápida", description: "Pulsá el icono junto a Inventario. Necesitás pociones y vida por recuperar." },
            "quick-heal-confirm": { title: "Confirmá la curación", description: "Pulsá Recuperar para usar las pociones disponibles." },
        },
    },
    complete: {
        id: "complete", title: "¡Primer entrenamiento completado!",
        description: "Ya aprendiste a equiparte, combatir y recuperar vida. Abrí Misiones para entregar Un nuevo comienzo y reclamar sus recompensas.",
        section: "misiones", action: "Ver misión completada", targets: ["mission-journal"],
    },
};

/** Las indicaciones acompañan al objetivo activo confirmado por el servidor. */
export const getFirstMissionInstruction = (mission: MissionListEntry): TutorialInstruction | null => {
    if (mission.status === "ready_to_claim") return firstMissionInstructions.complete;
    if (mission.status !== "in_progress" || !mission.progress) return null;
    const progress = mission.progress;
    const objectives = mission.sequentialSteps
        ? mission.steps.find(step => step.id === progress.activeStepId)?.objectives ?? []
        : mission.steps.flatMap(step => step.objectives);
    const objective = objectives.find(objective =>
        (progress.objectivesProgress.find(entry => entry.objectiveId === objective.id)?.count ?? 0) < objective.quantity);
    if (objective?.type === "action") {
        if (objective.action.event === "item_equipped") return firstMissionInstructions.equip;
        if (objective.action.event === "character_healed") return firstMissionInstructions.heal;
    }
    if (objective?.type === "hunt" && "mobIds" in objective.target && objective.target.mobIds.includes(IdMob.PERRO_SALVAJE)) {
        return firstMissionInstructions.hunt;
    }
    return null;
};

export const tutorialTargetHints: Record<string, string> = {
    profile: "Abrí Perfil para continuar.",
    inventory: "Buscá un arma que puedas usar en el inventario.",
    "inventory-weapon": "Hacé clic en el arma resaltada para abrir sus acciones.",
    "equip-weapon": "Elegí Equipar. El paso avanza cuando el servidor confirme la acción.",
    "equipped-weapon": "Ya tenés un arma equipada. Si el objetivo sigue pendiente, abrí sus acciones para desequiparla y volver a equiparla.",
    "unequip-weapon": "Desequipá el arma y después volvé a equiparla desde el inventario.",
    explore: "Abrí Explorar para encontrar al Perro Salvaje.",
    "travel-city1": "Viajá a Afueras de la ciudad.",
    "wild-dog": "Seleccioná al Perro Salvaje para ver su ficha.",
    "fight-dog": "Pulsá Pelear para preparar el combate.",
    "fight-confirm": "Dejá la cantidad en 1 y confirmá el combate.",
    "quick-heal": "Pulsá este icono y confirmá la curación. Necesitás pociones y vida por recuperar.",
    "mission-journal": "Abrí Misiones y reclamá las recompensas del tutorial.",
};
