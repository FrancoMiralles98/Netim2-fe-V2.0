import { useMemo, useState } from "react";
import type { CharacterSession } from "netim2-shared";
import type { TutorialDefinition, TutorialSection } from "./tutorial.types";
import { getActiveTutorial } from "./tutorial-definitions";
import { useTutorialMission } from "./useTutorialMission";
import { findTutorialTarget, useTutorialHighlight } from "./useTutorialHighlight";
import { TutorialPanel } from "./TutorialPanel";
import { TutorialSpotlight } from "./TutorialSpotlight";

interface TutorialGuideProps {
    character: CharacterSession;
    activeSection: string;
    isInFight: boolean;
    isForgePending?: boolean;
    isEnchantPending?: boolean;
    isGoldsmithPending?: boolean;
    isHistoryOpen: boolean;
    onNavigate: (section: TutorialSection) => void;
}

const NO_TARGETS: readonly string[] = [];

const ActiveTutorialGuide = ({ character, attemptId, definition, activeSection, isInFight, isForgePending = false, isEnchantPending = false, isGoldsmithPending = false, isHistoryOpen, onNavigate }: TutorialGuideProps & { attemptId: string; definition: TutorialDefinition }) => {
    const forgeBusy = (activeSection === "herrero" && isForgePending) || (activeSection === "encantador" && isEnchantPending) || (activeSection === "orfebre" && isGoldsmithPending);
    const { state, retry } = useTutorialMission(character, attemptId, isInFight || forgeBusy, definition.missionId);
    const [minimized, setMinimized] = useState(false);
    const [spotlightVisible, setSpotlightVisible] = useState(false);
    const panelMinimized = minimized || spotlightVisible;
    const instruction = useMemo(() => state.status === "ready" && state.mission ? definition.getInstruction(state.mission, character) : null, [state, definition, character]);
    const hidden = isInFight || forgeBusy || isHistoryOpen || character.beginning;
    const target = useTutorialHighlight(instruction?.targets ?? NO_TARGETS, !hidden && !panelMinimized && Boolean(instruction));
    const message = target ? instruction?.contextualMessages?.[target] : undefined;
    if (hidden || (state.status === "ready" && !instruction)) return null;
    const step = instruction?.id === "complete" ? definition.steps.length : definition.steps.findIndex(step => step.id === instruction?.id);

    return (
        <TutorialPanel title={state.status === "ready" && state.mission ? state.mission.name : definition.title} minimized={panelMinimized} onToggle={() => setMinimized(value => !value)}>
                {state.status === "loading" && <p role="status" className="text-sm text-[#d1c09c]">Consultando tu progreso...</p>}
                {state.status === "error" && <div role="alert" className="text-sm text-[#d1c09c]">
                    <p>No se pudo actualizar la guía. Tu progreso sigue guardado en la misión.</p>
                    <button type="button" onClick={retry} className="tutorial-guide-action mt-3">Reintentar</button>
                </div>}
                {instruction && <>
                    <ol aria-label="Pasos del tutorial" className="mb-3 flex gap-2">
                        {definition.steps.map(({ id, label }, index) => <li key={id} aria-current={index === step ? "step" : undefined} className={`tutorial-guide-step ${index < step ? "is-complete" : ""}`}>
                            <span aria-hidden="true">{index < step ? "✓" : index + 1}</span> {label}
                        </li>)}
                    </ol>
                    <div role="status" aria-live="polite" aria-atomic="true" key={instruction.id}>
                        <h3 className="font-metin text-[17px] text-[#f5d28a]">{message?.title ?? instruction.title}</h3>
                        <p className="mt-2 text-[13px] leading-relaxed text-[#e4d6bb]">{message?.description ?? instruction.description}</p>
                        {instruction.progress && <p className="mt-2 text-[13px] text-[#9ee6c8]">Progreso: {instruction.progress.count} / {instruction.progress.total}</p>}
                    </div>
                    {target && !message && <p className="tutorial-guide-hint">◇ {definition.hints[target]}</p>}
                    {instruction.id === "attributes" && <div className="mt-2 text-[13px] leading-relaxed text-[#d1c09c]">
                        <p>Puntos disponibles: <span className="text-[#9ee6c8]">{character.puntos_atributos}</span></p>
                        {character.puntos_atributos < 1 && <p className="mt-1">No tenés puntos para asignar. Continuá ganando experiencia y volvé cuando tengas puntos disponibles.</p>}
                    </div>}
                    {instruction.id === "heal" && character.stats.general.hp.actual >= character.stats.general.hp.max && <p className="mt-2 text-xs leading-relaxed text-[#d1c09c]">Tu vida está al máximo. Para registrar una curación necesitás recuperar vida después de un combate.</p>}
                    {(activeSection !== instruction.section || !message) && <button type="button" onClick={() => {
                        onNavigate(instruction.section);
                        requestAnimationFrame(() => findTutorialTarget(instruction.targets)?.element.scrollIntoView({ block: "center", behavior: "instant" }));
                    }} className="tutorial-guide-action mt-3 w-full">{instruction.action} <span aria-hidden="true">→</span></button>}
                    {instruction.id === "heal" && character.stats.general.hp.actual >= character.stats.general.hp.max && <button type="button" onClick={() => onNavigate("explorar")} className="mt-2 w-full cursor-pointer text-xs text-[#d1c09c] underline hover:text-amber-100">Volver a Explorar</button>}
                    {!minimized && definition.tips?.filter(tip => tip.instructionId === instruction.id && tip.section === activeSection).map(tip => (
                        <TutorialSpotlight key={tip.id} tip={tip} storageKey={`netim2:tutorial-tip:${character.id}:${attemptId}:${tip.id}`} onVisibilityChange={setSpotlightVisible} />
                    ))}
                </>}
        </TutorialPanel>
    );
};

export const TutorialGuide = (props: TutorialGuideProps) => {
    const { character } = props;
    const active = getActiveTutorial(character);
    if (!active) return null;
    return <ActiveTutorialGuide key={`${character.id}-${active.definition.missionId}-${active.attempt.attemptId}`} {...props} definition={active.definition} attemptId={active.attempt.attemptId} />;
};
