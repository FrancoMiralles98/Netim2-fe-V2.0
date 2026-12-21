import type { AcceptMissionResponse, MissionActionResponse, MissionListEntry, MissionListResponse, ResolvedRaceEquipmentReward } from "netim2-shared";

/** Vista previa resuelta por el backend para la raza del personaje; no se generan equipos en el cliente. */
export type MissionWithRewardPreviews = MissionListEntry & {
    resolvedRaceEquipmentRewards?: readonly ResolvedRaceEquipmentReward[];
};
export type MissionListWithRewardsResponse = MissionActionResponse<Omit<MissionListResponse, "available" | "active"> & {
    available: MissionWithRewardPreviews[];
    active: MissionWithRewardPreviews[];
}>;
export type AcceptMissionWithRewardsResponse = MissionActionResponse<Omit<AcceptMissionResponse, "mission"> & { mission: MissionWithRewardPreviews }>;
