import { extent, line, max, scaleLinear, sum } from "d3";
import { sourceColors } from "./colors";
import { groupSources, sources, type EnergyRow } from "./energy";

type ShareLineChartProps = {
  width: number;
  height: number;
  data: EnergyRow[];
  // The source hovered in the page legend, or null
  hovered: string | null;
};

// One dot on a line: a source's share of the total in one year
type Point = { year: number; share: number };

// The line this chart is about. It is highlighted unless another is hovered.
const defaultHighlight = "renewables";

const margin = { top: 20, right: 10, bottom: 25, left: 40 };

export const ShareLineChart = ({
  width,
  height,
  data,
  hovered,
}: ShareLineChartProps) => {
  const svgHeight = height;

  // Hovering a source in the legend takes over the highlight while it lasts
  const highlighted = hovered ?? defaultHighlight;
  const boundsWidth = width - margin.left - margin.right;
  const boundsHeight = svgHeight - margin.top - margin.bottom;

  // Add the renewable sources together so each row has the five layers
  const rows = data.map(groupSources);

  // One line per source. Each point is that source divided by the year's total,
  // times 100 to make it a percentage.
  const lines = sources.map((source) => ({
    source,
    points: rows.map((d): Point => {
      const total = sum(sources, (s) => d[s as "coal"]);
      return { year: d.year, share: (d[source as "coal"] / total) * 100 };
    }),
  }));

  // First and last year in the data
  const [firstYear, lastYear] = extent(rows, (d) => d.year);

  const xScale = scaleLinear()
    .domain([firstYear ?? 0, lastYear ?? 0])
    .range([0, boundsWidth]);

  // The highest share any source reaches in any year
  const highestShare = max(lines, (l) => max(l.points, (p) => p.share)) ?? 0;

  const yScale = scaleLinear()
    .domain([0, highestShare])
    .range([boundsHeight, 0])
    .nice();

  // Turns a list of points into the "d" string of a <path>
  const lineBuilder = line<Point>()
    .x((p) => xScale(p.year))
    .y((p) => yScale(p.share));

  // Draw the highlighted line last so it sits on top of the others
  const ordered = [...lines].sort(
    (a, b) => Number(a.source === highlighted) - Number(b.source === highlighted),
  );

  const allLines = ordered.map((l) => {
    const isHighlighted = l.source === highlighted;
    const color = sourceColors[l.source];

    return (
      // The other lines are faded so the highlighted one stands out
      <g key={l.source} opacity={isHighlighted ? 1 : 0.3}>
        <path
          d={lineBuilder(l.points) ?? undefined}
          fill="none"
          stroke={color}
          strokeWidth={isHighlighted ? 3 : 1.5}
        />
        {/* One dot per data point */}
        {l.points.map((p) => (
          <circle
            key={p.year}
            cx={xScale(p.year)}
            cy={yScale(p.share)}
            r={isHighlighted ? 3.5 : 2}
            fill={color}
          />
        ))}
      </g>
    );
  });

  // Name the highlighted line right at its last point
  const lastPoint = lines
    .find((l) => l.source === highlighted)
    ?.points.at(-1);

  const highlightLabel = lastPoint && (
    <text
      x={xScale(lastPoint.year)}
      y={yScale(lastPoint.share) - 12}
      textAnchor="end"
      fontSize={12}
      fontWeight={600}
      style={{ textTransform: "capitalize" }}
    >
      {highlighted}
    </text>
  );

  const yAxis = yScale.ticks(5).map((value) => (
    <g key={value}>
      <line
        x1={0}
        x2={boundsWidth}
        y1={yScale(value)}
        y2={yScale(value)}
        stroke="#808080"
        opacity={0.2}
      />
      <text
        x={-8}
        y={yScale(value)}
        textAnchor="end"
        dominantBaseline="middle"
        fontSize={12}
        fill="#808080"
      >
        {value}%
      </text>
    </g>
  ));

  // Only label every tenth year so the labels don't overlap
  const xAxis = rows
    .filter((d) => d.year % 10 === 0)
    .map((d) => (
      <text
        key={d.year}
        x={xScale(d.year)}
        y={boundsHeight + 16}
        textAnchor="middle"
        fontSize={12}
        fill="#808080"
      >
        {d.year}
      </text>
    ));

  return (
    <div>
      <svg width={width} height={svgHeight}>
        <g transform={`translate(${margin.left}, ${margin.top})`}>
          {yAxis}
          {allLines}
          {highlightLabel}
          {xAxis}
        </g>
      </svg>
    </div>
  );
};
