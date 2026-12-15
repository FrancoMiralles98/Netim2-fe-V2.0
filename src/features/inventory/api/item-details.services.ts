import type { GetItemsRequest, GetItemsResponse, ItemDetailsQuery, RewardOptions } from "netim2-shared";
import { http } from "../../../api/http";
import type { ApiResponse } from "../../../api/types/api-response.type";
import { ITEM_DETAILS_ROUTES } from "./item-details.routes";

// Extensión provisional hasta incorporar rewardOptions al contrato compartido de consulta.
export type ItemRewardDetailsRequest = Omit<GetItemsRequest, "items"> & {
    items: (ItemDetailsQuery & { rewardOptions?: RewardOptions })[];
};

export const getItemsRequest = async (body: ItemRewardDetailsRequest): Promise<GetItemsResponse> => {
    const response = await http.post<ApiResponse<GetItemsResponse>>(ITEM_DETAILS_ROUTES.getItems, body);
    return response.data.data;
};
