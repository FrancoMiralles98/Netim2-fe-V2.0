import type { EnchantItemRequest, EnchantItemResponse, GetEnchantBonusesRequest, GetEnchantBonusesResponse } from "netim2-shared";
import type { EnchantAdditionOperation } from "../utils/enchant-addition";
import type { EnchantChangeOperation } from "../utils/enchant-change";
import { http } from "../../../api/http";
import type { ApiResponse } from "../../../api/types/api-response.type";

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
