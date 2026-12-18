import { sourceColors } from "./colors";
import { sources } from "./energy";

// Space each chart keeps free for the legend
export const legendHeight = 44;

// A row of coloured squares naming each energy source
export const Legend = () => (
  <div className="legend" style={{ height: legendHeight }}>
    {sources.map((source) => (
      <span key={source} className="legend__item">
        <span
          className="legend__swatch"
          style={{ background: sourceColors[source] }}
        />
        {source}
      </span>
    ))}
  </div>
);
