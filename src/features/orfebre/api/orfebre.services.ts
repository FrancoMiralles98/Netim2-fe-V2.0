import type { InsertStoneRequest, InsertStoneResponse } from "netim2-shared";
import type { ExtractStoneRequest, ExtractStoneResponse } from "netim2-shared";
import type { CleanStonesRequest, CleanStonesResponse } from "netim2-shared";
import type { RerollStoneSlotsRequest, RerollStoneSlotsResponse } from "netim2-shared";
import { http } from "../../../api/http";
import type { ApiResponse } from "../../../api/types/api-response.type";

export const rerollStoneSlotsRequest = async (characterId: string, body: RerollStoneSlotsRequest): Promise<RerollStoneSlotsResponse> => {
    const response = await http.post<ApiResponse<RerollStoneSlotsResponse>>(`npc/orfebre/characters/${encodeURIComponent(characterId)}/slots/reroll`, body);
    return response.data.data;
};

export const cleanStonesRequest = async (characterId: string, body: CleanStonesRequest): Promise<CleanStonesResponse> => {
    const response = await http.post<ApiResponse<CleanStonesResponse>>(`npc/orfebre/characters/${encodeURIComponent(characterId)}/clean`, body);
    return response.data.data;
};

export const extractStoneRequest = async (characterId: string, body: ExtractStoneRequest): Promise<ExtractStoneResponse> => {
    const response = await http.post<ApiResponse<ExtractStoneResponse>>(`npc/orfebre/characters/${encodeURIComponent(characterId)}/extract`, body);
    return response.data.data;
};

export const insertStoneRequest = async (characterId: string, body: InsertStoneRequest): Promise<InsertStoneResponse> => {
    const response = await http.post<ApiResponse<InsertStoneResponse>>(`npc/orfebre/characters/${encodeURIComponent(characterId)}/insert`, body);
    return response.data.data;
};
