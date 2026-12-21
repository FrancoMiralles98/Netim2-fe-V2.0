import type { AttributesRefKeys, CharacterSession } from "netim2-shared";
import { getAttributeRefundPoints } from "./attribute-reset";
import { ATTRIBUTE_ESSENCES } from "../../shared/animations/capitan-animations/attribute-essence-renderer";
import { CharacterResetModal } from "./CharacterResetModal";

export const AttributeResetModal = ({ character, attribute, materialId, onCancel, onConfirm }: {
    character: CharacterSession; attribute: AttributesRefKeys; materialId: number; onCancel: () => void; onConfirm: () => void;
}) => {
    const name = ATTRIBUTE_ESSENCES.find(entry => entry.stat === attribute)!.name;
    const refund = getAttributeRefundPoints(character, attribute);
    return (
        <CharacterResetModal character={character} title={`Restablecer ${name}`} materialId={materialId} canConfirm={refund > 0} onCancel={onCancel} onConfirm={onConfirm}>
            <p className="mt-4">¿Querés restablecer {name} a su valor inicial?</p>
            <p className="mt-3 text-xs">Recuperarás <strong className="text-emerald-200">{refund} puntos de atributo</strong>. Las bonificaciones del equipo se conservan.</p>
            <p className="mt-2 text-xs">Puntos disponibles después: <strong className="text-[#efd09a]">{character.puntos_atributos + refund}</strong></p>
            {refund === 0 && <p className="mt-3 text-xs text-red-400">Este atributo no tiene puntos invertidos para restablecer.</p>}
        </CharacterResetModal>
    );
};
