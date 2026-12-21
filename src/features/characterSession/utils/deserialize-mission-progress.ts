import type { MissionProgressResponse } from "netim2-shared";

export const deserializeMissionProgress = ({ startedAt, expiresAt, completedAt, ...progress }: MissionProgressResponse) => ({
    ...progress,
    startedAt: new Date(startedAt),
    ...(expiresAt ? { expiresAt: new Date(expiresAt) } : {}),
    ...(completedAt ? { completedAt: new Date(completedAt) } : {}),
});
