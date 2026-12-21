import type { MissionRewardDetail } from "netim2-shared";
import type { MissionJournalProps } from "./MissionJournalView";
import { formatExperienceReward } from "../../../../shared/formatters/experience-reward";
import { MiniTooltip } from "../../../../shared/tooltip/components/MiniTooltip";
import { InventoryItemTooltip } from "../../../inventory/components/InventoryItemTooltip";
import { InventoryItemVisual } from "../../../inventory/components/InventoryItemVisual";
import { INVENTORY_SLOT_SIZE } from "../../../inventory/inventory.constants";

export const MissionRewardGroup = ({ character, title, rewards, received = false, compact = false }: MissionJournalProps & {
    title: string; rewards: readonly MissionRewardDetail[]; received?: boolean; compact?: boolean;
}) => {
    if (!rewards.length) return null;
    const itemRewards = rewards.filter(reward => reward.type === "item");
    const scale = compact ? .85 : 1;
    return <section aria-label={title} className={`rounded-sm border border-[#a18147]/40 bg-[#17120c]/75 ${compact ? "mt-2 p-2" : "p-3"}`}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h5 className={`font-serif font-semibold text-[#f5d28a] ${compact ? "text-xs" : "text-sm"}`}><span aria-hidden="true">◇ </span>{title}</h5>
            <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums">
                {rewards.map((reward, index) => reward.type === "exp" ? <li key={index}>
                    <MiniTooltip text={`Experiencia a recibir: ${reward.amount.toLocaleString("es-AR")}`} className="items-center gap-1.5">
                        <img src="/utils/exp-icon.png" alt="EXP" className="size-4 shrink-0 object-contain" />
                        <span>{formatExperienceReward(reward.amount, character.exp_next_lv)}</span>
                    </MiniTooltip>
                </li> : reward.type === "yang" ? <li key={index} className="flex items-center gap-1.5">
                    <img src="/utils/yang-icon.png" alt="Yang" className="size-4 shrink-0 object-contain" /><span>{reward.amount.toLocaleString("es-AR")}</span>
                </li> : null)}
            </ul>
            {received && <span className="ml-auto text-[11px] text-emerald-200">✓ Entregadas</span>}
        </div>
        {itemRewards.length > 0 && <ul className="mt-2 flex flex-wrap items-start gap-2">
            {itemRewards.map(({ item }, index) => {
                const width = item.size.cols * INVENTORY_SLOT_SIZE * scale;
                const height = 3 * INVENTORY_SLOT_SIZE * scale;
                return <li key={index} className="shrink-0 border border-[#8e683b]/50 bg-[url('/game/inventory/bg_item.png')] bg-repeat" style={{ width, height, backgroundSize: `${INVENTORY_SLOT_SIZE * scale}px` }}>
                    <InventoryItemTooltip item={item} character={character} showPrice={false}>
                        <div className="w-full" style={{ height: Math.min(item.size.rows, 3) * INVENTORY_SLOT_SIZE * scale }}><InventoryItemVisual item={item} /></div>
                    </InventoryItemTooltip>
                </li>;
            })}
        </ul>}
    </section>;
};
