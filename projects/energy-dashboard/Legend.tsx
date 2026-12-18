import { sourceColors } from "./colors";
import { fade, sources } from "./energy";

type LegendProps = {
  // The source the mouse is over right now, or null if there isn't one
  hovered: string | null;
  // Called with a source when the mouse moves onto it, and null when it leaves
  onHover: (source: string | null) => void;
};

// The one legend for the whole page. Hovering a source highlights it in every chart.
export const Legend = ({ hovered, onHover }: LegendProps) => (
  <div className="legend">
    {sources.map((source) => (
      <span
        key={source}
        className="legend__item"
        style={{ opacity: fade(source, hovered) }}
        onMouseEnter={() => onHover(source)}
        onMouseLeave={() => onHover(null)}
      >
        <span
          className="legend__swatch"
          style={{ background: sourceColors[source] }}
        />
        {source}
      </span>
    ))}
  </div>
);
