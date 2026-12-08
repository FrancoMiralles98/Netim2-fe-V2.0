import type { CSSProperties, ReactNode } from "react";
import "./encantador-channeling.css";

export interface EncantadorChannelingProps {
    active: boolean;
    children: ReactNode;
    paused?: boolean;
    className?: string;
    style?: CSSProperties;
}

/** Coordinates the material pulse and button sweep from one controlled state. */
export const EncantadorChanneling = ({ active, children, paused = false, className = "", style }: EncantadorChannelingProps) => (
    <div className={`encantador-channeling ${className}`} data-active={active} data-paused={paused} style={style}>
        {children}
    </div>
);
