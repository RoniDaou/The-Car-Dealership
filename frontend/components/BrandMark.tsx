/** Compact fictional brand mark used throughout the premium dealership UI. */

export function BrandMark({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className={`brand-mark ${inverted ? "brand-mark--inverted" : ""}`} aria-label="Daou Motors">
      <span className="brand-mark__emblem">A</span>
      <span className="brand-mark__text">
        <strong>DAOU</strong>
        <small>MOTORS</small>
      </span>
    </span>
  );
}
