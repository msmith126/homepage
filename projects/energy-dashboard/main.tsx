import { createRoot } from "react-dom/client";
import { ChartCard } from "./ChartCard";

// Stand-in until the real chart exists. Shows the size the chart will get.
const Placeholder = ({ width, height }: { width: number; height: number }) => (
  <div className="placeholder">
    {Math.round(width)} × {Math.round(height)}
  </div>
);

const App = () => {
  return (
    <div className="dashboard">
      {/* Swap each <Placeholder> for a chart component, e.g.
          <Lineplot width={width} height={height} data={data} /> */}
      <ChartCard title="Chart 1">
        {(width, height) => <Placeholder width={width} height={height} />}
      </ChartCard>
      <ChartCard title="Chart 2">
        {(width, height) => <Placeholder width={width} height={height} />}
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
