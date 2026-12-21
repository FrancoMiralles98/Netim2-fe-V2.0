import type { ApplyBuffResponse, BuyEquipmentSlotResponse, CharacterSession, CharacterSummary, DiscardInventoryItemResponse, EquipItemResponse, GameConfigResponse, IncreaseCharacterAttributeResponse, MergeInventoryItemsResponse, MoveInventoryItemResponse, OpenChestResponse, SelectEquipmentResponse, SplitInventoryItemResponse, UnequipItemResponse, UsePotionResponse, UseReservePotionResponse } from "netim2-shared";
import type { SessionEndReason } from "./session-end-reason.type";
import type { EnchantItemResponse } from "netim2-shared";
import type { UpgradeForgeItemResponse } from "netim2-shared";
import type { InsertStoneResponse } from "netim2-shared";
import type { ExtractStoneResponse } from "netim2-shared";
import type { CleanStonesResponse } from "netim2-shared";
import type { RerollStoneSlotsResponse } from "netim2-shared";
import type { QuickHealResponse } from "netim2-shared";
import type { ClaimMissionResponse, SelectCharacterSpecialityResponse } from "netim2-shared";
import type { CharacterFightResultResponse } from "netim2-shared";
import type { ClaimCharacterHistoryRewardsResponse, ClaimHistoryRewardsResponse } from "netim2-shared";
import type { BuyShopItemResponse, SellShopItemResponse } from "netim2-shared";
import type { AcceptMissionResponse, MissionListResponse } from "netim2-shared";
import type { ResetCharacterAttributeResponse } from "netim2-shared";
import type { ResetCharacterSpecialityResponse } from "netim2-shared";


export interface CharacterSessionContextValue {
    applySpecialityResetResponse: (characterId: string, response: ResetCharacterSpecialityResponse) => void;
    applyAttributeResetResponse: (characterId: string, response: ResetCharacterAttributeResponse) => void;
    applyOnboardingResponse: (characterId: string, response: Pick<CharacterSession, "beginning">) => void;
    applyMissionAcceptResponse: (characterId: string, response: AcceptMissionResponse) => void;
    applyMissionListResponse: (characterId: string, response: MissionListResponse) => void;
    applyStoneSlotsResponse: (characterId: string, response: RerollStoneSlotsResponse) => void;
    applyEnchantResponse: (characterId: string, response: EnchantItemResponse) => void;
    applyStoneCleaningResponse: (characterId: string, response: CleanStonesResponse) => void;
    applyStoneExtractionResponse: (characterId: string, response: ExtractStoneResponse) => void;
    applyStoneInsertionResponse: (characterId: string, response: InsertStoneResponse) => void;
    applyForgeUpgradeResponse: (characterId: string, response: UpgradeForgeItemResponse) => void;
    applyShopSaleResponse: (characterId: string, response: SellShopItemResponse) => void;
    applyShopPurchaseResponse: (characterId: string, response: BuyShopItemResponse) => void;
    historyRewardClaims: Record<string, ClaimHistoryRewardsResponse>;
    applyHistoryRewardsClaimResponse: (characterId: string, response: ClaimCharacterHistoryRewardsResponse) => void;
    applyFightResultResponse: (characterId: string, response: CharacterFightResultResponse) => void;
    applySkillUpgradeResponse: (characterId: string, response: import("netim2-shared").UpgradeCharacterSkillResponse) => void;
    character: CharacterSession | null
    gameConfig: GameConfigResponse | null
    isReady: boolean;
    sessionEndReason: SessionEndReason
    isConnected: boolean;
    worldSessionId: string | null
    enterGame: (character: CharacterSummary) => Promise<void>
    updateInventoryItemPosition: (characterId: string, movedItem: MoveInventoryItemResponse) => void
    applyEquipmentResponse: (characterId: string, response: EquipItemResponse) => void
    applyUnequipmentResponse: (characterId: string, response: UnequipItemResponse) => void
    applyEquipmentSlotPurchaseResponse: (characterId: string, response: BuyEquipmentSlotResponse) => void
    applyEquipmentSelectionResponse: (characterId: string, response: SelectEquipmentResponse) => void
    applyAttributeIncreaseResponse: (characterId: string, response: IncreaseCharacterAttributeResponse) => void
    applySpecialitySelectionResponse: (characterId: string, response: SelectCharacterSpecialityResponse) => void;
    applyPotionUseResponse: (characterId: string, response: UsePotionResponse | UseReservePotionResponse | QuickHealResponse) => void
    applyBuffResponse: (characterId: string, response: ApplyBuffResponse) => void
    applyChestResponse: (characterId: string, response: OpenChestResponse) => void
    applyMissionClaimResponse: (characterId: string, response: ClaimMissionResponse) => void
    runCharacterMutation: <T>(characterId: string, action: () => Promise<T>) => Promise<T>
    applySplitInventoryItemResponse: (characterId: string, response: SplitInventoryItemResponse) => void
    applyMergeInventoryItemsResponse: (characterId: string, response: MergeInventoryItemsResponse) => void
    applyDiscardInventoryItemResponse: (characterId: string, response: DiscardInventoryItemResponse) => void
    leaveGame: () => void
    leaveGameToCharacterSelection: () => void

}
