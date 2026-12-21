import type { CharacterSession } from "netim2-shared";

export const applyOnboardingToCharacter = (
    character: CharacterSession | null,
    characterId: string,
    response: Pick<CharacterSession, "beginning">,
): CharacterSession | null => character?.id === characterId
    ? { ...character, beginning: response.beginning }
    : character;
