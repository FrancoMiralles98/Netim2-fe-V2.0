import type { MissionListEntry } from "netim2-shared";
import type { TutorialInstruction } from "./tutorial.types";

export const getBlacksmithInstruction = (mission: MissionListEntry): TutorialInstruction | null => {
    if (mission.status === "ready_to_claim") return {
        id: "complete", title: "¡Equipo mejorado!",
        description: "Completaste Consejos del herrero. Abrí Misiones para entregar la misión y reclamar tus recompensas.",
        section: "misiones", action: "Ver misión completada", targets: ["mission-journal"],
    };
    if (mission.status !== "in_progress" || !mission.progress) return null;
    const progress = mission.progress;
    const objectives = mission.sequentialSteps
        ? mission.steps.find(step => step.id === progress.activeStepId)?.objectives ?? []
        : mission.steps.flatMap(step => step.objectives);
    const objective = objectives.find(objective =>
        (progress.objectivesProgress.find(entry => entry.objectiveId === objective.id)?.count ?? 0) < objective.quantity);
    if (objective?.type !== "action" || objective.action.event !== "equipment_upgraded") return null;
    const count = progress.objectivesProgress.find(entry => entry.objectiveId === objective.id)?.count ?? 0;
    return {
        id: "upgrade", title: "Mejorá un equipo en la forja",
        description: "Visitá al Herrero para mejorar un equipo.",
        section: "herrero", action: "Ir al Herrero",
        targets: ["forge-upgrade", "forge-place", "forge-equipment", "forge-inventory", "blacksmith"],
        progress: { count: Math.min(count, objective.quantity), total: objective.quantity },
        contextualMessages: {
            blacksmith: { title: "Visitá al Herrero", description: "Abrí el taller del Herrero para continuar." },
            "forge-inventory": { title: "Elegí un equipo", description: "Buscá un equipo que se pueda mejorar. Si está equipado, primero desequipalo desde el Perfil." },
            "forge-equipment": { title: "Seleccioná el equipo", description: "Abrí las acciones del equipo resaltado en el inventario." },
            "forge-place": { title: "Colocá el equipo en la forja", description: "Pulsá Colocar en forja para llevar el equipo al yunque." },
            "forge-upgrade": { title: "Intentá la mejora", description: "El equipo ya está en el yunque. Revisá el costo y los materiales; pulsá Mejorar. La misión requiere una mejora exitosa." },
        },
    };
};

export const blacksmithHints: Readonly<Record<string, string>> = {
    blacksmith: "Abrí el taller del Herrero para mejorar tu equipo.",
    "forge-inventory": "Elegí un equipo que todavía se pueda mejorar. Si lo tenés equipado, primero desequipalo desde el Perfil.",
    "forge-equipment": "Abrí las acciones del equipo resaltado.",
    "forge-place": "Elegí Colocar en forja para llevar el equipo al yunque y consultar la mejora.",
    "forge-upgrade": "Revisá que tengas el yang y los materiales necesarios. Pulsá Mejorar para intentar subir la mejora del equipo.",
    "mission-journal": "Abrí Misiones y reclamá las recompensas de Consejos del herrero.",
};
