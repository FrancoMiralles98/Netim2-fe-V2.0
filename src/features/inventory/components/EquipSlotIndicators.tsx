import type { PiedrasInItem } from "netim2-shared";

interface EquipSlotIndicatorsProps {
    slots: number;
    piedras: readonly Pick<PiedrasInItem, "idItem">[];
}

export const EquipSlotIndicators = ({ slots, piedras }: EquipSlotIndicatorsProps) => {
    if (slots <= 0) return null;

    return (
        <div className="pointer-events-none absolute top-[2px] left-[2px] z-3 flex flex-col gap-[2px]" aria-hidden="true">
            {Array.from({ length: slots }, (_, index) => (
                <span
                    key={index}
                    className={`h-[6px] w-[6px] rounded-full border border-white ${piedras[index]?.idItem === 0 ? "bg-red-500" : piedras[index] ? "bg-green-500" : "bg-black"}`}
                />
            ))}
        </div>
    );
};
