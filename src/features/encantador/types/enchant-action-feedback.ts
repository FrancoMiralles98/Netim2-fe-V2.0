import type { EnchantAdditionGroup } from "../utils/enchant-addition";

export interface EnchantActionFeedback {
    itemId: string;
    group: EnchantAdditionGroup;
    status: "success" | "failed";
    message: string;
}
