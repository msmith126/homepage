import { useState } from "react";
import { createRoot } from "react-dom/client";
import { ChartCard } from "./ChartCard";
import { StackedAreaChart } from "./StackedAreaChart";
import { TopCountriesBarplot } from "./TopCountriesBarplot";
import { data } from "./data";

// Chart 1 shows the whole world, which the dataset includes as its own "country"
const worldData = data.filter((d) => d.country === "World");

// Chart 2 compares real countries, so the World total is left out
const countryData = data.filter((d) => d.country !== "World");

// Every year in the data, newest first, for the dropdown
const years = [...new Set(data.map((d) => d.year))].sort((a, b) => b - a);

// Stand-in until the real chart exists. Shows the size the chart will get.
const Placeholder = ({ width, height }: { width: number; height: number }) => (
  <div className="placeholder">
    {Math.round(width)} × {Math.round(height)}
  </div>
);

const App = () => {
  // The year picked in chart 2's dropdown. Starts on the newest year.
  const [year, setYear] = useState(years[0]);

  const yearData = countryData.filter((d) => d.year === year);

  return (
    <div className="dashboard">
      {/* Swap each <Placeholder> for a chart component, e.g.
          <Lineplot width={width} height={height} data={data} /> */}
      <ChartCard title="World energy use by source">
        {(width, height) => (
          <StackedAreaChart width={width} height={height} data={worldData} />
        )}
      </ChartCard>
      <ChartCard
        title="Top 10 energy-consuming countries"
        controls={
          <label className="year-picker">
            Year
            <select
              value={year}
              onChange={(event) => setYear(Number(event.target.value))}
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
        }
      >
        {(width, height) => (
          <TopCountriesBarplot width={width} height={height} data={yearData} />
        )}
      </ChartCard>
      <ChartCard title="Chart 3">
        {(width, height) => <Placeholder width={width} height={height} />}
      </ChartCard>
      <ChartCard title="Chart 4">
        {(width, height) => <Placeholder width={width} height={height} />}
      </ChartCard>
    </div>
  );
};

createRoot(document.getElementById("root")!).render(<App />);
