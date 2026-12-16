export const CHARACTER_MISSIONS_ROUTES = {
    accept: (characterId: string) => `character/${encodeURIComponent(characterId)}/missions/accept`,
    list: (characterId: string) => `character/${encodeURIComponent(characterId)}/missions`,
    claim: (characterId: string) => `character/${encodeURIComponent(characterId)}/missions/claim`,
};
