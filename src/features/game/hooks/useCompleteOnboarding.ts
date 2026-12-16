import { useEffect, useRef, useState } from "react";
import type { CharacterSession } from "netim2-shared";
import { completeCharacterOnboardingRequest } from "../../characterSession/api/character-session.services";
import { useCharacterSession } from "../../characterSession/hooks/useCharacterSession";

export const useCompleteOnboarding = (character: Pick<CharacterSession, "id" | "beginning">) => {
    const { runCharacterMutation, applyOnboardingResponse } = useCharacterSession();
    const [isPending, setIsPending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const pending = useRef(false);
    const mounted = useRef(false);

    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    const complete = async () => {
        if (!character.beginning || pending.current) return;
        pending.current = true;
        setIsPending(true);
        setError(null);
        try {
            await runCharacterMutation(character.id, async () => {
                const response = await completeCharacterOnboardingRequest(character.id);
                applyOnboardingResponse(character.id, response);
                if (response.beginning && mounted.current) {
                    setError("No se pudo completar la bienvenida. Volvé a intentarlo.");
                }
            });
        } catch {
            if (mounted.current) setError("No se pudo confirmar la bienvenida. Volvé a intentarlo.");
        } finally {
            pending.current = false;
            if (mounted.current) setIsPending(false);
        }
    };

    return { complete, isPending, error };
};
