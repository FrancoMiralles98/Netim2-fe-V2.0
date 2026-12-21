import type { CharacterSession, MissionListEntry } from "netim2-shared";
import type { TutorialInstruction } from "./tutorial.types";

export const getSpecialistInstruction = (mission: MissionListEntry, character?: Pick<CharacterSession, "especialidad">): TutorialInstruction | null => {
    if (mission.status === "ready_to_claim") return {
        id: "complete", title: "¡Nació un especialista!",
        description: "Completaste Nace un especialista. Abrí Misiones para reclamar tus recompensas.",
        section: "misiones", action: "Ver misión completada", targets: ["mission-journal"],
    };
    if (mission.status !== "in_progress" || !mission.progress) return null;
    const progress = mission.progress;
    const objectives = mission.sequentialSteps
        ? mission.steps.find(step => step.id === progress.activeStepId)?.objectives ?? []
        : mission.steps.flatMap(step => step.objectives);
    const objective = objectives.find(objective =>
        (progress.objectivesProgress.find(entry => entry.objectiveId === objective.id)?.count ?? 0) < objective.quantity);
    if (objective?.type !== "action" || objective.action.event !== "skill_upgraded") return null;
    if (!character?.especialidad) return {
        id: "speciality", title: "Descubrí tu especialidad",
        description: "Abrí Habilidades para conocer las especialidades de tu raza.",
        section: "habilidades", action: "Ir a Habilidades",
        targets: ["speciality-preview-back", "speciality-choose", "speciality-preview", "speciality-options", "skills-nav"],
        contextualMessages: {
            "skills-nav": { title: "Abrí Habilidades", description: "Entrá a Habilidades para conocer tus especialidades." },
            "speciality-options": { title: "Compará las especialidades", description: "Seleccioná la especialidad que te interese para consultar su información." },
            "speciality-preview": { title: "Revisá la vista previa", description: "Pulsá Vista previa para explorar las habilidades de esta especialidad antes de elegirla." },
            "speciality-preview-back": { title: "Explorá sus habilidades", description: "Seleccioná las habilidades para conocer sus efectos. Cuando termines, pulsá Volver." },
            "speciality-choose": { title: "Elegí tu especialidad", description: "Si esta especialidad te interesa, pulsá Elegir. También podés comparar otra opción antes de decidir." },
        },
    };
    const count = progress.objectivesProgress.find(entry => entry.objectiveId === objective.id)?.count ?? 0;
    return {
        id: "upgrade-skill", title: "Mejorá tu primera habilidad",
        description: "Abrí Habilidades para mejorar una habilidad de tu especialidad.",
        section: "habilidades", action: "Ir a Habilidades",
        targets: ["skill-upgrade", "skill-progression", "skill-selection", "skill-points", "skills-nav"],
        progress: { count: Math.min(count, objective.quantity), total: objective.quantity },
        contextualMessages: {
            "skills-nav": { title: "Abrí Habilidades", description: "Entrá a Habilidades para mejorar una de tus técnicas." },
            "skill-selection": { title: "Seleccioná una habilidad", description: "Elegí la habilidad que quieras mejorar para consultar su progresión." },
            "skill-points": { title: "Revisá tus puntos", description: "Estos son tus puntos de habilidad disponibles. Obtenés uno al completar un nivel de experiencia." },
            "skill-progression": { title: "Revisá los requisitos", description: "Consultá el siguiente nivel y su costo. Necesitás los puntos o materiales indicados para habilitar la mejora." },
            "skill-upgrade": { title: "Mejorá la habilidad", description: "Revisá el costo de la habilidad seleccionada y pulsá Subir de nivel para aplicar la mejora." },
        },
    };
};

export const specialistHints: Readonly<Record<string, string>> = {
    "skills-nav": "Abrí Habilidades para continuar con tu especialidad.",
    "speciality-options": "Podés cambiar la especialidad seleccionada para comparar las opciones de tu raza.",
    "speciality-preview": "Pulsá Vista previa para explorar las habilidades de esta especialidad sin elegirla todavía.",
    "speciality-preview-back": "Seleccioná las habilidades para ver sus efectos. Cuando termines, pulsá Volver para elegir o comparar otra especialidad.",
    "speciality-choose": "Si esta especialidad te interesa, pulsá Elegir para confirmarla. También podés cambiar de opción y revisar otra vista previa.",
    "skill-selection": "Elegí qué habilidad querés mejorar. Revisá su descripción y los requisitos del siguiente nivel.",
    "skill-points": "Estos son tus puntos de habilidad disponibles. Obtenés uno al completar el nivel de experiencia.",
    "skill-upgrade": "Pulsá Subir de nivel para mejorar la habilidad seleccionada y pagar el costo indicado.",
    "mission-journal": "Abrí Misiones para reclamar las recompensas de Nace un especialista.",
};
