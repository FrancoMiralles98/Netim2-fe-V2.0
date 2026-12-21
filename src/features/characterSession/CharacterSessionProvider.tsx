import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { CharacterFightResultResponse } from "netim2-shared";
import type { BuyShopItemResponse, SellShopItemResponse } from "netim2-shared";
import type { ClaimCharacterHistoryRewardsResponse, ClaimHistoryRewardsResponse } from "netim2-shared";
import { CharacterSessionContext } from "./context/character-session.context";
import type { UpgradeForgeItemResponse } from "netim2-shared";
import { applyForgeResponseToCharacter } from "./utils/apply-forge-response";
import { applyStoneInsertionResponseToCharacter } from "./utils/apply-stone-insertion-response";
import type { InsertStoneResponse } from "netim2-shared";
import type { ExtractStoneResponse } from "netim2-shared";
import type { CleanStonesResponse } from "netim2-shared";
import { applyStoneCleaningResponseToCharacter } from "./utils/apply-stone-cleaning-response";
import { applyStoneExtractionResponseToCharacter } from "./utils/apply-stone-extraction-response";
import { useGameSocket } from "../../api/hooks/use-game-socket";
import { useNavigate } from "react-router";
import { RouterPaths } from "../../app/router/router-paths.types";
import { useModal } from "../../shared/modal/hooks/useModal";
import type { ApplyBuffResponse, BuyEquipmentSlotResponse, CharacterSession, CharacterSummary, DiscardInventoryItemResponse, EquipItemResponse, GameConfigResponse, IncreaseCharacterAttributeResponse, MergeInventoryItemsResponse, MoveInventoryItemResponse, OpenChestResponse, RefreshBuffsResponse, SelectEquipmentResponse, SplitInventoryItemResponse, UnequipItemResponse, UsePotionResponse, UseReservePotionResponse } from "netim2-shared";
import { applyEquipmentToCharacter, applyUnequipmentToCharacter } from "./utils/apply-equipment-response";
import { applyPotionUseResponseToCharacter } from "./utils/apply-potion-use-response";
import type { QuickHealResponse } from "netim2-shared";
import { applySplitInventoryResponseToCharacter } from "./utils/apply-split-inventory-response";
import { applyMergeInventoryResponseToCharacter } from "./utils/apply-merge-inventory-response";
import { applyBuffResponseToCharacter } from "./utils/apply-buff-response";
import { getCharacterSessionRequest, getGameConfigRequest } from "./api/character-session.services";
import type { SessionEndReason } from "./types/session-end-reason.type";
import { refreshBuffsRequest } from "../inventory/api/buff.services";
import { applyChestResponseToCharacter } from "./utils/apply-chest-response";
import type { ClaimMissionResponse, SelectCharacterSpecialityResponse } from "netim2-shared";
import { applySpecialitySelectionToCharacter } from "./utils/apply-speciality-selection-response";
import type { EnchantItemResponse } from "netim2-shared";
import { applyEnchantResponseToCharacter } from "./utils/apply-enchant-response";
import type { RerollStoneSlotsResponse } from "netim2-shared";
import { applyStoneSlotsResponseToCharacter } from "./utils/apply-stone-slots-response";
import { applyShopSaleResponseToCharacter } from "./utils/apply-shop-sale-response";
import type { AcceptMissionResponse, MissionListResponse } from "netim2-shared";
import { applyMissionAcceptToCharacter, applyMissionListToCharacter } from "./utils/apply-mission-response";
import { applyOnboardingToCharacter } from "./utils/apply-onboarding-response";
import type { ResetCharacterAttributeResponse } from "netim2-shared";
import { applyAttributeResetResponseToCharacter } from "./utils/apply-attribute-reset-response";
import type { ResetCharacterSpecialityResponse } from "netim2-shared";
import { applySpecialityResetResponseToCharacter } from "./utils/apply-speciality-reset-response";
import { applyCharacterActionResponse, applyMissionRewardUpdatesToCharacter } from "./utils/apply-mission-reward-updates";

export const CharacterSessionProvider = ({ children }: { children: ReactNode }) => {
    const [character, setCharacter] = useState<CharacterSession | null>(null)
    const applySpecialityResetResponse = useCallback((characterId: string, response: ResetCharacterSpecialityResponse) => {
        setCharacter(current => current?.id === characterId ? applyCharacterActionResponse(current, response, applySpecialityResetResponseToCharacter) : current);
    }, []);
    const applyAttributeResetResponse = useCallback((characterId: string, response: ResetCharacterAttributeResponse) => {
        setCharacter(current => current?.id === characterId ? applyCharacterActionResponse(current, response, applyAttributeResetResponseToCharacter) : current);
    }, []);

    const applyOnboardingResponse = useCallback((characterId: string, response: Pick<CharacterSession, "beginning">) => {
        setCharacter(current => applyOnboardingToCharacter(current, characterId, response));
    }, []);
    const applyStoneSlotsResponse = useCallback((characterId: string, response: RerollStoneSlotsResponse) => {
        setCharacter(current => current?.id === characterId ? applyCharacterActionResponse(current, response, applyStoneSlotsResponseToCharacter) : current);
    }, []);
    const applyEnchantResponse = useCallback((characterId: string, response: EnchantItemResponse) => {
        setCharacter(current => current?.id === characterId ? applyCharacterActionResponse(current, response, applyEnchantResponseToCharacter) : current);
    }, []);
    const applyStoneCleaningResponse = useCallback((characterId: string, response: CleanStonesResponse) => {
        setCharacter(current => current?.id === characterId ? applyCharacterActionResponse(current, response, applyStoneCleaningResponseToCharacter) : current);
    }, []);
    const applyStoneExtractionResponse = useCallback((characterId: string, response: ExtractStoneResponse) => {
        setCharacter(current => current?.id === characterId ? applyCharacterActionResponse(current, response, applyStoneExtractionResponseToCharacter) : current);
    }, []);
    const applyStoneInsertionResponse = useCallback((characterId: string, response: InsertStoneResponse) => {
        setCharacter(current => current?.id === characterId ? applyCharacterActionResponse(current, response, applyStoneInsertionResponseToCharacter) : current);
    }, []);
    const applyForgeUpgradeResponse = useCallback((characterId: string, response: UpgradeForgeItemResponse) => {
        setCharacter(current => current?.id === characterId ? applyCharacterActionResponse(current, response, applyForgeResponseToCharacter) : current);
    }, []);
    const applyShopSaleResponse = useCallback((characterId: string, response: SellShopItemResponse) => {
        setCharacter(current => current?.id === characterId ? applyCharacterActionResponse(current, response, applyShopSaleResponseToCharacter) : current);
    }, []);
    const applyShopPurchaseResponse = useCallback((characterId: string, response: BuyShopItemResponse) => {
        setCharacter(current => current?.id === characterId ? applyMissionRewardUpdatesToCharacter({
            ...applySplitInventoryResponseToCharacter(current, response),
            yang: response.yang,
        }, response) : current);
    }, []);
    const [historyRewardClaims, setHistoryRewardClaims] = useState<Record<string, ClaimHistoryRewardsResponse>>({});

    const applyHistoryRewardsClaimResponse = useCallback((characterId: string, response: ClaimCharacterHistoryRewardsResponse) => {
        setCharacter(current => current?.id === characterId
            ? applyCharacterActionResponse(current, response, applySplitInventoryResponseToCharacter)
            : current);
        setHistoryRewardClaims(current => ({
            ...current,
            [response.historialId]: {
                historialId: response.historialId,
                claimedRewardIds: response.claimedRewardIds,
                pendingItems: response.pendingItems,
                remainingReward: response.remainingReward,
            },
        }));
    }, []);
    const applyMissionClaimResponse = useCallback((characterId: string, response: ClaimMissionResponse) => {
        const missionsInProgress = response.missionsInProgress.map(({ startedAt, expiresAt, completedAt, ...progress }) => ({
            ...progress,
            startedAt: new Date(startedAt),
            ...(expiresAt ? { expiresAt: new Date(expiresAt) } : {}),
            ...(completedAt ? { completedAt: new Date(completedAt) } : {}),
        }));

        setCharacter(current => current?.id === characterId ? {
            ...current,
            ...response.changes,
            mission_option: {
                ...current.mission_option,
                idMissionsDone: response.idMissionsDone,
                missionsInProgress,
            },
        } : current);
    }, []);
    const applySkillUpgradeResponse = useCallback((characterId: string, response: import("netim2-shared").UpgradeCharacterSkillResponse) => {
        setCharacter(current => {
            if (!current || current.id !== characterId) return current;
            const changes = new Map(response.updatedItems.map(item => [item.id, item]));
            return applyMissionRewardUpdatesToCharacter({ ...current, puntos_habilidad: response.puntos_habilidad,
                hab: current.hab.map(skill => skill.id === response.skill.id ? response.skill : skill),
                inventario: current.inventario.flatMap(item => {
                    const change = changes.get(item.id);
                    if (!change) return [item];
                    if (change.cantidad === undefined || change.cantidad <= 0) return [];
                    return [item.type === "utility" ? { ...item, cantidad: change.cantidad } : item];
                }),
            }, response);
        });
    }, []);
    const [gameConfig, setGameConfig] = useState<GameConfigResponse | null>(null)
    const activeCharacterId = useRef<string | undefined>(undefined);
    useEffect(() => { activeCharacterId.current = character?.id; }, [character?.id]);
    const applyMissionAcceptResponse = useCallback((characterId: string, response: AcceptMissionResponse) => {
        setCharacter(current => current?.id === characterId ? applyMissionAcceptToCharacter(current, response) : current);
        if (activeCharacterId.current === characterId) {
            setGameConfig(current => current ? { ...current, missions: current.missions.filter(mission => mission.id !== response.mission.id) } : current);
        }
    }, []);
    const applyMissionListResponse = useCallback((characterId: string, response: MissionListResponse) => {
        setCharacter(current => current?.id === characterId ? applyMissionListToCharacter(current, response) : current);
        if (activeCharacterId.current === characterId) {
            setGameConfig(current => current ? {
                ...current,
                missions: response.available.map(({ id, owner, category }) => ({ id, owner, category })),
            } : current);
        }
    }, []);
    const navigate = useNavigate()
    const [sessionEndReason, setSessionEndReason] = useState<SessionEndReason>(null);
    const loading = useRef(false)
    const modal = useModal()
    const mutationQueue = useRef<Promise<void>>(Promise.resolve());
    const refreshInFlight = useRef(false);

    // Incluye la aplicación de la respuesta para que ninguna mutación local la adelante.
    const runCharacterMutation = useCallback(<T,>(_characterId: string, action: () => Promise<T>): Promise<T> => {
        const result = mutationQueue.current.then(action);
        mutationQueue.current = result.then(() => undefined, () => undefined);
        return result;
    }, []);

    const characterId = character?.id;
    const buffos = character?.buffos;
    useEffect(() => {
        if (!characterId || !buffos?.length) return;

        let timer: ReturnType<typeof setTimeout> | undefined;
        let cancelled = false;
        const expiresAt = (buff: typeof buffos[number]) =>
            buff.buff_inicialization + buff.buff_duration * 1000;

        const schedule = (retryDelay?: number) => {
            if (timer) clearTimeout(timer);
            if (cancelled) return;
            const nextExpiry = Math.min(...buffos.map(expiresAt));
            const delay = retryDelay ?? Math.max(0, nextExpiry - Date.now());
            timer = setTimeout(() => { void checkExpired(); }, Math.min(delay, 2_147_483_647));
        };

        const checkExpired = async () => {
            if (cancelled) return;
            if (!buffos.some(buff => expiresAt(buff) <= Date.now())) {
                schedule();
                return;
            }
            if (refreshInFlight.current) {
                schedule(250);
                return;
            }
            refreshInFlight.current = true;
            try {
                await runCharacterMutation(characterId, async () => {
                    if (cancelled) return;
                    const response: RefreshBuffsResponse = await refreshBuffsRequest(characterId);
                    if (cancelled) return;
                    setCharacter(current => current?.id === characterId
                        ? { ...current, stats: response.stats, atributos: response.attributes, buffos: response.buffos }
                        : current);
                });
                // Si el reloj del cliente está adelantado, evitamos un ciclo de peticiones inmediatas.
                schedule(1000);
            } catch {
                schedule(5000);
            } finally {
                refreshInFlight.current = false;
            }
        };

        const onVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                if (timer) clearTimeout(timer);
                void checkExpired();
            }
        };
        document.addEventListener("visibilitychange", onVisibilityChange);
        schedule();
        return () => {
            cancelled = true;
            if (timer) clearTimeout(timer);
            document.removeEventListener("visibilitychange", onVisibilityChange);
        };
    }, [characterId, buffos, runCharacterMutation]);

    const updateInventoryItemPosition = useCallback((characterId: string, movedItem: MoveInventoryItemResponse) => {
        setCharacter((current) => {
            // Una respuesta pendiente no debe actualizar otro personaje ni reabrir una sesión cerrada.
            if (!current || current.id !== characterId) return current;

            return {
                ...current,
                inventario: current.inventario.map((item) => item.id === movedItem.id
                    ? { ...item, position: { ...movedItem.position } }
                    : item),
            };
        });
    }, []);

    const applyEquipmentResponse = useCallback((characterId: string, response: EquipItemResponse) => {
        setCharacter((current) => current?.id === characterId
            ? applyCharacterActionResponse(current, response, applyEquipmentToCharacter)
            : current);
    }, []);

    const applyUnequipmentResponse = useCallback((characterId: string, response: UnequipItemResponse) => {
        setCharacter((current) => current?.id === characterId
            ? applyCharacterActionResponse(current, response, applyUnequipmentToCharacter)
            : current);
    }, []);

    const applyEquipmentSlotPurchaseResponse = useCallback((characterId: string, response: BuyEquipmentSlotResponse) => {
        setCharacter((current) => current?.id === characterId
            ? applyMissionRewardUpdatesToCharacter({
                ...current,
                equipo_options: { ...response.equipo_options },
                ...(response.currency === 'yang' ? { yang: response.yang } : {}),
            }, response)
            : current);
    }, []);

    const applyEquipmentSelectionResponse = useCallback((characterId: string, response: SelectEquipmentResponse) => {
        setCharacter((current) => current?.id === characterId
            ? applyMissionRewardUpdatesToCharacter({
                ...current,
                equipo_selected: response.equipo_selected,
                stats: response.stats,
                atributos: response.attributes,
                type_weapon: response.type_weapon,
            }, response)
            : current);
    }, []);

    const applyAttributeIncreaseResponse = useCallback((characterId: string, response: IncreaseCharacterAttributeResponse) => {
        setCharacter((current) => current?.id === characterId
            ? applyMissionRewardUpdatesToCharacter({
                ...current,
                stats: response.stats,
                atributos: response.attributes,
                puntos_atributos: response.puntos_atributos,
            }, response)
            : current);
    }, []);

    const applySpecialitySelectionResponse = useCallback((characterId: string, response: SelectCharacterSpecialityResponse) => {
        setCharacter(current => current?.id === characterId
            ? applyCharacterActionResponse(current, response, applySpecialitySelectionToCharacter)
            : current);
    }, []);

    const applyPotionUseResponse = useCallback((characterId: string, response: UsePotionResponse | UseReservePotionResponse | QuickHealResponse) => {
        setCharacter((current) => current?.id === characterId
            ? applyCharacterActionResponse(current, response, applyPotionUseResponseToCharacter)
            : current);
    }, []);

    const applyBuffResponse = useCallback((characterId: string, response: ApplyBuffResponse) => {
        setCharacter((current) => current?.id === characterId
            ? applyCharacterActionResponse(current, response, applyBuffResponseToCharacter)
            : current);
    }, []);

    const applyFightResultResponse = useCallback((characterId: string, response: CharacterFightResultResponse) => {
        setCharacter(current => current?.id === characterId
            ? applyMissionRewardUpdatesToCharacter({ ...current, ...response.character }, response)
            : current);
    }, []);

    const applyChestResponse = useCallback((characterId: string, response: OpenChestResponse) => {
        setCharacter(current => current?.id === characterId
            ? applyCharacterActionResponse(current, response, applyChestResponseToCharacter)
            : current);
    }, []);

    const applySplitInventoryItemResponse = useCallback((characterId: string, response: SplitInventoryItemResponse) => {
        setCharacter((current) => current?.id === characterId
            ? applySplitInventoryResponseToCharacter(current, response)
            : current);
    }, []);

    const applyMergeInventoryItemsResponse = useCallback((characterId: string, response: MergeInventoryItemsResponse) => {
        setCharacter((current) => current?.id === characterId
            ? applyMergeInventoryResponseToCharacter(current, response)
            : current);
    }, []);

    const applyDiscardInventoryItemResponse = useCallback((characterId: string, response: DiscardInventoryItemResponse) => {
        setCharacter((current) => current?.id === characterId
            ? { ...current, inventario: current.inventario.filter((item) => item.id !== response.id) }
            : current);
    }, []);

    const enterGame = async (characterSummary: CharacterSummary) => {
        if (loading.current) return
        try {
            setSessionEndReason(null);
            setGameConfig(null);
            loading.current = true
            modal.showLoadingModal('Cargando mundo...')
            const [data, config] = await Promise.all([
                getCharacterSessionRequest(characterSummary.id),
                getGameConfigRequest(characterSummary.id),
            ])
            setGameConfig(config)
            setCharacter(data)
            modal.closeLoadingModal()
        } catch (error) {
            modal.closeLoadingModal()
            modal.showErrorModal(error)
        } finally {
            loading.current = false
        }
    }

    const handleSessionReplaced = () => {
        setSessionEndReason('replaced');
        modal.closeLoadingModal();

        modal.showNotificationModal({
            title: 'Sesión reemplazada, Tu cuenta se conectó con otro personaje. Serás devuelto a la selección de personaje.',
            onClickButton: () => {
                setCharacter(null);
                setGameConfig(null);
                setSessionEndReason(null);
                navigate(RouterPaths.CHARACTER_SELECTION, { replace: true });
            },
        });

    }

    const { disconnect, isConnected, isReady, worldSessionId } = useGameSocket({ characterId: character?.id, onSessionReplaced: handleSessionReplaced })

    const leaveGame = useCallback(() => {
        disconnect();
        setCharacter(null);
        setGameConfig(null);
        setSessionEndReason(null);
        navigate(RouterPaths.LANDING_PAG, { replace: true });
    }, [disconnect, navigate]);

    const leaveGameToCharacterSelection = useCallback(() => {
        disconnect();
        setCharacter(null);
        setGameConfig(null);
        setSessionEndReason(null);
        navigate(RouterPaths.CHARACTER_SELECTION, { replace: true });
    }, [disconnect, navigate]);

    return (
        <CharacterSessionContext.Provider value={{
            character,
            gameConfig,
            enterGame,
            updateInventoryItemPosition,
            applyEquipmentResponse,
            applyUnequipmentResponse,
            applyEquipmentSlotPurchaseResponse,
            applyEquipmentSelectionResponse,
            applyAttributeIncreaseResponse,
            applyAttributeResetResponse,
            applySpecialityResetResponse,
            applySpecialitySelectionResponse,
            applySkillUpgradeResponse,
            applyPotionUseResponse,
            applyBuffResponse,
            applyChestResponse,
            applyMissionClaimResponse,
            applyMissionAcceptResponse,
            applyOnboardingResponse,
            applyMissionListResponse,
            applyFightResultResponse,
            applyHistoryRewardsClaimResponse,
            applyShopPurchaseResponse,
            applyShopSaleResponse,
            applyForgeUpgradeResponse,
            applyStoneInsertionResponse,
            applyStoneExtractionResponse,
            applyStoneCleaningResponse,
            applyStoneSlotsResponse,
            applyEnchantResponse,
            historyRewardClaims,
            runCharacterMutation,
            applySplitInventoryItemResponse,
            applyMergeInventoryItemsResponse,
            applyDiscardInventoryItemResponse,
            isConnected,
            sessionEndReason,
            isReady,
            leaveGame,
            worldSessionId,
            leaveGameToCharacterSelection

        }}>
            {children}
        </CharacterSessionContext.Provider>
    )
}
