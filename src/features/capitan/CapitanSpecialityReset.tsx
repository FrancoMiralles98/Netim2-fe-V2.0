import type { CharacterSession } from "netim2-shared";
import { SPECIALITIES_BY_RACE, SPECIALITY_BUTTON_IMAGES } from "../game/components/skills/SpecialitySelection/specialities.config";
import { useCharacterSession } from "../characterSession/hooks/useCharacterSession";
import { useSpecialityReset } from "./useSpecialityReset";
import { CharacterResetModal } from "./CharacterResetModal";
import { getSpecialityRefundPoints } from "./speciality-reset";

export const CapitanSpecialityReset = ({ character }: { character: CharacterSession }) => {
    const speciality = SPECIALITIES_BY_RACE[character.raza].find(option => option.icon === character.especialidad);
    const reset = useSpecialityReset(character.id);
    const { gameConfig } = useCharacterSession();
    const materialId = gameConfig?.capitan.reset_especialidad;
    const refundedPoints = getSpecialityRefundPoints(character.hab);

    return (
        <div className="capitan-speciality-reset">
            <h2>Especialidad Elegida</h2>
            {speciality ? (
                <img className="capitan-speciality-reset-artwork" src={SPECIALITY_BUTTON_IMAGES[speciality.icon]} alt={speciality.name} />
            ) : (
                <p className="capitan-speciality-reset-empty">Todavía no elegiste una especialidad.</p>
            )}
            <button type="button" className="capitan-section-button capitan-speciality-reset-button" disabled={!speciality || reset.isPending} onClick={reset.select}>
                Restablecer
            </button>
            <div className="capitan-speciality-reset-notice">
                <p>*Importante</p>
                <ul>
                    <li>Se devolverán todos los puntos de habilidad utilizados.</li>
                    <li>No se recuperarán los materiales utilizados para subir de nivel las habilidades.</li>
                </ul>
            </div>
            {reset.isConfirming && speciality && materialId !== undefined && (
                <CharacterResetModal character={character} title="Restablecer especialidad" materialId={materialId} onCancel={reset.cancel} onConfirm={() => void reset.confirm()}>
                    <p className="mt-4">¿Querés restablecer la especialidad {speciality.name}?</p>
                    <p className="mt-3 text-xs">Recuperarás <strong className="text-emerald-200">{refundedPoints} puntos de habilidad</strong>.</p>
                    <p className="mt-2 text-xs">Puntos disponibles después: <strong className="text-[#efd09a]">{character.puntos_habilidad + refundedPoints}</strong></p>
                    <p className="mt-3 text-xs text-red-400">Se quitarán la especialidad y sus habilidades. No se recuperarán los materiales utilizados para subirlas de nivel.</p>
                </CharacterResetModal>
            )}
        </div>
    );
};
