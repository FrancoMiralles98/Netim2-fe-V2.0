import type { EnchantItemRequest, EnchantItemResponse, GetEnchantBonusesRequest, GetEnchantBonusesResponse } from "netim2-shared";
import type { ChangeRandomImplicitRequest, ChangeRandomImplicitResponse } from "netim2-shared";
import type { RerollItemLvRequest, RerollItemLvResponse } from "netim2-shared";
import type { LockBonusRequest, LockBonusResponse, UnlockBonusRequest, UnlockBonusResponse } from "netim2-shared";
import type { EnchantAdditionOperation } from "../utils/enchant-addition";
import type { EnchantChangeOperation } from "../utils/enchant-change";
import { http } from "../../../api/http";
import type { ApiResponse } from "../../../api/types/api-response.type";

export const lockEnchantBonusRequest = async (characterId: string, body: LockBonusRequest): Promise<LockBonusResponse> => {
    const response = await http.post<ApiResponse<LockBonusResponse>>(
        `npc/encantador/characters/${encodeURIComponent(characterId)}/explicit/lock`, body,
    );
    return response.data.data;
};

export const unlockEnchantBonusRequest = async (characterId: string, body: UnlockBonusRequest): Promise<UnlockBonusResponse> => {
    const response = await http.post<ApiResponse<UnlockBonusResponse>>(
        `npc/encantador/characters/${encodeURIComponent(characterId)}/explicit/unlock`, body,
    );
    return response.data.data;
};

export const rerollItemLvRequest = async (characterId: string, body: RerollItemLvRequest): Promise<RerollItemLvResponse> => {
    const response = await http.post<ApiResponse<RerollItemLvResponse>>(
        `npc/encantador/characters/${encodeURIComponent(characterId)}/itemlv/reroll`, body,
    );
    return response.data.data;
};

export const changeRandomImplicitRequest = async (
    characterId: string,
    body: ChangeRandomImplicitRequest,
): Promise<ChangeRandomImplicitResponse> => {
    const response = await http.post<ApiResponse<ChangeRandomImplicitResponse>>(
        `npc/encantador/characters/${encodeURIComponent(characterId)}/random-implicit/change`, body,
    );
    return response.data.data;
};

export const getEnchantBonusesRequest = async (
    params: GetEnchantBonusesRequest,
    signal: AbortSignal,
): Promise<GetEnchantBonusesResponse> => {
    const response = await http.get<ApiResponse<GetEnchantBonusesResponse>>(
        "npc/encantador/bonuses", { params, signal },
    );
    return response.data.data;
};

const ENCHANT_ADDITION_ROUTES = {
    add_explicit: "explicit/add",
    add_fifth: "explicit/add-fifth",
    add_6_7: "6-7/add",
} as const satisfies Record<EnchantAdditionOperation, string>;

export const addEnchantBonusRequest = async (
    characterId: string,
    operation: EnchantAdditionOperation,
    body: EnchantItemRequest,
): Promise<EnchantItemResponse> => {
    const response = await http.post<ApiResponse<EnchantItemResponse>>(
        `npc/encantador/characters/${encodeURIComponent(characterId)}/${ENCHANT_ADDITION_ROUTES[operation]}`, body,
    );
    return response.data.data;
};

const ENCHANT_CHANGE_ROUTES = {
    change_explicit: "explicit/change",
    change_6_7: "6-7/change",
} as const satisfies Record<EnchantChangeOperation, string>;

export const changeEnchantBonusRequest = async (
    characterId: string,
    operation: EnchantChangeOperation,
    body: EnchantItemRequest,
): Promise<EnchantItemResponse> => {
    const response = await http.post<ApiResponse<EnchantItemResponse>>(
        `npc/encantador/characters/${encodeURIComponent(characterId)}/${ENCHANT_CHANGE_ROUTES[operation]}`, body,
    );
    return response.data.data;
};
