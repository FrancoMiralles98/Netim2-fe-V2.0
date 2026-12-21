import type { CharacterSession, InventoryItem } from "netim2-shared";
import { Inventory } from "../inventory/Inventory";
import { useEffect, useRef, useState } from "react";
import { InventoryItemTooltip } from "../inventory/components/InventoryItemTooltip";
import { InventoryItemVisual } from "../inventory/components/InventoryItemVisual";
import { ArtifactCrystalPulse, OrfebreThreadConnections, StoneInsertionAnimation, StoneExtractionAnimation, StoneSlotsRerollAnimation } from "../../shared/animations";
import { ENERGY_THREAD_COLORS, getEnergyThreadEndpoints } from "../../shared/animations/orfebre-animations/energy-threads-renderer";
import { useModal } from "../../shared/modal/hooks/useModal";
import { getItemImagePath } from "../inventory/getItemImagePath";
import { getStoneThreadState } from "./stone-thread-state";
import { useCharacterSession } from "../characterSession/hooks/useCharacterSession";
import { StoneInsertionLabel } from "./components/StoneInsertionLabel";
import { useStoneInsertion } from "./hooks/useStoneInsertion";
import { reconcileStoneSlots } from "./reconcile-stone-slots";
import { useStoneExtraction } from "./hooks/useStoneExtraction";
import { StoneExtractionModal } from "./components/StoneExtractionModal";
import { SpeechBubble } from "../../shared/speech-bubble/SpeechBubble";
import { getOrfebreComment, getOrfebreWelcomeComment } from "./orfebre-comments";
import { useStoneSlotsReroll } from "./hooks/useStoneSlotsReroll";
import { NpcMissionsButton } from "../game/components/missions/NpcMissionsButton";
import "./orfebre.css";

interface OrfebreProps {
    character: CharacterSession;
    onBusyChange?: (pending: boolean) => void;
}

export const Orfebre = ({ character: sessionCharacter, onBusyChange }: OrfebreProps) => {
    const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
    const [stoneSlots, setStoneSlots] = useState<Record<number, string>>({});
    const [settledSlotItem, setSettledSlotItem] = useState<string | null>(null);
    const [comment, setComment] = useState<{ id: number; characterId: string; text: string } | null>(() => ({ id: 0, characterId: sessionCharacter.id, text: getOrfebreWelcomeComment() }));
    const commentSequence = useRef(0);
    const sayComment = (event: Parameters<typeof getOrfebreComment>[0]) => {
        commentSequence.current += 1;
        setComment({ id: commentSequence.current, characterId: sessionCharacter.id, text: getOrfebreComment(event) });
    };
    const extraction = useStoneExtraction(sessionCharacter.id, response => {
        setStoneSlots({});
        sayComment(response.event.type);
    });
    const { attempt, isPending: isInserting, insert, finish, onUnavailable } = useStoneInsertion(sessionCharacter.id, (response, slot) => {
        setStoneSlots(current => reconcileStoneSlots(current, slot, response, sessionCharacter.inventario));
        sayComment(response.event.type);
    });
    const slotsReroll = useStoneSlotsReroll(sessionCharacter.id, response => {
        setStoneSlots({});
        setSettledSlotItem(response.item.id);
        sayComment(response.event.type);
    });
    const character = attempt?.character ?? extraction.attempt?.character ?? slotsReroll.attempt?.character ?? sessionCharacter;
    const isPending = isInserting || extraction.isPending || slotsReroll.isPending;
    useEffect(() => {
        onBusyChange?.(isPending);
        return () => onBusyChange?.(false);
    }, [isPending, onBusyChange]);
    const { showNotificationModal } = useModal();
    const { gameConfig } = useCharacterSession();
    const successChance = gameConfig?.orfebre.successChance;
    const selectedItem = character.inventario.find(item => item.id === selectedItemId && item.type === "equip");
    const scale = selectedItem ? Math.min(1, 80 / (selectedItem.size.rows * 32), 48 / (selectedItem.size.cols * 32)) : 1;
    const sceneRef = useRef<HTMLDivElement>(null);
    const [sceneHeight, setSceneHeight] = useState(0);
    const stagedStones = Object.fromEntries(Object.entries(stoneSlots).flatMap(([slot, id]) => {
        const stone = character.inventario.find(entry => entry.id === id && entry.type === "utility" && entry.type_utility === "piedra");
        return stone ? [[slot, stone]] : [];
    })) as Record<number, Extract<InventoryItem, { type_utility: "piedra" }>>;
    const hiddenItemIds = selectedItem ? [selectedItem.id, ...character.inventario.filter(entry => entry.type === "utility" && Object.values(stagedStones).filter(stone => stone.id === entry.id).length >= entry.cantidad).map(entry => entry.id)] : [];

    const addStone = (stone: Extract<InventoryItem, { type_utility: "piedra" }>) => {
        if (selectedItem?.type !== "equip") {
            showNotificationModal({ title: "No se encuentra un item para añadir una piedra" });
            return;
        }
        const freeSlot = getEnergyThreadEndpoints(selectedItem.slot).findIndex((_, index) => !selectedItem.piedras[index] && !stagedStones[index]);
        if (freeSlot < 0) {
            showNotificationModal({ title: "No hay ranuras disponibles para colocar la piedra" });
            return;
        }
        if (Object.values(stagedStones).filter(entry => entry.id === stone.id).length >= stone.cantidad) return;
        setStoneSlots(current => ({ ...current, [freeSlot]: stone.id }));
    };

    useEffect(() => {
        const scene = sceneRef.current;
        if (!scene) return;
        const observer = new ResizeObserver(() => setSceneHeight(scene.getBoundingClientRect().height));
        observer.observe(scene);
        return () => observer.disconnect();
    }, []);

    return (
    <section
        aria-label="Orfebre"
        aria-busy={isPending}
        className="relative aspect-[4/3] w-[1100px] justify-self-center bg-[length:100%_100%] bg-no-repeat"
        style={{ backgroundImage: character.reino ? `url('/game/modal-${character.reino}-rectangular.png')` : undefined }}
    >
        <div className="absolute inset-[5%] grid place-items-center" inert={isPending}>
            <div ref={sceneRef} className="relative w-full">
                <img
                    src="/orfebre/orfebre.png"
                    alt="Taller del orfebre con sus herramientas y gemas"
                    className="block h-auto w-full"
                />
                <NpcMissionsButton character={sessionCharacter} owner="orfebre" npcName="El Orfebre" disabled={isPending} />
                {comment?.characterId === sessionCharacter.id && (
                    <div className="orfebre-comment" hidden={isPending || extraction.selection !== null || slotsReroll.selection !== null}>
                        <SpeechBubble key={comment.id} durationMs={10_000}>{comment.text}</SpeechBubble>
                    </div>
                )}
                {selectedItem?.type === "equip" && sceneHeight > 0 && (
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-[60%]">
                        <OrfebreThreadConnections
                            key={`${selectedItem.id}-${selectedItem.slot}`}
                            animateEntrance={settledSlotItem !== selectedItem.id}
                            paused={slotsReroll.attempt !== null}
                            style={{ visibility: slotsReroll.attempt ? "hidden" : undefined, opacity: slotsReroll.attempt ? 0 : undefined }}
                            slots={selectedItem.slot}
                            hiddenSlots={attempt ? [attempt.slotIndex] : []}
                            states={getEnergyThreadEndpoints(selectedItem.slot).map((_, index) => getStoneThreadState(selectedItem, index, stagedStones[index]))}
                            origin={{ x: .375 * 1003, y: (.33 * sceneHeight + selectedItem.size.rows * 32 * scale / 2) / (.6 * sceneHeight) * 410 }}
                            renderSlot={index => (
                            <>
                                <span className="absolute -inset-2 rounded-full blur-[3px]" style={{ background: `radial-gradient(ellipse,${ENERGY_THREAD_COLORS[getStoneThreadState(selectedItem, index, stagedStones[index])].halo}55 0%,${ENERGY_THREAD_COLORS[getStoneThreadState(selectedItem, index, stagedStones[index])].halo}26 45%,transparent 72%)` }} />
                                <img src="/game/Slot_Piedra.png" alt="" data-tutorial-target={index === 0 ? "goldsmith-slot" : undefined} className="relative size-full object-contain" />
                                {stagedStones[index] && attempt?.slotIndex !== index ? (
                                    <div className="absolute inset-px font-sans">
                                        <InventoryItemTooltip item={stagedStones[index]} character={character}>
                                            <button type="button" aria-label={`Retirar ${stagedStones[index].name}`} onClick={() => setStoneSlots(current => {
                                                const next = { ...current };
                                                delete next[index];
                                                return next;
                                            })} className="block size-full cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-200">
                                                <InventoryItemVisual item={stagedStones[index]} showIndicators={false} />
                                            </button>
                                        </InventoryItemTooltip>
                                    </div>
                                ) : selectedItem.piedras[index] ? (
                                    <img src={getItemImagePath(selectedItem.piedras[index].idItem) ?? undefined} alt={selectedItem.piedras[index].name} title={selectedItem.piedras[index].idItem === 0 ? `${selectedItem.piedras[index].name} · Sin efecto` : `${selectedItem.piedras[index].name} +${selectedItem.piedras[index].upgradeLv}`} className="absolute inset-px size-8 object-contain" />
                                ) : null}
                                {selectedItem.piedras[index] && !stagedStones[index] && !isPending && (
                                    <div className="pointer-events-auto absolute top-1/2 left-[calc(100%+12px)] -translate-y-1/2 whitespace-nowrap text-left [text-shadow:0_1px_3px_#000]">
                                    <button type="button" onClick={() => {
                                        setComment(null);
                                        extraction.select(selectedItem.piedras[index].idItem === 0 ? "clean" : "extract", { equipmentItemId: selectedItem.id, stoneId: selectedItem.piedras[index].id });
                                    }} className="cursor-pointer font-serif text-[15px] leading-5 text-[#f1d7a2] hover:text-amber-100 focus-visible:outline-2 focus-visible:outline-amber-200">{selectedItem.piedras[index].idItem === 0 ? "Limpiar piedra" : "Extraer piedra"}</button>
                                        {selectedItem.piedras[index].idItem !== 0 && successChance !== undefined && Number.isFinite(successChance) && successChance >= 0 && successChance <= 100 && (
                                            <p className="font-sans text-[11px] leading-4 text-[#c5d4bd]">{successChance.toLocaleString("es-AR", { maximumFractionDigits: 2 })}% de éxito</p>
                                        )}
                                    </div>
                                )}
                                {stagedStones[index]
                                    && !isPending
                                    && getStoneThreadState(selectedItem, index, stagedStones[index]) === "duplicate"
                                    && <p className="absolute top-1/2 left-[calc(100%+12px)] w-[210px] -translate-y-1/2 text-left font-sans text-[12px] leading-4 text-red-400 [text-shadow:0_1px_3px_#000]">No se puede añadir: esta piedra ya está incrustada en el equipo.</p>}
                                {stagedStones[index]
                                    && !isPending
                                    && stagedStones[index].idItem !== 0
                                    && stagedStones[index].cantidad > 0
                                    && getStoneThreadState(selectedItem, index, stagedStones[index]) === "added"
                                    && !selectedItem.piedras[index]
                                    && successChance !== undefined && Number.isFinite(successChance) && successChance >= 0 && successChance <= 100
                                    && <StoneInsertionLabel chance={successChance} onInsert={() => {
                                        setComment(null);
                                        void insert(selectedItem.id, stagedStones[index].id, index);
                                    }} disabled={isPending} />}
                            </>
                        )}
                        />
                        {slotsReroll.attempt && <StoneSlotsRerollAnimation
                            key={slotsReroll.attempt.id}
                            origin={{ x: .375 * 1003, y: (.33 * sceneHeight + selectedItem.size.rows * 32 * scale / 2) / (.6 * sceneHeight) * 410 }}
                            previousSlots={slotsReroll.attempt.previousSlots}
                            maxSlots={slotsReroll.attempt.maxSlots}
                            resultSlots={slotsReroll.attempt.resultSlots}
                            onComplete={slotsReroll.finish}
                            onUnavailable={slotsReroll.onUnavailable}
                        />}
                        {extraction.attempt && (
                            <StoneExtractionAnimation
                                key={extraction.attempt.id}
                                origin={{ x: .375 * 1003, y: (.33 * sceneHeight + selectedItem.size.rows * 32 * scale / 2) / (.6 * sceneHeight) * 410 }}
                                imageSrc={getItemImagePath(extraction.attempt.stone.idItem) ?? ""}
                                result={extraction.attempt.result}
                                onComplete={extraction.finish}
                                onUnavailable={extraction.onUnavailable}
                            />
                        )}
                        {attempt && (
                            <StoneInsertionAnimation
                                key={attempt.id}
                                slots={selectedItem.slot}
                                slotIndex={attempt.slotIndex}
                                origin={{ x: .375 * 1003, y: (.33 * sceneHeight + selectedItem.size.rows * 32 * scale / 2) / (.6 * sceneHeight) * 410 }}
                                result={attempt.result}
                                onComplete={finish}
                                onUnavailable={onUnavailable}
                            />
                        )}
                    </div>
                )}
                <div
                    className="absolute top-[33%] left-[37.5%] -translate-x-1/2 font-sans"
                >
                    {selectedItem && (
                        <div className="relative isolate" style={{ width: selectedItem.size.cols * 32 * scale, height: selectedItem.size.rows * 32 * scale }}>
                            <span aria-hidden="true" className="pointer-events-none absolute -inset-3 -z-1 rounded-full bg-[radial-gradient(ellipse,#efb94e88_0%,#efb94e40_45%,transparent_75%)] blur-[5px]" />
                            <InventoryItemTooltip item={selectedItem} character={character}>
                                <button type="button" aria-label="Retirar del orfebre" title="Retirar del orfebre" onClick={() => { setSelectedItemId(null); setStoneSlots({}); setSettledSlotItem(null); }} className="block h-full w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-200">
                                    <InventoryItemVisual item={selectedItem} />
                                </button>
                            </InventoryItemTooltip>
                        </div>
                    )}
                </div>
                {selectedItem && <ArtifactCrystalPulse />}
                {selectedItem && <button type="button" className="orfebre-reroll" disabled={isPending} onClick={() => {
                    setComment(null);
                    slotsReroll.select(selectedItem.id);
                }}>Cambiar ranuras</button>}
                <div
                    role="region"
                    aria-label="Inventario del personaje"
                    data-tutorial-target="goldsmith-inventory"
                    className="absolute top-[61%] right-[3%] bottom-[3%] left-[3%] flex items-center justify-center font-sans"
                >
                    <Inventory items={character.inventario} character={character} onGoldsmith={item => { setSelectedItemId(item.id); setStoneSlots({}); setSettledSlotItem(null); }} onAddStone={addStone} goldsmithEquipment={selectedItem?.type === "equip" ? selectedItem : undefined} hiddenItemIds={hiddenItemIds} isShopPending={isPending} />
                </div>
            </div>
        </div>
        {attempt && <span role="status" className="sr-only">{attempt.result === "pending" ? "Añadiendo piedra. Esperando respuesta." : attempt.result === "success" ? "Piedra añadida correctamente." : "La piedra se rompió al intentar añadirla."}</span>}
        {extraction.attempt && <span role="status" className="sr-only">{extraction.attempt.result === "pending" ? "Extrayendo piedra. Esperando respuesta." : extraction.attempt.result === "success" ? "Piedra extraída correctamente." : "La piedra se rompió al intentar extraerla."}</span>}
        {extraction.selection && extraction.requiredItem && <StoneExtractionModal item={extraction.requiredItem} isCleaning={extraction.isCleaning} onCancel={extraction.cancel} onConfirm={() => void extraction.confirm()} />}
        {slotsReroll.selection && slotsReroll.requiredItem && selectedItem?.type === "equip" && <StoneExtractionModal item={slotsReroll.requiredItem} actionLabel="Cambiar ranuras" maxSlots={selectedItem.maxSlots} onCancel={slotsReroll.cancel} onConfirm={() => void slotsReroll.confirm()} />}
        {slotsReroll.attempt && <span role="status" className="sr-only">{slotsReroll.attempt.resultSlots === null ? "Cambiando ranuras. Esperando respuesta." : `Revelando ${slotsReroll.attempt.resultSlots} ranuras.`}</span>}
    </section>
    );
};
