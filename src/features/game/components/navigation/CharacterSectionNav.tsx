import type { ReinosNames } from "netim2-shared";
import { MissionPamphletGlint } from "../../../../shared/animations/missions/mission-notice/MissionPamphletGlint";

export type CharacterSection = "perfil" | "habilidades" | "misiones" | "historial";

interface CharacterSectionNavProps {
    reino: ReinosNames | null;
    activeSection: CharacterSection | null;
    onSelectSection: (section: CharacterSection) => void;
    hasClaimableMissions?: boolean;
}

export const CharacterSectionNav = ({ reino, activeSection, onSelectSection, hasClaimableMissions = false }: CharacterSectionNavProps) => {
    if (!reino) return null;

    return (
        <nav
            aria-label="Secciones del personaje"
            className="relative aspect-[1300/128] mt-[2rem] ml-[3px] w-[calc(100%_-_3px)]"
        >
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[length:100%_100%] bg-no-repeat brightness-83"
                style={{ backgroundImage: `url('/game/navbar-2-${reino}.png')` }}
            />
            <div className="absolute inset-y-[18%] right-[7%] left-[7%] z-10 grid grid-cols-4 items-center text-center font-metin text-[15px] font-semibold text-[#f5e1b5] [text-shadow:0_2px_3px_#000]">
                <button type="button" data-tutorial-target="profile" onClick={() => onSelectSection("perfil")} aria-pressed={activeSection === "perfil"} className="cursor-pointer hover:text-white">Perfil</button>
                <button type="button" data-tutorial-target="skills-nav" onClick={() => onSelectSection("habilidades")} aria-pressed={activeSection === "habilidades"} className="cursor-pointer hover:text-white">Habilidades</button>
                <button type="button" data-tutorial-target="mission-journal" onClick={() => onSelectSection("misiones")} aria-pressed={activeSection === "misiones"} aria-label={hasClaimableMissions ? "Misiones: tenés recompensas pendientes de reclamar" : undefined} title={hasClaimableMissions ? "Tenés una misión completada por reclamar" : undefined} className="relative cursor-pointer hover:text-white">
                    {hasClaimableMissions && <span aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 mb-1 -translate-x-1/2">
                        <MissionPamphletGlint>
                            <svg viewBox="0 0 24 24" className="relative size-6 shrink-0 drop-shadow-[0_1px_3px_#000]" fill="none">
                                <path d="M12 1.5 21.5 7v10L12 22.5 2.5 17V7Z" fill="#2c2112" stroke="#e9bd65" strokeWidth="1.5" />
                                <path d="m7.5 12 3 3 6-6" stroke="#ffe5a1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </MissionPamphletGlint>
                    </span>}
                    <span className={hasClaimableMissions ? "mission-claim-text-pulse" : undefined}>Misiones</span>
                </button>
                <button type="button" onClick={() => onSelectSection("historial")} aria-pressed={activeSection === "historial"} className="cursor-pointer hover:text-white">Historial</button>
            </div>
        </nav>
    );
};
