import "./mob-path-beacon.css";

export const MobPathBeacon = ({ nodeId, available = true, active = available }: { nodeId: string; available?: boolean; active?: boolean }) => (
    <span aria-hidden="true" data-mob-path-anchor={nodeId} data-active={available && active} className="mob-path-beacon" />
);
