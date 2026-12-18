import { useState } from "react";
import { arc, pie, sum, type PieArcDatum } from "d3";
import { sourceColors } from "./colors";
import { fade, groupSources, sources, type EnergyRow } from "./energy";

// One slice of a pie
type Slice = { source: string; value: number };

// Space kept free above each pie for its two dropdowns
const controlsHeight = 60;

// Slices smaller than this share of the pie get no label, as it wouldn't fit
const smallestLabelledShare = 0.06;

// Colours light enough that their label needs dark text instead of white
const lightSources = ["renewables", "nuclear"];

type PiePanelProps = {
  width: number;
  height: number;
  data: EnergyRow[];
  countries: string[];
  years: number[];
  defaultCountry: string;
  hovered: string | null;
};

// One pie with its own country and year dropdowns
const PiePanel = ({
  width,
  height,
  data,
  countries,
  years,
  defaultCountry,
  hovered,
}: PiePanelProps) => {
  // Each panel remembers its own choices, so the two pies are independent
  const [country, setCountry] = useState(defaultCountry);
  const [year, setYear] = useState(years[0]);

  const svgHeight = height - controlsHeight;
  const radius = Math.min(width, svgHeight) / 2 - 4;

  // The single row for this country and year. Some countries are missing years.
  const row = data.find((d) => d.country === country && d.year === year);

  let chart = <p className="pie-empty">No data for this year</p>;

  if (row) {
    const grouped = groupSources(row);
    const slices: Slice[] = sources.map((source) => ({
      source,
      value: grouped[source as "coal"],
    }));
    const total = sum(slices, (d) => d.value);

    // d3.pie works out the start and end angle of every slice.
    // sort(null) keeps the slices in the same order in both pies.
    const arcs = pie<Slice>()
      .value((d) => d.value)
      .sort(null)(slices);

    // Turns one slice's angles into the "d" string of a <path>
    const arcBuilder = arc<PieArcDatum<Slice>>()
      .innerRadius(0)
      .outerRadius(radius);

    // Same again, but only used to find a spot inside the slice for its label
    const labelArc = arc<PieArcDatum<Slice>>()
      .innerRadius(radius * 0.65)
      .outerRadius(radius * 0.65);

    chart = (
      <svg width={width} height={svgHeight}>
        <g transform={`translate(${width / 2}, ${svgHeight / 2})`}>
          {arcs.map((d) => {
            const share = d.data.value / total;
            const [labelX, labelY] = labelArc.centroid(d);

            return (
              <g key={d.data.source} opacity={fade(d.data.source, hovered)}>
                <path
                  d={arcBuilder(d) ?? undefined}
                  fill={sourceColors[d.data.source]}
                  stroke="#fff"
                  strokeWidth={1.5}
                />
                {share >= smallestLabelledShare && (
                  <text
                    x={labelX}
                    y={labelY}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize={12}
                    fill={
                      lightSources.includes(d.data.source) ? "#1f1d1a" : "#fff"
                    }
                  >
                    {Math.round(share * 100)}%
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>
    );
  }

  return (
    <div className="pie-panel" style={{ width }}>
      <div className="pie-controls" style={{ height: controlsHeight }}>
        <select
          aria-label="Country"
          value={country}
          onChange={(event) => setCountry(event.target.value)}
        >
          {countries.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          aria-label="Year"
          value={year}
          onChange={(event) => setYear(Number(event.target.value))}
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>
      {chart}
    </div>
  );
};

type PieComparisonProps = {
  width: number;
  height: number;
  data: EnergyRow[];
  // The source hovered in the page legend, or null
  hovered: string | null;
};

// Two pies side by side, each half the width of the card
export const PieComparison = ({
  width,
  height,
  data,
  hovered,
}: PieComparisonProps) => {
  // Every country, A to Z, and every year, newest first, for the dropdowns
  const countries = [...new Set(data.map((d) => d.country))].sort();
  const years = [...new Set(data.map((d) => d.year))].sort((a, b) => b - a);

  const panelWidth = width / 2;
  const panelHeight = height;

  return (
    <div>
      <div className="pie-row">
        <PiePanel
          width={panelWidth}
          height={panelHeight}
          data={data}
          countries={countries}
          years={years}
          defaultCountry="China"
          hovered={hovered}
        />
        <PiePanel
          width={panelWidth}
          height={panelHeight}
          data={data}
          countries={countries}
          years={years}
          defaultCountry="United States"
          hovered={hovered}
        />
      </div>
    </div>
  );
};
