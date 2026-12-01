import {
  extent,
  format,
  max,
  scaleLinear,
  scaleLog,
  scaleOrdinal,
  scaleSqrt,
} from "d3";
import { continents } from "./palettes";

type Datum = {
  country: string;
  continent: string;
  lifeExp: number;
  pop: number;
  gdpPercap: number;
};

type BubbleplotProps = {
  width: number;
  height: number;
  data: Datum[];
  colors: string[]; // one per continent, see palettes.ts
  selectedContinents: string[]; // only these get bubbles
};

// Space around the chart for the axis labels
const MARGIN = { top: 20, right: 20, bottom: 50, left: 60 };

export const Bubbleplot = ({
  width,
  height,
  data,
  colors,
  selectedContinents,
}: BubbleplotProps) => {
  const boundsWidth = width - MARGIN.left - MARGIN.right;
  const boundsHeight = height - MARGIN.top - MARGIN.bottom;

  // x: GDP per capita. Log scale
  const [minGdp, maxGdp] = extent(data, (d) => d.gdpPercap) as [number, number];
  const xScale = scaleLog()
    .domain([minGdp, maxGdp])
    .range([0, boundsWidth])
    .nice();

  // y: life expectancy. range is flipped because SVG y=0 is the top
  const [minLife, maxLife] = extent(data, (d) => d.lifeExp) as [number, number];
  const yScale = scaleLinear()
    .domain([minLife, maxLife])
    .range([boundsHeight, 0])
    .nice();

  // Bubble size: sqrt so the circle's *area* tracks population
  const sizeScale = scaleSqrt()
    .domain([0, max(data, (d) => d.pop) ?? 0])
    .range([0, 40]);

  const colorScale = scaleOrdinal<string>()
    .domain(continents)
    .range(colors);

  // The scales above use ALL the data, so the axes stay put when you
  // hide a continent. Only the bubbles get filtered.
  const visible = data.filter((d) => selectedContinents.includes(d.continent));

  // Draw big bubbles first so small ones end up on top and stay visible
  const sorted = [...visible].sort((a, b) => b.pop - a.pop);

  const bubbles = sorted.map((d) => (
    <circle
      key={d.country}
      cx={xScale(d.gdpPercap)}
      cy={yScale(d.lifeExp)}
      r={sizeScale(d.pop)}
      fill={colorScale(d.continent)}
      fillOpacity={0.7}
      stroke="white"
    />
  ));

  const xTickValues = [500, 1000, 2000, 5000, 10000, 20000, 50000];
  const formatDollars = format("$~s");

  const xTicks = xTickValues.map((value) => (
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
        y={boundsHeight + 20}
        textAnchor="middle"
        fontSize={12}
        fill="#808080"
      >
        {formatDollars(value)}
      </text>
    </g>
  ));

  const yTicks = yScale.ticks(6).map((value) => (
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
        x={-10}
        y={yScale(value)}
        textAnchor="end"
        dominantBaseline="middle"
        fontSize={12}
        fill="#808080"
      >
        {value}
      </text>
    </g>
  ));

  const legendX = boundsWidth - 120;
  const legendBaseY = boundsHeight - 20;

  const sizeLegend = [1e9, 500e6, 100e6, 10e6].map((pop) => {
    const r = sizeScale(pop);
    const top = legendBaseY - 2 * r;
    return (
      <g key={pop}>
        <circle
          cx={legendX}
          cy={legendBaseY - r}
          r={r}
          fill="none"
          stroke="#aaa"
        />
        <line
          x1={legendX}
          x2={legendX + 60}
          y1={top}
          y2={top}
          stroke="#aaa"
          strokeDasharray="2,2"
        />
        <text
          x={legendX + 65}
          y={top}
          dominantBaseline="middle"
          fontSize={11}
          fill="#808080"
        >
          {format("~s")(pop)}
        </text>
      </g>
    );
  });

  return (
    <svg width={width} height={height}>
      <g transform={`translate(${MARGIN.left}, ${MARGIN.top})`}>
        {yTicks}
        {xTicks}
        {bubbles}
        {sizeLegend}

        <line
          x1={0}
          x2={boundsWidth}
          y1={boundsHeight}
          y2={boundsHeight}
          stroke="black"
        />

        <line x1={0} x2={0} y1={boundsHeight} y2={0} stroke="black" />

        {/* Axis titles */}
        <text
          x={boundsWidth / 2}
          y={boundsHeight + 42}
          textAnchor="middle"
          fontSize={13}
        >
          GDP per capita (USD)
        </text>
        <text
          transform={`translate(-45, ${boundsHeight / 2}) rotate(-90)`}
          textAnchor="middle"
          fontSize={13}
        >
          Life expectancy (years)
        </text>
      </g>
    </svg>
  );
};
