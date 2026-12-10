import type { CSSProperties, ReactNode } from "react";
import "./encantador-item-levitation.css";

export interface EncantadorItemLevitationProps {
    children: ReactNode;
    className?: string;
    style?: CSSProperties;
    paused?: boolean;
    /** Milliseconds per complete down/up/down cycle. */
    duration?: number;
    /** Distance in each direction, as a percentage of the content height. */
    amplitude?: number;
}

type LevitationStyle = CSSProperties & {
    "--encantador-levitation-duration": string;
    "--encantador-levitation-amplitude": string;
};

/** Gentle vertical levitation that preserves the item's visuals and interactions. */
export const EncantadorItemLevitation = ({
    children,
    className = "",
    style,
    paused = false,
    duration = 3400,
    amplitude = 5,
}: EncantadorItemLevitationProps) => {
    const levitationStyle: LevitationStyle = {
        "--encantador-levitation-duration": `${Number.isFinite(duration) && duration > 0 ? duration : 3400}ms`,
        "--encantador-levitation-amplitude": `${Number.isFinite(amplitude) && amplitude >= 0 ? amplitude : 5}%`,
        ...style,
    };

    return (
        <div
            className={`encantador-item-levitation ${className}`}
            data-paused={paused}
            style={levitationStyle}
        >
            <div className="encantador-item-levitation__moving">
                {children}
            </div>
        </div>
    );
};
