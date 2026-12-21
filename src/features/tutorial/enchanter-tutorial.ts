import { IdItem, type CharacterSession, type EnchantActionItemConfig, type ItemDTO, type MissionListEntry } from "netim2-shared";
import type { TutorialInstruction } from "./tutorial.types";

export const getEnchanterEquipmentTargets = (item: ItemDTO, actions?: EnchantActionItemConfig): string | undefined => {
    if (!actions || item.type !== "equip" || item.legendary || item.lvReq > actions.lowLevelMax) return undefined;
    return [
        item.explicitBonus.length < actions.regularBonusLimit && actions.add.low.idItem === IdItem.FUERZA_VERDE ? "enchant-equipment-add" : "",
        item.explicitBonus.length > 0 && actions.change.low.idItem === IdItem.MAGIA_VERDE ? "enchant-equipment-change" : "",
    ].filter(Boolean).join(" ") || undefined;
};

export const getEnchanterInstruction = (mission: MissionListEntry, character?: CharacterSession): TutorialInstruction | null => {
    if (mission.status === "ready_to_claim") return {
        id: "complete", title: "¡Ya conocés el encantamiento!",
        description: "Aprendiste a añadir y cambiar bonus. Abrí Misiones para entregar Consejos del encantador y reclamar tus recompensas.",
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
    const count = progress.objectivesProgress.find(entry => entry.objectiveId === objective.id)?.count ?? 0;
    const base = { progress: { count: Math.min(count, objective.quantity), total: objective.quantity } };
    if (objective.action.event === "item_purchased") {
        const id = objective.action.idItem;
        const add = id === IdItem.FUERZA_VERDE;
        if (!add && id !== IdItem.MAGIA_VERDE) return null;
        const name = add ? "Fuerza Verde" : "Magia Verde";
        const remaining = Math.max(0, objective.quantity - count);
        return {
            ...base, id: add ? "buy-add" : "buy-change", title: `Comprá ${name}`,
            description: `Te faltan ${remaining} unidades de ${name}. Abrí la Tienda General.`,
            section: "general", action: "Ir a la Tienda General", targets: [`shop-buy-${id}`, `shop-item-${id}`, "shop-general"],
            contextualMessages: {
                "shop-general": { title: "Visitá la Tienda General", description: `Entrá para comprar ${name}. Te faltan ${remaining} unidades.` },
                [`shop-item-${id}`]: { title: `Buscá ${name}`, description: `Seleccioná ${name} en el catálogo. Si está resaltado un filtro o una flecha, usalo para llegar al material.` },
                [`shop-buy-${id}`]: { title: `Comprá ${name}`, description: `Te faltan ${remaining} unidades. Ajustá la cantidad, revisá el total y pulsá Comprar.` },
            },
        };
    }
    const add = objective.action.event === "equipment_bonus_added";
    if (!add && objective.action.event !== "equipment_bonus_changed") return null;
    const materialId = add ? IdItem.FUERZA_VERDE : IdItem.MAGIA_VERDE;
    if (character && !character.inventario.some(item => item.idItem === materialId && item.type === "utility" && item.cantidad > 0)) return {
        ...base, id: add ? "add" : "change", title: "Necesitás más material",
        description: `No te queda ${add ? "Fuerza Verde" : "Magia Verde"}. Comprá más en la Tienda General para volver a intentarlo.`,
        section: "general", action: "Comprar más material", targets: [`shop-buy-${materialId}`, `shop-item-${materialId}`, "shop-general"],
        contextualMessages: {
            "shop-general": { title: "Conseguí más material", description: "Entrá a la Tienda General para reponer el material que se consumió." },
            [`shop-item-${materialId}`]: { title: "Seleccioná el material", description: `Buscá ${add ? "Fuerza Verde" : "Magia Verde"}. Usá el filtro o la página resaltada si todavía no está visible.` },
            [`shop-buy-${materialId}`]: { title: "Comprá más material", description: "Elegí cuántas unidades querés, revisá el total y pulsá Comprar. Después volvé al Encantador." },
        },
    };
    return {
        ...base, id: add ? "add" : "change", title: add ? "Añadí un bonus a tu equipo" : "Cambiá los bonus de tu equipo",
        description: `Visitá al Encantador para ${add ? "añadir" : "cambiar"} los bonus de un equipo.`,
        section: "encantador", action: "Ir al Encantador",
        targets: [add ? "enchant-add-action" : "enchant-change-action", "enchant-explicit", add ? "enchant-add-tab" : "enchant-change-tab", "enchant-place", add ? "enchant-equipment-add" : "enchant-equipment-change", "enchanter"],
        contextualMessages: {
            enchanter: { title: "Visitá al Encantador", description: "Abrí el taller del Encantador para continuar con tu equipo." },
            [add ? "enchant-equipment-add" : "enchant-equipment-change"]: { title: "Elegí un equipo", description: `Abrí las acciones del equipo resaltado, compatible con ${add ? "Fuerza Verde" : "Magia Verde"}. Si está equipado, primero desequipalo desde Perfil.` },
            "enchant-place": { title: "Colocá el equipo en el pedestal", description: "Pulsá Añadir al Encantador en las acciones del equipo." },
            "enchant-add-tab": { title: "Abrí Añadir Bonus", description: "El equipo ya está en el pedestal. Entrá a la sección Añadir Bonus." },
            "enchant-change-tab": { title: "Abrí Cambiar Bonus", description: "El equipo ya está en el pedestal. Entrá a la sección Cambiar Bonus." },
            "enchant-explicit": { title: "Seleccioná Explícitos", description: "Elegí la pestaña Explícitos para utilizar el material verde que compraste." },
            "enchant-add-action": { title: "Añadí el bonus", description: "Revisá el material y la probabilidad de éxito. Pulsá Añadir bonus. Cada intento consume una unidad, aunque falle." },
            "enchant-change-action": { title: "Cambiá los bonus", description: "Pulsá Cambiar bonus. Se consumirá una Magia Verde y se reemplazarán los bonus explícitos que no estén protegidos." },
        },
    };
};

export const enchanterHints: Readonly<Record<string, string>> = {
    "shop-general": "Entrá a la Tienda General para comprar el material del paso actual.",
    [`shop-item-${IdItem.FUERZA_VERDE}`]: "Buscá Fuerza Verde. Si está resaltado un filtro o una flecha, usalo para llegar al ítem.",
    [`shop-item-${IdItem.MAGIA_VERDE}`]: "Buscá Magia Verde. Si está resaltado un filtro o una flecha, usalo para llegar al ítem.",
    [`shop-buy-${IdItem.FUERZA_VERDE}`]: "Revisá la cantidad que te falta y el costo total; después pulsá Comprar.",
    [`shop-buy-${IdItem.MAGIA_VERDE}`]: "Revisá la cantidad que te falta y el costo total; después pulsá Comprar.",
    enchanter: "Abrí el taller del Encantador.",
    "enchant-equipment-add": "Abrí las acciones del equipo resaltado: admite añadir bonus con Fuerza Verde.",
    "enchant-equipment-change": "Abrí las acciones del equipo resaltado: ya tiene bonus y admite Magia Verde.",
    "enchant-place": "Elegí Añadir al Encantador para colocar el equipo en el pedestal.",
    "enchant-add-tab": "Abrí Añadir Bonus.", "enchant-change-tab": "Abrí Cambiar Bonus.",
    "enchant-explicit": "Seleccioná Explícitos para utilizar el material comprado.",
    "enchant-add-action": "Revisá la probabilidad de éxito. Pulsá Añadir bonus y esperá el resultado del intento.",
    "enchant-change-action": "Pulsá Cambiar bonus para reemplazar los bonus explícitos no protegidos.",
    "mission-journal": "Reclamá las recompensas de Consejos del encantador.",
};
