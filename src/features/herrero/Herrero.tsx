import type { CharacterSession } from "netim2-shared";
import { useEffect } from "react";
import { Inventory } from "../inventory/Inventory";
import "./herrero.css";
import { useForgePreview } from "./hooks/useForgePreview";
import { ForgePreview } from "./components/ForgePreview";
import { ForgeModifiers } from "./components/ForgeModifiers";
import { ForgeUpgradeAnimation } from "./components/ForgeUpgradeAnimation";
import { useCharacterSession } from "../characterSession/hooks/useCharacterSession";
import { SpeechBubble } from "../../shared/speech-bubble/SpeechBubble";
import { isForgeItem } from "./forge-item";
import { NpcMissionsButton } from "../game/components/missions/NpcMissionsButton";

interface HerreroProps {
    character: CharacterSession;
    onBusyChange?: (pending: boolean) => void;
}

export const Herrero = ({ character: sessionCharacter, onBusyChange }: HerreroProps) => {
    const { gameConfig } = useCharacterSession();
    const { selection, previewCharacter, isPending, comment, placeInForge, clear, upgrade, animation, finishAnimation, startEnding, handleAnimationError } = useForgePreview(sessionCharacter.id);
    const character = previewCharacter ?? sessionCharacter;
    const selectedItem = selection ? character.inventario.find(item => item.id === selection.itemId) : undefined;
    const forgedItem = selectedItem && isForgeItem(selectedItem) ? selectedItem : undefined;
    const busy = isPending || animation !== null;

    useEffect(() => {
        onBusyChange?.(busy);
        return () => onBusyChange?.(false);
    }, [busy, onBusyChange]);

    return (
    <section
        aria-label="Herrero"
        aria-busy={isPending}
        className="relative isolate aspect-[4/3] w-[1100px] justify-self-center bg-[length:100%_100%] bg-no-repeat"
        style={{ backgroundImage: character.reino ? `url('/game/modal-${character.reino}-rectangular.png')` : undefined }}
    >
        <div className="absolute inset-[5%] grid place-items-center" inert={animation !== null}>
            <div className="relative w-full">
                <img
                    src="/herrero/herrero.png"
                    alt="Taller del herrero con su yunque"
                    className="block h-auto w-full"
                />
                <div
                    aria-hidden="true"
                    className="herrero-anvil-glow"
                />
                <NpcMissionsButton character={sessionCharacter} owner="herrero" npcName="El Herrero" disabled={isPending || animation !== null} />
                {comment && (
                    <div className="herrero-comment">
                        <SpeechBubble key={comment.id} durationMs={10_000}>
                            {comment.text}
                        </SpeechBubble>
                    </div>
                )}
                <img
                    src="/herrero/panel-herrero.png"
                    alt="Panel del herrero"
                    className="absolute top-[9.5%] right-[2%] aspect-square w-[33%] object-contain"
                />
                {forgedItem && selection && <ForgePreview key={`forge-preview-${forgedItem.id}`} item={forgedItem} preview={selection.preview} character={character} onRemove={clear} onUpgrade={() => void upgrade()} isPending={isPending} hideCurrentItem={animation !== null} protectedFromDestruction={selection.modifier?.config.preventDestruction} />}
                <div className="pointer-events-none absolute inset-0 z-30">
                    {animation && (
                        <ForgeUpgradeAnimation key={`forge-attempt-${animation.id}`} animation={animation} onComplete={finishAnimation} onEndingStart={startEnding} onError={handleAnimationError} />
                    )}
                </div>
                <ForgeModifiers
                    modifiers={gameConfig?.herrero.modifiers ?? []}
                    character={character}
                    item={forgedItem}
                    selectedModifierId={character.inventario.find(item => item.idItem === selection?.modifier?.item.idItem && item.type === "utility" && item.cantidad >= (selection?.modifier?.config.quantity ?? 1))?.id}
                    isPending={isPending}
                    onSelect={modifierItemId => { if (forgedItem) void placeInForge(forgedItem, modifierItemId); }}
                />
                <div
                    role="region"
                    aria-label="Inventario del personaje"
                    data-tutorial-target="forge-inventory"
                    className="absolute top-[63%] right-[3%] bottom-[3%] left-[3%] flex items-center justify-center font-sans"
                >
                    <Inventory items={character.inventario} character={character} onForge={placeInForge} hiddenItemIds={forgedItem ? [forgedItem.id] : []} isShopPending={isPending} />
                </div>
            </div>
        </div>
    </section>
    );
};
