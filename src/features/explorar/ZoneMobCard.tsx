import { useState } from "react";
import { IdMob, type MobSummary } from "netim2-shared";
import { getMobIconPath } from "../../shared/images/getMobIconPath";
import { getMobImagePath } from "../../shared/images/getMobImagePath";
import { MobPathBeacon } from "../../shared/animations/explorar/mob-paths/MobPathBeacon";
import "./zone-mob-card.css";

export const ZoneMobCard = ({ mob, onOpen, available = true, selected = false }: { mob: MobSummary; onOpen: () => void; available?: boolean; selected?: boolean }) => {
    const [useFullImage, setUseFullImage] = useState(false);

    return (
        <article className="zone-mob-card" data-available={available}>
            <div aria-hidden="true" className="zone-mob-card__artwork">
                <img src="/explorar/mob-base.png" alt="" className="zone-mob-card__base" />
                <div className="zone-mob-card__portrait">
                    {available ? <img
                        src={useFullImage ? getMobImagePath(mob.idMob) : getMobIconPath(mob.idMob)}
                        alt=""
                        onError={event => {
                            if (!useFullImage) setUseFullImage(true);
                            else event.currentTarget.style.visibility = "hidden";
                        }}
                    /> : <span className="zone-mob-card__unknown">?</span>}
                </div>
                <img src="/explorar/pedestal-mob.png" alt="" className="zone-mob-card__pedestal" />
                <span className="zone-mob-card__nameplate font-metin">
                    <span>{available ? mob.nombre : "????"}</span>
                </span>
                <MobPathBeacon nodeId={String(mob.idMob)} available={available} active={selected} />
            </div>
            <button
                type="button"
                disabled={!available}
                aria-haspopup="dialog"
                aria-pressed={selected}
                aria-label={available ? `Ver información de ${mob.nombre}` : "Enemigo desconocido: no disponible"}
                data-tutorial-target={mob.idMob === IdMob.PERRO_SALVAJE ? "wild-dog" : undefined}
                onClick={onOpen}
                className="absolute inset-0 cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
            />
        </article>
    );
};
