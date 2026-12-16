export const CHARACTER_SESSION_ROUTES = {
    completeOnboarding: (id: string) => `character/${encodeURIComponent(id)}/onboarding/complete`,
    getCharacterSession: (id: string) => (
        `character/${id}`
    ),
    getGameConfig: () => 'game-data/config',
}
