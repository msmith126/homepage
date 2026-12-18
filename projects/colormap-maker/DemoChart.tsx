import { extent, scaleLinear, scaleQuantize } from "d3";

type DemoChartProps = {
  width: number;
  height: number;
  // The palette as hex codes, in the order it should be used
  colors: string[];
};

type Point = { x: number; y: number; value: number };

// Made-up points to show the palette in use, standing in for the galaxy data
// in the original script. The numbers come from a fixed recipe rather than
// Math.random, so the chart looks the same on every visit.
const makeSampleData = (): Point[] => {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  const points: Point[] = [];
  for (let i = 0; i < 160; i++) {
    const x = random() * 10;
    const y = x * 0.6 + random() * 5;
    // The colour follows x and y, so it sweeps across the chart
    points.push({ x, y, value: x + y + random() * 2 });
  }
  return points;
};

const sampleData = makeSampleData();

const margin = { top: 10, right: 70, bottom: 30, left: 35 };

export const DemoChart = ({ width, height, colors }: DemoChartProps) => {
  const boundsWidth = width - margin.left - margin.right;
  const boundsHeight = height - margin.top - margin.bottom;

  const xScale = scaleLinear().domain([0, 10]).range([0, boundsWidth]);
  const yScale = scaleLinear().domain([0, 11]).range([boundsHeight, 0]);

  const [lowest, highest] = extent(sampleData, (d) => d.value);

  // Splits the values into as many equal steps as there are colours, the way
  // a matplotlib ListedColormap does
  const colorScale = scaleQuantize<string>()
    .domain([lowest ?? 0, highest ?? 1])
    .range(colors);

  const allCircles = sampleData.map((d, i) => (
    <circle
      key={i}
      cx={xScale(d.x)}
      cy={yScale(d.y)}
      r={6}
      fill={colorScale(d.value)}
      stroke="#1f1d1a"
      strokeWidth={0.4}
    />
  ));

  const xAxis = xScale.ticks(5).map((value) => (
    <text
      key={value}
      x={xScale(value)}
      y={boundsHeight + 18}
      textAnchor="middle"
      fontSize={12}
      fill="#808080"
    >
      {value}
    </text>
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
        {value}
      </text>
    </g>
  ));

  // The colour bar: one block per colour, first colour at the bottom
  const blockHeight = boundsHeight / colors.length;
  const colorBar = colors.map((color, i) => (
    <rect
      key={i}
      x={boundsWidth + 20}
      y={boundsHeight - (i + 1) * blockHeight}
      width={16}
      height={blockHeight}
      fill={color}
    />
  ));

  return (
    <svg width={width} height={height}>
      <g transform={`translate(${margin.left}, ${margin.top})`}>
        {yAxis}
        {xAxis}
        {allCircles}
        {colorBar}
        <text x={boundsWidth + 42} y={boundsHeight} fontSize={11} fill="#808080">
          low
        </text>
        <text x={boundsWidth + 42} y={10} fontSize={11} fill="#808080">
          high
        </text>
      </g>
    </svg>
  );
};
