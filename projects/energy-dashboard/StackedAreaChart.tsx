import { area, extent, max, scaleLinear, stack } from "d3";
import { sourceColors } from "./colors";
import { fade, groupSources, sources, type EnergyRow, type GroupedRow } from "./energy";

type StackedAreaChartProps = {
  width: number;
  height: number;
  data: EnergyRow[];
  // The source hovered in the page legend, or null
  hovered: string | null;
};

const margin = { top: 20, right: 10, bottom: 25, left: 40 };

export const StackedAreaChart = ({
  width,
  height,
  data,
  hovered,
}: StackedAreaChartProps) => {
  const svgHeight = height;
  const boundsWidth = width - margin.left - margin.right;
  const boundsHeight = svgHeight - margin.top - margin.bottom;

  // Add the renewable sources together so each row has the five layers
  const rows = data.map(groupSources);

  // d3.stack works out where each layer starts and ends in every year.
  // The result is one series per source, holding a [bottom, top] pair per year.
  const series = stack<GroupedRow>().keys(sources)(rows);

  // First and last year in the data
  const [firstYear, lastYear] = extent(rows, (d) => d.year);

  const xScale = scaleLinear()
    .domain([firstYear ?? 0, lastYear ?? 0])
    .range([0, boundsWidth]);

  // The top of the last layer is the total for each year
  const highestTotal = max(series[series.length - 1], (d) => d[1]) ?? 0;

  const yScale = scaleLinear()
    .domain([0, highestTotal])
    .range([boundsHeight, 0])
    .nice();

  // Turns one layer into the "d" string of a <path>:
  // y0 is the bottom edge of the layer, y1 is the top edge
  type LayerPoint = (typeof series)[number][number];

  const areaBuilder = area<LayerPoint>()
    .x((d) => xScale(d.data.year))
    .y0((d) => yScale(d[0]))
    .y1((d) => yScale(d[1]));

  const allAreas = series.map((layer) => (
    <path
      key={layer.key}
      d={areaBuilder(layer) ?? undefined}
      fill={sourceColors[layer.key]}
      opacity={fade(layer.key, hovered)}
    />
  ));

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
        {/* 50000 -> 50k */}
        {value === 0 ? 0 : `${value / 1000}k`}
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
          <text x={-margin.left} y={-8} fontSize={12} fill="#808080">
            TWh
          </text>
          {yAxis}
          {allAreas}
          {xAxis}
        </g>
      </svg>
    </div>
  );
};
