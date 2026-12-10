import type { PreviewForgeUpgradeRequest, PreviewForgeUpgradeWithFailureResponse, UpgradeForgeItemRequest, UpgradeForgeItemResponse } from "netim2-shared";
import { http } from "../../../api/http";
import type { ApiResponse } from "../../../api/types/api-response.type";

export const previewForgeUpgradeRequest = async (
    characterId: string,
    body: PreviewForgeUpgradeRequest,
    signal: AbortSignal,
): Promise<PreviewForgeUpgradeWithFailureResponse> => {
    const response = await http.post<ApiResponse<PreviewForgeUpgradeWithFailureResponse>>(
        `npc/herrero/characters/${encodeURIComponent(characterId)}/preview`, body, { signal },
    );
    return response.data.data;
};

export const upgradeForgeItemRequest = async (characterId: string, body: UpgradeForgeItemRequest): Promise<UpgradeForgeItemResponse> => {
    const response = await http.post<ApiResponse<UpgradeForgeItemResponse>>(
        `npc/herrero/characters/${encodeURIComponent(characterId)}/upgrade`, body,
    );
    return response.data.data;
};
