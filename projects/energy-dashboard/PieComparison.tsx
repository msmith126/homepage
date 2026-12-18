import { useState } from "react";
import { arc, format, pie, sum, type PieArcDatum } from "d3";
import { sourceColors } from "./colors";
import { fade, groupSources, sources, type EnergyRow } from "./energy";

// One slice of a pie
type Slice = { source: string; value: number };

// What one side of the comparison is showing
type Choice = { country: string; year: number };

// Space kept free above each pie for its title and two dropdowns
const headerHeight = 84;

// Space kept free below the pies for the note about totals
const noteHeight = 40;

// Width of the gap between the pies that holds the "vs"
const vsWidth = 40;

// Slices smaller than this share of the pie get no label, as it wouldn't fit
const smallestLabelledShare = 0.06;

// Colours light enough that their label needs dark text instead of white
const lightSources = ["renewables", "nuclear"];

// 48515.3 -> "48,515"
const formatTotal = format(",.0f");

// The five layers of one row as pie slices, or null if the row is missing
const toSlices = (row: EnergyRow | undefined): Slice[] | null => {
  if (!row) return null;
  const grouped = groupSources(row);
  return sources.map((source) => ({
    source,
    value: grouped[source as "coal"],
  }));
};

type PiePanelProps = {
  width: number;
  height: number;
  choice: Choice;
  onChange: (choice: Choice) => void;
  // The slices for this choice, or null when there is no data for it
  slices: Slice[] | null;
  countries: string[];
  years: number[];
  hovered: string | null;
};

// One pie with its title and its country and year dropdowns
const PiePanel = ({
  width,
  height,
  choice,
  onChange,
  slices,
  countries,
  years,
  hovered,
}: PiePanelProps) => {
  const svgHeight = height - headerHeight;
  const radius = Math.min(width, svgHeight) / 2 - 4;

  let chart = <p className="pie-empty">No data for this year</p>;

  if (slices) {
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
      <div className="pie-header" style={{ height: headerHeight }}>
        <div className="pie-title">
          {choice.country} ({choice.year})
        </div>
        <div className="pie-controls">
          <select
            aria-label="Country"
            value={choice.country}
            onChange={(event) =>
              onChange({ ...choice, country: event.target.value })
            }
          >
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            aria-label="Year"
            value={choice.year}
            onChange={(event) =>
              onChange({ ...choice, year: Number(event.target.value) })
            }
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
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

// Two pies side by side with a "vs" between them and their totals underneath
export const PieComparison = ({
  width,
  height,
  data,
  hovered,
}: PieComparisonProps) => {
  // Every country, A to Z, and every year, newest first, for the dropdowns
  const countries = [...new Set(data.map((d) => d.country))].sort();
  const years = [...new Set(data.map((d) => d.year))].sort((a, b) => b - a);

  // What each side shows. Both start on the newest year.
  const [left, setLeft] = useState<Choice>({
    country: "China",
    year: years[0],
  });
  const [right, setRight] = useState<Choice>({
    country: "United States",
    year: years[0],
  });

  // The single row for a choice. Some countries are missing years.
  const findRow = (choice: Choice) =>
    data.find((d) => d.country === choice.country && d.year === choice.year);

  const leftSlices = toSlices(findRow(left));
  const rightSlices = toSlices(findRow(right));

  // "China (2024): 48,515 TWh"
  const totalText = (choice: Choice, slices: Slice[] | null) => {
    const amount = slices
      ? `${formatTotal(sum(slices, (d) => d.value))} TWh`
      : "no data";
    return `${choice.country} (${choice.year}): ${amount}`;
  };

  const panelWidth = (width - vsWidth) / 2;
  const panelHeight = height - noteHeight;

  return (
    <div>
      <div className="pie-row">
        <PiePanel
          width={panelWidth}
          height={panelHeight}
          choice={left}
          onChange={setLeft}
          slices={leftSlices}
          countries={countries}
          years={years}
          hovered={hovered}
        />
        <div className="pie-vs" style={{ width: vsWidth }}>
          vs
        </div>
        <PiePanel
          width={panelWidth}
          height={panelHeight}
          choice={right}
          onChange={setRight}
          slices={rightSlices}
          countries={countries}
          years={years}
          hovered={hovered}
        />
      </div>
      <p className="pie-note" style={{ height: noteHeight }}>
        <strong>Total energy use</strong>
        <span>{totalText(left, leftSlices)}</span>
        <span>{totalText(right, rightSlices)}</span>
      </p>
    </div>
  );
};
