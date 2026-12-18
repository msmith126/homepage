import { useRef, type ReactNode } from "react";
import { useDimensions } from "./useDimensions";

type ChartCardProps = {
  title: string;
  // Optional extras shown next to the title, like a dropdown
  controls?: ReactNode;
  // A function that gets the card's current size and returns the chart to draw
  children: (width: number, height: number) => ReactNode;
};

// One box in the dashboard. It measures itself and hands that size to the
// chart inside, so the chart re-draws whenever the box changes size.
export const ChartCard = ({ title, controls, children }: ChartCardProps) => {
  const bodyRef = useRef<HTMLDivElement>(null);
  const { width, height } = useDimensions(bodyRef);

  return (
    <section className="chart-card">
      <div className="chart-card__header">
        <h4>{title}</h4>
        {controls}
      </div>
      <div className="chart-card__body" ref={bodyRef}>
        {/* Wait for the first measurement before drawing anything */}
        {width > 0 && children(width, height)}
      </div>
    </section>
  );
};
