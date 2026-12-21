import type { CSSProperties } from "react";
import "./encantador-rarity-progress.css";

interface RarityProgressSegment { label: string; color: string; width: number; minimum: number; minimumExclusive?: boolean }
interface EncantadorRarityProgressProps { value: number; maximum: number; segments: RarityProgressSegment[] }
const format = (value: number) => value.toLocaleString("es-AR", { maximumFractionDigits: 1 });

export const EncantadorRarityProgress = ({ value, maximum, segments }: EncantadorRarityProgressProps) => {
    const position = Number.isFinite(value) && maximum > 0 ? Math.min(100, Math.max(0, value / maximum * 100)) : 0;
    const colors = segments.filter(segment => segment.width > 0).map(segment => <span key={segment.label} className="encantador-rarity-progress__segment" style={{ width: `${segment.width}%`, background: segment.color }} />);
    return <div className="encantador-rarity-progress" style={{ "--weight-position": `${position}%` } as CSSProperties}>
        <div className="encantador-rarity-progress__row">
        <span className="encantador-rarity-progress__limit">0</span>
        <div className="encantador-rarity-progress__track" role="meter" aria-label="Peso del equipo en la escala de rarezas" aria-valuemin={0} aria-valuemax={maximum} aria-valuenow={position / 100 * maximum} aria-valuetext={`Peso del equipo: ${Number.isFinite(value) ? format(value) : "no disponible"}`}>
            <div className="encantador-rarity-progress__bar" aria-hidden="true">
                <div className="encantador-rarity-progress__muted">{colors}</div>
                <div className="encantador-rarity-progress__fill">{colors}</div>
            </div>
            <span className="encantador-rarity-progress__value">{Number.isFinite(value) ? format(value) : "—"}</span>
            <span className="encantador-rarity-progress__pointer" aria-hidden="true" />
            <div className="encantador-rarity-progress__thresholds">
                {segments.map((segment,index) => {
                    const boundary = Math.min(100,Math.max(0,segment.minimum/maximum*100));
                    const row = index === 1 || index === segments.length-1 ? 1 : 0;
                    return <div key={segment.label} className="encantador-rarity-progress__boundary" style={{"--boundary-position":`${boundary}%`,"--boundary-row":row,"--rarity-color":segment.color} as CSSProperties}>
                        <span className="encantador-rarity-progress__boundary-line" aria-hidden="true" />
                        <span className="encantador-rarity-progress__boundary-label"><span>{segment.label}</span><span>{segment.minimumExclusive ? ">" : ""}{format(segment.minimum)}</span></span>
                    </div>;
                })}
            </div>
        </div>
        <span className="encantador-rarity-progress__limit">{format(maximum)}</span>
        </div>
    </div>;
};
