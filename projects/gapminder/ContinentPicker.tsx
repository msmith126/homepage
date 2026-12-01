import { continents } from "./palettes";

type ContinentPickerProps = {
  colors: string[]; // the current palette, so each dot matches its bubbles
  selected: string[]; // continents currently shown
  onToggle: (continent: string) => void; // called when one is clicked
};

export const ContinentPicker = ({
  colors,
  selected,
  onToggle,
}: ContinentPickerProps) => {
  // continents[i] is drawn with colors[i], same as in the chart
  const options = continents.map((continent, i) => (
    <button
      key={continent}
      className="continent-option"
      aria-pressed={selected.includes(continent)}
      onClick={() => onToggle(continent)}
    >
      <span className="dot" style={{ background: colors[i] }} />
      {continent}
    </button>
  ));

  return (
    <div>
      <h4>Continents</h4>
      {options}
    </div>
  );
};
