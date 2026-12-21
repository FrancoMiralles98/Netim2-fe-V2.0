import { useEffect, useId, useRef, useState } from "react";
import type { BonusRefKeys, CharacterSession } from "netim2-shared";
import { getBonusDescription } from "../../../../shared/tooltip/utils/bonus-info-tool-tip";
import { bonusDisplayName, bonusValueColor, formatBonusValue, resolveStatBonusValue } from "../../../../shared/formatters/stat-bonus";

type BonusCategory = keyof CharacterSession["stats"]["bonus"];

const BONUS_CATEGORIES: { key: BonusCategory; label: string }[] = [
    { key: "daño", label: "Ataque" },
    { key: "defensa", label: "Defensa" },
    { key: "cc", label: "CC" },
    { key: "miscs", label: "Miscs" },
];

const bonusNameCollator = new Intl.Collator("es", { sensitivity: "base" });

interface BonusPanelProps {
    character: CharacterSession;
}

export const BonusPanel = ({ character }: BonusPanelProps) => {
    const [activeCategory, setActiveCategory] = useState<BonusCategory>("daño");
    const [selectedBonus, setSelectedBonus] = useState<BonusRefKeys | null>(null);
    const [showOnlyValues, setShowOnlyValues] = useState(false);
    const [optionsOpen, setOptionsOpen] = useState(false);
    const optionsRef = useRef<HTMLDivElement>(null);
    const optionsButton = useRef<HTMLButtonElement>(null);
    const optionsId = useId();
    useEffect(() => {
        if (!optionsOpen) return;
        const closeOutside = (event: PointerEvent) => {
            if (event.target instanceof Node && !optionsRef.current?.contains(event.target)) setOptionsOpen(false);
        };
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") { setOptionsOpen(false); optionsButton.current?.focus(); }
        };
        document.addEventListener("pointerdown", closeOutside);
        document.addEventListener("keydown", closeOnEscape);
        return () => {
            document.removeEventListener("pointerdown", closeOutside);
            document.removeEventListener("keydown", closeOnEscape);
        };
    }, [optionsOpen]);

    const bonuses = (Object.entries(character.stats.bonus[activeCategory]) as [BonusRefKeys, number][])
        .map(([bonusRefKey, value]): [BonusRefKeys, number] => [
            bonusRefKey,
            resolveStatBonusValue(bonusRefKey, value, character.stats.general.va),
        ])
        .filter(([, value]) => !showOnlyValues || value !== 0)
        .sort(([firstKey], [secondKey]) =>
            bonusNameCollator.compare(bonusDisplayName(firstKey), bonusDisplayName(secondKey))
        );
    const splitAt = Math.ceil(bonuses.length / 2);
    const columns = [bonuses.slice(0, splitAt), bonuses.slice(splitAt)];
    const selectedValue = bonuses.find(([bonusRefKey]) => bonusRefKey === selectedBonus)?.[1];

    return (
        <section
            id="bonus"
            aria-label="Bonus del personaje"
            className="h-full min-h-0 min-w-0 flex-1 bg-[url('/game/marco-bonus-exterior.png')] bg-[length:100%_100%] bg-no-repeat text-[#e9dcc6]"
        >
            <header className="relative flex h-[16%] items-center justify-center text-[13px] text-[#f1cd79]">
                <h2 className="font-semibold">Bonus</h2>
                <div ref={optionsRef} className="absolute left-[5%] top-1/2 z-30 -translate-y-1/2">
                    <button ref={optionsButton} type="button" aria-expanded={optionsOpen} aria-controls={optionsId} onClick={() => setOptionsOpen(open => !open)} className="flex cursor-pointer items-center gap-1.5 rounded px-1 py-1 text-[11px] hover:bg-[#513718]/50 hover:text-[#ffe6a1] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#e9cf99]">
                        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="size-3.5"><path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" /><path d="M5 2v4M11 6v4M6 10v4" stroke="currentColor" strokeWidth="2" /></svg>
                        Opciones
                        <span aria-hidden="true" className="text-[9px]">{optionsOpen ? "▴" : "▾"}</span>
                    </button>
                    {optionsOpen && <div id={optionsId} role="group" aria-label="Opciones de visualización de bonus" className="absolute left-0 top-full mt-1 w-[275px] rounded-sm border border-[#a18147] bg-[#15110d] p-3 text-[12px] text-[#e9dcc6] shadow-[0_4px_14px_#000c]">
                        <label className="flex cursor-pointer items-center gap-2 hover:text-[#ffe6a1]">
                            <input type="checkbox" checked={showOnlyValues} onChange={event => { setShowOnlyValues(event.target.checked); setSelectedBonus(null); }} className="peer sr-only" />
                            <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center border border-[#8e683b] bg-black/60 text-[#ffe6a1] peer-checked:border-[#e9c675] peer-checked:bg-[#68471e] peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#e9cf99]">{showOnlyValues ? "✓" : ""}</span>
                            Mostrar solo bonus con valor
                        </label>
                        <p className="mt-2 pl-6 text-[11px] leading-relaxed text-[#bbaa8b]">Oculta los valores en 0. Conserva los positivos y negativos.</p>
                    </div>}
                </div>
            </header>
            <div className="grid h-[84%] min-h-0 grid-rows-[12%_minmax(0,1fr)_17.5%] px-[3.4%] pb-[2.5%]">
                <div className="grid grid-cols-4 gap-1" role="tablist" aria-label="Tipos de bonus">
                    {BONUS_CATEGORIES.map(({ key, label }) => (
                        <button
                            key={key}
                            type="button"
                            role="tab"
                            aria-selected={activeCategory === key}
                            onClick={() => {
                                setActiveCategory(key);
                                setSelectedBonus(null);
                            }}
                            className={`border border-[#6a4b2b] text-[12px] leading-none transition-colors ${activeCategory === key
                                ? "bg-gradient-to-b from-[#754819] via-[#422b13] to-[#24180e] text-[#ffe6a1] shadow-[inset_0_0_0_1px_#c18a3e]"
                                : "bg-black/35 text-[#e1d2b9] hover:bg-[#513718]/70 hover:text-[#ffe6a1]"}`}
                        >
                            {label}
                        </button>
                    ))}
                </div>
                <div
                    role="tabpanel"
                    className="min-h-0 overflow-y-auto border-x border-[#6a4b2b]/70 px-1 py-1 text-[11px] leading-[17px]"
                    style={{ scrollbarColor: "#8e683b #17120c", scrollbarWidth: "thin" }}
                >
                    <div className="grid grid-cols-2 gap-x-2">
                        {columns.map((column, index) => (
                            <div key={index} className="min-w-0">
                                {column.map(([bonusRefKey, value]) => (
                                    <button
                                        key={bonusRefKey}
                                        type="button"
                                        aria-pressed={selectedBonus === bonusRefKey}
                                        onClick={() => setSelectedBonus(bonusRefKey)}
                                        className={`flex h-[17px] w-full min-w-0 items-center justify-between gap-1 border-b border-[#8e683b]/20 px-1 text-left hover:bg-[#6d481d]/55 ${selectedBonus === bonusRefKey
                                            ? "bg-[#714819]/75 text-[#ffe4a0] ring-1 ring-inset ring-[#ba8338]"
                                            : "text-[#e6dccb]"}`}
                                    >
                                        <span className="min-w-0 truncate" title={bonusDisplayName(bonusRefKey)}>
                                            {bonusDisplayName(bonusRefKey)}
                                        </span>
                                        <span className={`shrink-0 tabular-nums ${bonusValueColor(value)}`}>{formatBonusValue(bonusRefKey, value)}</span>
                                    </button>
                                ))}
                            </div>
                        ))}
                    </div>
                    {bonuses.length === 0 && <p className="px-2 py-3 text-center text-[#bbaa8b]">No hay bonus con valor en esta categoría.</p>}
                </div>
                <div className="min-h-0 border-t border-[#a97735] bg-gradient-to-b from-[#281a0d]/80 to-black/40 px-3 py-0.5">
                    {selectedBonus !== null && selectedValue !== undefined && (
                        <>
                            <div className="flex items-baseline justify-between gap-2 text-[11px]  text-[#f4c765]">
                                <span className="min-w-0 truncate font-semibold">{bonusDisplayName(selectedBonus)}</span>
                                <span className={`shrink-0 tabular-nums ${bonusValueColor(selectedValue)}`}>{formatBonusValue(selectedBonus, selectedValue, true)}</span>
                            </div>
                            <p className="line-clamp-2 text-[11px] leading-[13px] text-[#ddd5c9]">
                                {getBonusDescription(selectedBonus)}
                            </p>
                        </>
                    )}
                </div>
            </div>
        </section>
    );
};
