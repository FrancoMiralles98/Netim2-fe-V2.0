import { useId, useState } from "react";
import type { CharacterSession } from "netim2-shared";
import { CapitanMissions } from "./CapitanMissions";
import { CapitanAttributeReset } from "./CapitanAttributeReset";
import { CapitanSpecialityReset } from "./CapitanSpecialityReset";
import "./capitan.css";

const sections = [
    { id: "missions", label: "Misiones" },
    { id: "attributes", label: "Restablecer atributos" },
    { id: "speciality", label: "Restablecer especialidad" },
] as const;

export const Capitan = ({ character }: { character: CharacterSession }) => {
    const [activeSection, setActiveSection] = useState<typeof sections[number]["id"]>("missions");
    const panelId = useId();

    return (
    <section
        aria-label="Capitán"
        className="relative aspect-[4/3] w-[1100px] justify-self-center bg-[length:100%_100%] bg-no-repeat"
        style={{ backgroundImage: character.reino ? `url('/game/modal-${character.reino}-rectangular.png')` : undefined }}
    >
        <div className="absolute inset-[5%] grid place-items-center">
            <div className="relative w-full">
                <img
                    src="/capitan/modal-capitan.png"
                    alt="Capitán"
                    className="block h-auto w-full"
                />
                <img
                    src="/capitan/panel-capitan.png"
                    alt=""
                    className="absolute top-[19%] right-[4%] bottom-[7%] left-[30%] h-[74%] w-[66%]"
                />
                <div role="group" aria-label="Secciones del Capitán" className="absolute top-[11%] right-[4%] left-[30%] flex h-[8%] items-center gap-2">
                    {sections.map(section => (
                        <button
                            key={section.id}
                            type="button"
                            aria-pressed={activeSection === section.id}
                            aria-controls={`${panelId}-${section.id}`}
                            onClick={() => setActiveSection(section.id)}
                            className="capitan-section-button"
                        >
                            {section.label}
                        </button>
                    ))}
                </div>
                <div className="absolute top-[22%] right-[7%] bottom-[11%] left-[33%]">
                    <div id={`${panelId}-missions`} hidden={activeSection !== "missions"} className="h-full">
                        <CapitanMissions character={character} />
                    </div>
                    <section id={`${panelId}-attributes`} aria-label="Restablecer atributos" hidden={activeSection !== "attributes"} className="h-full">
                        {activeSection === "attributes" && <CapitanAttributeReset character={character} />}
                    </section>
                    <section id={`${panelId}-speciality`} aria-label="Restablecer especialidad" hidden={activeSection !== "speciality"} className="h-full">
                        {activeSection === "speciality" && <CapitanSpecialityReset character={character} />}
                    </section>
                </div>
            </div>
        </div>
    </section>
    );
};
