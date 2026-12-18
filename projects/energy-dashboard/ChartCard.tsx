import { useRef, type ReactNode } from "react";
import { useDimensions } from "./useDimensions";

type ChartCardProps = {
  title: string;
  // A function that gets the card's current size and returns the chart to draw
  children: (width: number, height: number) => ReactNode;
};

// One box in the dashboard. It measures itself and hands that size to the
// chart inside, so the chart re-draws whenever the box changes size.
export const ChartCard = ({ title, children }: ChartCardProps) => {
  const bodyRef = useRef<HTMLDivElement>(null);
  const { width, height } = useDimensions(bodyRef);

  return (
    <section className="chart-card">
      <h4>{title}</h4>
      <div className="chart-card__body" ref={bodyRef}>
        {/* Wait for the first measurement before drawing anything */}
        {width > 0 && children(width, height)}
      </div>
    </section>
  );
};
