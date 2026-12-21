import type { CharacterSession, GameConfigResponse } from "netim2-shared"
import { http } from "../../../api/http"
import type { ApiResponse } from "../../../api/types/api-response.type"
import { CHARACTER_SESSION_ROUTES } from "./character-session.routes"

export const completeCharacterOnboardingRequest = async (characterId: string): Promise<Pick<CharacterSession, "beginning">> => {
    const response = await http.post<ApiResponse<Pick<CharacterSession, "beginning">>>(
        CHARACTER_SESSION_ROUTES.completeOnboarding(characterId),
    );
    return response.data.data;
};

export const getCharacterSessionRequest = async (characterId: string): Promise<CharacterSession> => {
    const request = await http.get<ApiResponse<CharacterSession>>(
        CHARACTER_SESSION_ROUTES.getCharacterSession(characterId))

    return request.data.data
}

export const getGameConfigRequest = async (characterId: string): Promise<GameConfigResponse> => {
    const response = await http.get<ApiResponse<GameConfigResponse>>(
        CHARACTER_SESSION_ROUTES.getGameConfig(), {
            params: { characterId },
        })

    return response.data.data
}
