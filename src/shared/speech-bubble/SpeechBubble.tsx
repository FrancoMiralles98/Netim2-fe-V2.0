import { useEffect, useState, type ReactNode } from "react";
import "./speech-bubble.css";

interface SpeechBubbleProps {
    children: ReactNode;
    className?: string;
    durationMs?: number;
}

export const SpeechBubble = ({ children, className = "", durationMs }: SpeechBubbleProps) => {
    const [visible, setVisible] = useState(true);

    useEffect(() => {
        if (durationMs === undefined) return;
        const timer = window.setTimeout(() => setVisible(false), durationMs);
        return () => window.clearTimeout(timer);
    }, [durationMs]);

    if (!visible) return null;

    return (
        <div role="status" aria-live="polite" aria-atomic="true" className={`speech-bubble ${className}`}>
            {children}
        </div>
    );
};
