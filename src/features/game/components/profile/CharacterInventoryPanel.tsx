import type { CharacterSession } from "netim2-shared";
import { Inventory } from "../../../inventory/Inventory";
import { useCharacterSession } from "../../../characterSession/hooks/useCharacterSession";
import { AppliedBuffTooltip } from "./AppliedBuffTooltip";
import { useQuickHeal } from "../../../inventory/hooks/useQuickHeal";
import { getItemImagePath } from "../../../inventory/getItemImagePath";

export const CharacterInventoryPanel = ({ character }: { character: CharacterSession }) => {
    const { gameConfig } = useCharacterSession();
    const { confirmQuickHeal, isPending } = useQuickHeal();

    return (
    <div data-tutorial-target="inventory" className="h-full w-full bg-[url('/game/marco-inventario-horizontal.png')] bg-[length:100%_100%] bg-no-repeat font-sans">
        <div className="flex h-[17%] w-full items-center px-[3%]">
            <h2 className="text-[17px] mt-3 font-semibold text-[#e9cf99] [text-shadow:0_1px_2px_#000]">
                Inventario
            </h2>
            <button
                type="button"
                onClick={confirmQuickHeal}
                disabled={isPending}
                aria-label="Curación rápida de vida y maná"
                data-tutorial-target="quick-heal"
                title="Curación rápida de vida y maná"
                className="mt-3 ml-2 size-7 shrink-0 cursor-pointer rounded hover:brightness-125 focus-visible:outline-2 focus-visible:outline-amber-200 disabled:cursor-wait disabled:opacity-50"
            >
                <img src="/utils/auto-potion.png" alt="" className="size-full object-contain" />
            </button>
        </div>
        <div className="ml-[3%] mt-2 flex h-[192px] w-[94%] min-w-0">
            <Inventory items={character.inventario} character={character} />
            <hr aria-hidden="true" className="mx-5 h-full w-px shrink-0 border-0 bg-[#a97735]/75" />
            <div className="flex min-w-0 flex-1 flex-col text-[#e9cf99]">
                <section className="flex h-[58%] flex-col border-b border-[#a97735]/75">
                    <h3 className="text-center text-[16px] font-semibold">Buffos</h3>
                    <p className="text-center text-[11px] text-[#c7ced8]">
                        {character.buffos.length} / {gameConfig?.buff.max_active_buff ?? "—"}
                    </p>
                    {character.buffos?.length ? (
                        <div className="flex min-h-0 flex-1 flex-wrap content-start justify-center gap-2 overflow-y-auto px-2 py-1">
                            {character.buffos.map((buff) => (
                                <AppliedBuffTooltip key={buff.id_buff} buff={buff} />
                            ))}
                        </div>
                    ) : (
                        <p className="flex min-h-0 flex-1 items-center justify-center text-[12px] text-[#c7ced8]">
                            No tiene buffos activados
                        </p>
                    )}
                </section>
                <section className="flex min-h-0 flex-1 items-center justify-center gap-3">
                    <h3 className="text-[16px] font-semibold">Montura:</h3>
                    {character.montura ? (
                        <div className="flex min-w-0 items-center gap-2">
                            <img src={getItemImagePath(character.montura.idItem) ?? undefined} alt="" className="h-[32px] w-[32px] shrink-0 object-contain" />
                            <span className="truncate text-[12px] text-[#c7ced8]">{character.montura.montura.name}</span>
                        </div>
                    ) : (
                        <span className="text-[12px] text-[#c7ced8]">No tienes montura equipada</span>
                    )}
                </section>
            </div>
        </div>
    </div>
    );
};
