import { max, scaleBand, scaleLinear, stack, sum } from "d3";
import { sourceColors } from "./colors";
import { fade, groupSources, sources, type EnergyRow, type GroupedRow } from "./energy";

type TopCountriesBarplotProps = {
  width: number;
  height: number;
  // Every country's row for the one year being shown
  data: EnergyRow[];
  // The source hovered in the page legend, or null
  hovered: string | null;
};

// The left margin leaves room for the country names
const margin = { top: 5, right: 15, bottom: 25, left: 95 };

// All five layers of a row added together
const total = (d: GroupedRow) => sum(sources, (source) => d[source as "coal"]);

export const TopCountriesBarplot = ({
  width,
  height,
  data,
  hovered,
}: TopCountriesBarplotProps) => {
  const svgHeight = height;
  const boundsWidth = width - margin.left - margin.right;
  const boundsHeight = svgHeight - margin.top - margin.bottom;

  // Biggest total first, then keep the first ten
  const topTen = data
    .map(groupSources)
    .sort((a, b) => total(b) - total(a))
    .slice(0, 10);

  // One series per source, holding a [start, end] pair per country
  const series = stack<GroupedRow>().keys(sources)(topTen);

  const yScale = scaleBand()
    .domain(topTen.map((d) => d.country))
    .range([0, boundsHeight])
    .padding(0.2);

  const xScale = scaleLinear()
    .domain([0, max(topTen, total) ?? 0])
    .range([0, boundsWidth])
    .nice();

  const allRects = series.map((layer) => (
    <g
      key={layer.key}
      fill={sourceColors[layer.key]}
      opacity={fade(layer.key, hovered)}
    >
      {layer.map((d) => (
        <rect
          key={d.data.country}
          x={xScale(d[0])}
          y={yScale(d.data.country)}
          width={xScale(d[1]) - xScale(d[0])}
          height={yScale.bandwidth()}
        />
      ))}
    </g>
  ));

  const countryLabels = topTen.map((d) => (
    <text
      key={d.country}
      x={-8}
      y={(yScale(d.country) ?? 0) + yScale.bandwidth() / 2}
      textAnchor="end"
      dominantBaseline="middle"
      fontSize={12}
    >
      {d.country}
    </text>
  ));

  const xAxis = xScale.ticks(4).map((value) => (
    <g key={value}>
      <line
        x1={xScale(value)}
        x2={xScale(value)}
        y1={0}
        y2={boundsHeight}
        stroke="#808080"
        opacity={0.2}
      />
      <text
        x={xScale(value)}
        y={boundsHeight + 16}
        textAnchor="middle"
        fontSize={12}
        fill="#808080"
      >
        {/* 50000 -> 50k */}
        {value === 0 ? 0 : `${value / 1000}k`}
      </text>
    </g>
  ));

  return (
    <div>
      <svg width={width} height={svgHeight}>
        <g transform={`translate(${margin.left}, ${margin.top})`}>
          {xAxis}
          {allRects}
          {countryLabels}
          <text
            x={boundsWidth}
            y={boundsHeight - 6}
            textAnchor="end"
            fontSize={12}
            fill="#808080"
          >
            TWh
          </text>
        </g>
      </svg>
    </div>
  );
};
