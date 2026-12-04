import { useEffect, useRef, useState } from "react";
import type { CharacterSession, ForgeInventoryItem, ForgeModifierItemConfig, PreviewForgeUpgradeWithFailureResponse, UpgradeForgeItemResponse } from "netim2-shared";
import { canForgeItem } from "../forge-item";
import { useModal } from "../../../shared/modal/hooks/useModal";
import { previewForgeUpgradeRequest, upgradeForgeItemRequest } from "../api/forge.services";
import { useCharacterSession } from "../../characterSession/hooks/useCharacterSession";
import { hasForgeResources } from "../forge-resources";
import type { ForgeAnimationState } from "../components/ForgeUpgradeAnimation";
import { getForgeComment, getForgeWelcomeComment } from "../forge-comments";

export const useForgePreview = (characterId: string) => {
    const [selection, setSelection] = useState<{ characterId: string; itemId: string; preview: PreviewForgeUpgradeWithFailureResponse; modifier?: ForgeModifierItemConfig } | null>(null);
    const [attemptView, setAttemptView] = useState<{ character: CharacterSession; selection: NonNullable<typeof selection> } | null>(null);
    const [isPending, setIsPending] = useState(false);
    const [comment, setComment] = useState<{ characterId: string; id: number; text: string } | null>(() => ({ characterId, id: 0, text: getForgeWelcomeComment() }));
    const activeRequest = useRef<AbortController | null>(null);
    const upgrading = useRef(false);
    const [animation, setAnimation] = useState<ForgeAnimationState | null>(null);
    const attemptNumber = useRef(0);
    const confirmedResponse = useRef<UpgradeForgeItemResponse | null>(null);
    const animationUnavailable = useRef(false);
    const mounted = useRef(true);
    const { character, gameConfig, runCharacterMutation, applyForgeUpgradeResponse } = useCharacterSession();
    const latestCharacter = useRef(character);
    useEffect(() => { latestCharacter.current = character; }, [character]);
    const { showLoadingModal, closeLoadingModal, showErrorModal, showNotificationModal } = useModal();

    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    const finishAnimation = () => {
        const response = confirmedResponse.current;
        if (!response) return;
        confirmedResponse.current = null;
        upgrading.current = false;
        if (!mounted.current) return;
        setAnimation(null);
        setAttemptView(null);
        setIsPending(false);
        setComment({ characterId, id: attemptNumber.current, text: getForgeComment(response.outcome) });
    };

    const handleAnimationError = () => {
        animationUnavailable.current = true;
        setAnimation(null);
        finishAnimation();
    };

    const startEnding = () => {
        if (confirmedResponse.current) setAttemptView(null);
    };

    useEffect(() => () => {
        if (!activeRequest.current) return;
        activeRequest.current.abort();
        activeRequest.current = null;
        closeLoadingModal();
    }, [characterId, closeLoadingModal]);

    const placeInForge = async (item: ForgeInventoryItem, modifierItemId?: string) => {
        if (activeRequest.current || upgrading.current) return;
        const controller = new AbortController();
        activeRequest.current = controller;
        setIsPending(true);
        showLoadingModal("Obteniendo vista previa de mejora…");
        try {
            const preview = await previewForgeUpgradeRequest(characterId, { itemId: item.id, ...(modifierItemId ? { modifierItemId } : {}) }, controller.signal);
            if (!controller.signal.aborted) {
                const modifierItem = latestCharacter.current?.inventario.find(entry => entry.id === modifierItemId);
                const modifier = gameConfig?.herrero.modifiers.find(entry => entry.item.idItem === modifierItem?.idItem);
                setSelection({ characterId, itemId: item.id, preview, modifier });
            }
        } catch (error) {
            if (!controller.signal.aborted) showErrorModal(error);
        } finally {
            if (activeRequest.current === controller) {
                activeRequest.current = null;
                setIsPending(false);
                closeLoadingModal();
            }
        }
    };

    const upgrade = async () => {
        if (!selection || selection.characterId !== characterId || activeRequest.current || upgrading.current) return;
        upgrading.current = true;
        setIsPending(true);
        let waitingForAnimation = false;
        try {
            await runCharacterMutation(characterId, async () => {
                if (!mounted.current) return;
                const current = latestCharacter.current;
                if (!current || current.id !== characterId) return;
                const target = current.inventario.find(item => item.id === selection.itemId);
                if (!target || !canForgeItem(target) || target.upgradeLv + 1 !== selection.preview.targetUpgradeLv) {
                    setSelection(null);
                    showNotificationModal({ title: "Volvé a colocar el ítem en la forja para actualizar la mejora." });
                    return;
                }
                const modifier = selection.modifier;
                if (selection.preview.modifier && !modifier) {
                    showNotificationModal({ title: "Volvé a seleccionar el bonificador de mejora." });
                    return;
                }
                if (!hasForgeResources(current, target.id, selection.preview, modifier
                    ? { idItem: modifier.item.idItem, quantity: modifier.config.quantity } : undefined)) {
                    showNotificationModal({ title: "No tenés suficiente yang, materiales o bonificadores para realizar la mejora." });
                    return;
                }
                attemptNumber.current += 1;
                setComment(null);
                animationUnavailable.current = false;
                confirmedResponse.current = null;
                setAttemptView({ character: structuredClone(current), selection });
                setAnimation({
                    id: attemptNumber.current,
                    item: structuredClone(target),
                    targetUpgradeLv: selection.preview.targetUpgradeLv,
                    result: "pending",
                });
                const response = await upgradeForgeItemRequest(characterId, {
                    itemId: target.id,
                    ...(modifier ? { modifierIdItem: modifier.item.idItem } : {}),
                });
                applyForgeUpgradeResponse(characterId, response);
                const nextPreview = response.nextPreview;
                const nextModifier = modifier && nextPreview
                    && (!modifier.config.allowedTargetUpgradeLvs || modifier.config.allowedTargetUpgradeLvs.includes(nextPreview.targetUpgradeLv))
                    ? modifier : undefined;
                if (mounted.current) {
                    setSelection(response.item && nextPreview ? {
                        characterId, itemId: response.item.id, preview: nextPreview, modifier: nextModifier,
                    } : null);
                    confirmedResponse.current = response;
                    if (animationUnavailable.current) {
                        finishAnimation();
                    } else {
                        waitingForAnimation = true;
                        const result = response.outcome === "success" ? "success"
                            : response.outcome === "destroyed" ? "failure" : "protected-failure";
                        setAnimation(current => current ? { ...current, result } : current);
                    }
                }
            });
        } catch (error) {
            if (mounted.current) {
                setAnimation(null);
                setAttemptView(null);
                showErrorModal(error);
            }
        } finally {
            if (!waitingForAnimation) {
                upgrading.current = false;
                if (mounted.current) setIsPending(false);
            }
        }
    };

    return {
        selection: attemptView?.selection ?? (selection?.characterId === characterId ? selection : null),
        previewCharacter: attemptView?.character,
        isPending,
        comment: comment?.characterId === characterId ? comment : null,
        animation,
        finishAnimation,
        startEnding,
        handleAnimationError,
        placeInForge,
        upgrade,
        clear: () => { if (!upgrading.current && !activeRequest.current) setSelection(null); },
    };
};
