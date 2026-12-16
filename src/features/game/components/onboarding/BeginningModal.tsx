import { useEffect, useId, useRef } from "react";
import type { CharacterSession } from "netim2-shared";
import { useCompleteOnboarding } from "../../hooks/useCompleteOnboarding";
import "./beginning-modal.css";

const CORNERS = [
    { src: "/utils/AI_vistanativa.png", position: "top-0 left-0" },
    { src: "/utils/AD_vistanativa.png", position: "top-0 right-0" },
    { src: "/utils/BI_border.png", position: "bottom-0 left-0" },
    { src: "/utils/BD_border.png", position: "bottom-0 right-0" },
] as const;

export const BeginningModal = ({ character }: { character: Pick<CharacterSession, "id" | "beginning"> }) => {
    const dialog = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const descriptionId = useId();
    const { complete, isPending, error } = useCompleteOnboarding(character);

    useEffect(() => {
        const element = dialog.current;
        element?.showModal();
        return () => element?.close();
    }, []);

    return (
        <dialog
            ref={dialog}
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            aria-busy={isPending}
            onCancel={event => event.preventDefault()}
            className="beginning-modal"
        >
            <img src="/modal/Modal_beginning.jpg" alt="El Capitán te recibe en el reino" className="beginning-modal__image" />
            <div className="beginning-modal__message">
                {CORNERS.map(({ src, position }) => <img key={src} src={src} alt="" aria-hidden="true" className={`pointer-events-none absolute size-2.5 ${position}`} />)}
                <p className="beginning-modal__speaker">Capitán</p>
                <h2 id={titleId}>Bienvenido al reino, recluta</h2>
                <p id={descriptionId}>Ponte comodo. Cuando estés listo, vení a hablar conmigo para comenzar el tutorial. Te guiaré en tus primeros pasos.</p>
                {error && <p role="alert" className="beginning-modal__error">{error}</p>}
                <button type="button" disabled={isPending} onClick={() => void complete()} className="beginning-modal__accept">
                    {isPending ? "Confirmando..." : "Aceptar"}
                </button>
            </div>
        </dialog>
    );
};
