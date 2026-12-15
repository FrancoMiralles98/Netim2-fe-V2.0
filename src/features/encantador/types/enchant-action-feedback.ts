import type { EnchantChangeGroup } from "../utils/enchant-change";

export interface EnchantActionFeedback {
    itemId: string;
    group: EnchantChangeGroup;
    status: "success" | "failed";
    message: string;
}
