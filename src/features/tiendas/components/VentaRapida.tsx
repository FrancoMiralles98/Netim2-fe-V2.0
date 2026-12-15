import { useId } from "react";
import "./venta-rapida.css";

interface VentaRapidaProps {
    activada: boolean;
    onChange: (activada: boolean) => void;
    selectedCount: number;
    total: number;
    isPending: boolean;
    onSell: () => void;
}

export const VentaRapida = ({ activada, onChange, selectedCount, total, isPending, onSell }: VentaRapidaProps) => {
    const mensajeId = useId();

    return (
        <div className="absolute top-[60%] right-[3%] left-[23%] grid h-[5%] grid-cols-[29fr_45fr] items-center text-[#ead9b5] [text-shadow:0_1px_2px_#000]">
            <button
                type="button"
                role="switch"
                aria-checked={activada}
                aria-label="Venta rápida"
                aria-describedby={mensajeId}
                disabled={isPending}
                onClick={() => onChange(!activada)}
                className="venta-rapida-control justify-self-center"
            >
                <span className="venta-rapida-label">Venta rápida</span>
                <span aria-hidden="true" className="venta-rapida-switch">
                    <span className="venta-rapida-thumb" />
                </span>
                <span className="venta-rapida-status">{activada ? "Activada" : "Desactivada"}</span>
            </button>
            <div id={mensajeId} aria-live="polite" className="venta-rapida-summary">
                {activada && (selectedCount > 0 ? <>
                    <span className="venta-rapida-total">Total: <strong>{total.toLocaleString("es-AR")}</strong><img src="/utils/yang-icon.png" alt="Yang" /></span>
                    <button type="button" className="venta-rapida-sell" disabled={isPending || !Number.isSafeInteger(total) || total < 0} onClick={onSell}>{isPending ? "Vendiendo…" : "Vender"}</button>
                </> : <span>Seleccioná ítems del inventario para vender. Otro clic los quita de la selección.</span>)}
            </div>
        </div>
    );
};
