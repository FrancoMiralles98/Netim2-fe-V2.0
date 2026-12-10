import "./artifact-crystal-pulse.css";

/** Se superpone al fondo completo de orfebre.png, conservando su proporción. */
export const ArtifactCrystalPulse = () => (
    <div aria-hidden="true" className="artifact-crystal-pulse">
        <span className="artifact-crystal-pulse__gem artifact-crystal-pulse__gem--left" />
        <span className="artifact-crystal-pulse__gem artifact-crystal-pulse__gem--center" />
        <span className="artifact-crystal-pulse__gem artifact-crystal-pulse__gem--right" />
    </div>
);
