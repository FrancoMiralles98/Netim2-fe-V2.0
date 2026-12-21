import { IdMob, type MissionListEntry } from "netim2-shared";
import type { TutorialInstruction } from "./tutorial.types";

/** Sigue los objetivos y sus cantidades reales, tanto en misiones secuenciales como abiertas. */
export const getSelfKnowledgeInstruction = (mission: MissionListEntry): TutorialInstruction | null => {
    if (mission.status === "ready_to_claim") return {
        id: "complete", title: "¡Entrenamiento completado!",
        description: "Completaste los objetivos de Conócete a ti mismo. Abrí Misiones para entregar la misión y reclamar tus recompensas.",
        section: "misiones", action: "Ver misión completada", targets: ["mission-journal"],
    };
    if (mission.status !== "in_progress" || !mission.progress) return null;
    const progress = mission.progress;
    const objectives = mission.sequentialSteps
        ? mission.steps.find(step => step.id === progress.activeStepId)?.objectives ?? []
        : mission.steps.flatMap(step => step.objectives);
    const objective = objectives.find(objective =>
        (progress.objectivesProgress.find(entry => entry.objectiveId === objective.id)?.count ?? 0) < objective.quantity);
    if (!objective) return null;
    const count = progress.objectivesProgress.find(entry => entry.objectiveId === objective.id)?.count ?? 0;
    const counter = { count: Math.min(count, objective.quantity), total: objective.quantity };
    if (objective.type === "hunt" && "mobIds" in objective.target && objective.target.mobIds.includes(IdMob.PERRO_SALVAJE)) return {
        id: "hunt", title: "Enfrentate a varios enemigos",
        description: "Podés luchar contra varios enemigos a la vez. Entrá a Explorar para preparar el combate.",
        section: "explorar", action: "Ir a Explorar",
        targets: ["fight-quantity-two", "fight-confirm", "fight-dog", "wild-dog", "travel-city1", "explore"], progress: counter,
        contextualMessages: {
            explore: { title: "Abrí Explorar", description: "Entrá a Explorar para preparar un combate contra dos enemigos." },
            "travel-city1": { title: "Viajá a Afueras de la ciudad", description: "Entrá a esta zona para encontrar Perros Salvajes." },
            "wild-dog": { title: "Seleccioná al Perro Salvaje", description: "Abrí la ficha del enemigo resaltado." },
            "fight-dog": { title: "Prepará el combate", description: "Pulsá Pelear para elegir la cantidad de enemigos." },
            "fight-quantity-two": { title: "Elegí dos enemigos", description: "En Cantidad de enemigos, elegí 2 para enfrentarte a ambos al mismo tiempo." },
            "fight-confirm": { title: "Confirmá el combate", description: "Con la cantidad en 2, confirmá para luchar contra ambos Perros Salvajes." },
        },
    };
    if (objective.type === "action" && objective.action.event === "attribute_point_allocated") {
        const attribute = objective.action.attribute;
        return {
            id: "attributes", title: "Mejorá tus atributos",
            description: "Abrí el Perfil para asignar un punto de atributo.",
            section: "perfil", action: "Ir a Atributos",
            targets: attribute ? [`attribute-${attribute}`, "attributes", "profile"] : ["attributes", "profile"], progress: counter,
            contextualMessages: {
                profile: { title: "Abrí el Perfil", description: "Entrá al Perfil para consultar tus puntos de atributo." },
                attributes: { title: "Asigná un punto de atributo", description: attribute ? `Consultá los beneficios de ${attribute} y pulsá su icono de aumento.` : "Consultá los beneficios de los atributos y pulsá el icono de aumento del que quieras mejorar." },
                ...(attribute ? { [`attribute-${attribute}`]: { title: `Mejorá ${attribute}`, description: `Pulsá el icono resaltado para asignar un punto a ${attribute}.` } } : {}),
            },
        };
    }
    return null;
};

export const selfKnowledgeHints: Readonly<Record<string, string>> = {
    "fight-quantity-two": "Cambiá la cantidad a 2 para enfrentarte a dos Perros Salvajes al mismo tiempo.",
    "fight-confirm": "Con la cantidad en 2, confirmá para comenzar el combate contra ambos enemigos.",
    attributes: "Los iconos que pulsan permiten gastar tus puntos disponibles. Elegí el atributo según los beneficios que quieras mejorar.",
    "attribute-VIT": "Usá el icono de Vitalidad para asignar un punto a VIT.",
    "attribute-STR": "Usá el icono de Fuerza para asignar un punto a STR.",
    "attribute-INT": "Usá el icono de Inteligencia para asignar un punto a INT.",
    "attribute-DEX": "Usá el icono de Destreza para asignar un punto a DEX.",
};
