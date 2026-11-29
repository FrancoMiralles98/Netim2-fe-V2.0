import {
    ItemHighUpgradeEffect,
    ItemLowLevelUpgradeEffect,
    ItemModerateUpgradeEffect,
} from "../../../shared/animations";
import type { ItemLowLevelUpgradeResult } from "../../../shared/animations";
import type { InventoryItem } from "netim2-shared";
import { getItemImagePath } from "../../inventory/getItemImagePath";

export interface ForgeAnimationState {
    id: number;
    item: Extract<InventoryItem, { type: "equip" }>;
    targetUpgradeLv: number;
    result: ItemLowLevelUpgradeResult;
}

interface ForgeUpgradeAnimationProps {
    animation: ForgeAnimationState;
    onComplete: () => void;
    onEndingStart: () => void;
    onError: () => void;
}

export const ForgeUpgradeAnimation = ({ animation, onComplete, onEndingStart, onError }: ForgeUpgradeAnimationProps) => {
    const { item, targetUpgradeLv, result } = animation;
    const Effect = targetUpgradeLv <= 4 ? ItemLowLevelUpgradeEffect
        : targetUpgradeLv <= 7 ? ItemModerateUpgradeEffect : ItemHighUpgradeEffect;
    const scale = Math.min(1, 72 / (item.size.rows * 32), 64 / (item.size.cols * 32));

    return (
        <div className="forge-current-item forge-upgrade-animation" role="status" aria-label="Mejora de equipo en curso">
            <Effect
                src={getItemImagePath(item.idItem) ?? item.img}
                alt={item.name}
                width={item.size.cols * 32 * scale}
                height={item.size.rows * 32 * scale}
                result={result}
                onComplete={onComplete}
                onEndingStart={onEndingStart}
                onError={onError}
            />
        </div>
    );
};
