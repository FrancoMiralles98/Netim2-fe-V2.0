import { useRef, useState } from "react";
import type { MobSummary } from "netim2-shared";
import { getMobIconPath } from "../../shared/images/getMobIconPath";
import { getMobImagePath } from "../../shared/images/getMobImagePath";
import { NetimAura } from "../../shared/animations/explorar/netim-aura/NetimAura";
import { NetimArrival } from "../../shared/animations/explorar/netim-arrival/NetimArrival";
import "./zone-mob-card.css";
import "./zone-netim-card.css";

export const ZoneNetimCard = ({ netim, onOpen, available = true }: { netim: MobSummary; onOpen: () => void; available?: boolean }) => {
    const [useFullImage, setUseFullImage] = useState(false);
    const [imageReady, setImageReady] = useState(false);
    const [landed, setLanded] = useState(false);
    const baseRef = useRef<HTMLImageElement>(null);
    return (
        <article className="zone-mob-card zone-netim-card" data-available={available}>
            <div aria-hidden="true" className="zone-mob-card__artwork">
                <NetimAura id={netim.idMob} enabled={available && landed}>
                    <img ref={baseRef} src="/explorar/mob-base.png" alt="" className="zone-mob-card__base" />
                    {available ? <NetimArrival baseRef={baseRef} ready={imageReady} onLanded={() => setLanded(true)} className="zone-netim-card__stone">
                        <img
                            src={useFullImage ? getMobImagePath(netim.idMob) : getMobIconPath(netim.idMob)}
                            alt=""
                            onLoad={() => setImageReady(true)}
                            onError={event => {
                                if (!useFullImage) setUseFullImage(true);
                                else event.currentTarget.style.visibility = "hidden";
                            }}
                        />
                    </NetimArrival> : <span className="zone-mob-card__unknown zone-netim-card__unknown">?</span>}
                </NetimAura>
                <span className="zone-mob-card__nameplate zone-netim-card__nameplate font-metin">
                    <span>{available ? netim.nombre : "????"}</span>
                </span>
            </div>
            <button type="button" disabled={!available || !landed} aria-haspopup="dialog" aria-label={available ? `Ver información de ${netim.nombre}` : "Netim desconocido: no disponible"} onClick={onOpen} className="absolute inset-0 cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200" />
        </article>
    );
};
