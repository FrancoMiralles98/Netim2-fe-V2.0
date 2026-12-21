import type { GameConfigResponse } from "netim2-shared";

const formatter = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 });

export const StoneInsertionLabel = ({ chance, onInsert, disabled = false }: { chance: GameConfigResponse["orfebre"]["successChance"]; onInsert: () => void; disabled?: boolean }) => (
    <div data-tutorial-target="goldsmith-insertion" className="pointer-events-auto absolute top-1/2 left-[calc(100%+12px)] -translate-y-1/2 whitespace-nowrap text-left [text-shadow:0_1px_3px_#000]">
        <button type="button" data-tutorial-target="goldsmith-insert" onClick={onInsert} disabled={disabled} className="cursor-pointer font-serif text-[15px] leading-5 text-[#f1d7a2] hover:text-amber-100 focus-visible:outline-2 focus-visible:outline-amber-200 disabled:cursor-wait disabled:opacity-50">Añadir piedra</button>
        <p data-tutorial-target="goldsmith-success" className="font-sans text-[11px] leading-4 text-[#c5d4bd]">{formatter.format(chance)}% de éxito</p>
    </div>
);
