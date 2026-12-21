import type { AcceptMissionRequest, ClaimMissionRequest, ClaimMissionResponse } from "netim2-shared";
import type { AcceptMissionWithRewardsResponse, MissionListWithRewardsResponse } from "../types/mission-rewards.type";
import { http } from "../../../api/http";
import type { ApiResponse } from "../../../api/types/api-response.type";
import { CHARACTER_MISSIONS_ROUTES } from "./character-missions.routes";

export const acceptCharacterMissionRequest = async (characterId: string, body: AcceptMissionRequest): Promise<AcceptMissionWithRewardsResponse> => {
    const response = await http.post<ApiResponse<AcceptMissionWithRewardsResponse>>(CHARACTER_MISSIONS_ROUTES.accept(characterId), body);
    return response.data.data;
};

export const getCharacterMissionsRequest = async (characterId: string, signal: AbortSignal): Promise<MissionListWithRewardsResponse> => {
    const response = await http.get<ApiResponse<MissionListWithRewardsResponse>>(
        CHARACTER_MISSIONS_ROUTES.list(characterId),
        { signal },
    );
    return response.data.data;
};

export const claimCharacterMissionRequest = async (characterId: string, body: ClaimMissionRequest): Promise<ClaimMissionResponse> => {
    const response = await http.post<ApiResponse<ClaimMissionResponse>>(
        CHARACTER_MISSIONS_ROUTES.claim(characterId),
        body,
    );
    return response.data.data;
};
