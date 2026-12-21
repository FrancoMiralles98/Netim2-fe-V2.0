import type { ItemDTO } from "netim2-shared";
import { InventoryItemTooltip } from "../../inventory/components/InventoryItemTooltip";
import { InventoryItemVisual } from "../../inventory/components/InventoryItemVisual";
import { EncantadorChanneling } from "../../../shared/animations";

interface EnchantMaterialOfferingProps {
    tutorialTarget?: string;
    material: ItemDTO;
    owned: number;
    isPending: boolean;
    label: string;
    chance: number;
    onAction?: () => void;
}

export const EnchantMaterialOffering = ({ material, owned, isPending, label, chance, onAction, tutorialTarget }: EnchantMaterialOfferingProps) => (
    <section aria-label={`Material requerido para ${label.toLowerCase()}`} className="enchant-add-material">
        <EncantadorChanneling active={isPending} className="enchant-add-material__main">
            <div className="enchant-add-material__content">
                <div className="enchant-add-material__slot">
                    <InventoryItemTooltip item={material} showPrice={false} showStock={false}>
                        <div className="h-full w-full scale-70" data-channeling="material">
                            <InventoryItemVisual item={material} showIndicators={false} />
                        </div>
                    </InventoryItemTooltip>
                </div>
                <div className="min-w-0">
                    <p className="enchant-add-material__name">{material.name}</p>
                    <p>1 unidad por intento</p>
                    <p className={owned > 0 ? "text-emerald-200" : "text-orange-300"}>{owned} disponibles</p>
                </div>
            </div>
            <div className="enchant-add-material__connector" data-channeling="connector" aria-hidden="true"><span>✧</span></div>
            <div className="enchant-add-material__action">
                <button type="button" data-tutorial-target={tutorialTarget} disabled={isPending || owned < 1 || !onAction} onClick={onAction} aria-busy={isPending} data-channeling="button" className="enchant-add-material__button">
                    <span className="enchant-add-material__button-label">
                        <span className={isPending ? "invisible" : undefined} aria-hidden={isPending}>{label}</span>
                        <span className={isPending ? undefined : "invisible"} aria-hidden={!isPending}>Canalizando…</span>
                    </span>
                </button>
                <p className="enchant-add-material__chance">
                    Probabilidad de éxito <span className="text-emerald-200">{chance.toLocaleString("es-AR", { maximumFractionDigits: 2 })}%</span>
                </p>
            </div>
        </EncantadorChanneling>
    </section>
);
