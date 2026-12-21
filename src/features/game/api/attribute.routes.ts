export const ATTRIBUTE_ROUTES = {
    reset: (characterId: string) => `character/${encodeURIComponent(characterId)}/attributes/reset`,
    increase: (characterId: string) => `character/${characterId}/attributes/increase`,
};
