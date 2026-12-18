import { useState } from "react";
import { createRoot } from "react-dom/client";
import { ChartCard } from "./ChartCard";
import { Legend } from "./Legend";
import { PieComparison } from "./PieComparison";
import { ShareLineChart } from "./ShareLineChart";
import { StackedAreaChart } from "./StackedAreaChart";
import { TopCountriesBarplot } from "./TopCountriesBarplot";
import { data } from "./data";

// Charts 1 and 3 show the whole world, which the dataset includes as its own "country"
const worldData = data.filter((d) => d.country === "World");

// Chart 2 compares real countries, so the World total is left out
const countryData = data.filter((d) => d.country !== "World");

// Every year in the data, newest first, for the dropdown
const years = [...new Set(data.map((d) => d.year))].sort((a, b) => b - a);

const App = () => {
  // The year picked in chart 2's dropdown. Starts on the newest year.
  const [year, setYear] = useState(years[0]);

  // The source the mouse is over in the legend. Every chart gets this, so they
  // can all highlight the same source at once. null means nothing is hovered.
  const [hovered, setHovered] = useState<string | null>(null);

  const yearData = countryData.filter((d) => d.year === year);

  return (
    <div className="dashboard">
      <ChartCard title="World energy use by source">
        {(width, height) => (
          <StackedAreaChart
            width={width}
            height={height}
            data={worldData}
            hovered={hovered}
          />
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
          <TopCountriesBarplot
            width={width}
            height={height}
            data={yearData}
            hovered={hovered}
          />
        )}
      </ChartCard>
      {/* Sits between the two rows of charts, in the middle of the page */}
      <Legend hovered={hovered} onHover={setHovered} />
      <ChartCard title="Share of world energy by source">
        {(width, height) => (
          <ShareLineChart
            width={width}
            height={height}
            data={worldData}
            hovered={hovered}
          />
        )}
      </ChartCard>
      <ChartCard title="Energy mix, a side by side comparison">
        {(width, height) => (
          <PieComparison
            width={width}
            height={height}
            data={countryData}
            hovered={hovered}
          />
        )}
      </ChartCard>
    </div>
  );
};

createRoot(document.getElementById("root")!).render(<App />);
