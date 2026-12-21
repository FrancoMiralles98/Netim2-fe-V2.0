import { useId, type ReactNode } from "react";
import { MissionPamphletGlint } from "../../shared/animations/missions/mission-notice/MissionPamphletGlint";
import { getMissionIconPaths } from "../../shared/utils/get-mission-icon-paths";
import "./tutorial-guide.css";

interface TutorialPanelProps {
    title: string;
    minimized: boolean;
    onToggle: () => void;
    children: ReactNode;
}

/** Marco compartido de las guías; el contenido depende del tutorial activo. */
export const TutorialPanel = ({ title, minimized, onToggle, children }: TutorialPanelProps) => {
    const titleId = useId();
    const contentId = useId();
    return (
        <aside aria-labelledby={titleId} className={`tutorial-guide ${minimized ? "tutorial-guide--minimized" : ""}`}>
            <header className="flex items-center gap-3">
                <MissionPamphletGlint><img src={getMissionIconPaths("tutorial").cerrado} alt="" className="size-5 object-contain" /></MissionPamphletGlint>
                <div className="min-w-0 flex-1">
                    <p className="text-[10px] tracking-[.15em] text-[#c9a355] uppercase">Guía del Capitán</p>
                    <h2 id={titleId} className="font-metin text-[16px] text-[#f5d28a]">{title}</h2>
                </div>
                <button type="button" onClick={onToggle} aria-expanded={!minimized} aria-controls={contentId} aria-label={minimized ? "Expandir guía del tutorial" : "Minimizar guía del tutorial"} className="tutorial-guide-toggle">{minimized ? "+" : "−"}</button>
            </header>
            <div id={contentId} hidden={minimized} className="mt-3 border-t border-[#a18147]/50 pt-3">{children}</div>
        </aside>
    );
};
