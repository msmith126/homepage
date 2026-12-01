import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Bubbleplot } from "./Bubbleplot";
import { ContinentPicker } from "./ContinentPicker";
import { PalettePicker } from "./PalettePicker";
import { data } from "./data";
import { continents, palettes } from "./palettes";

const App = () => {
  // Which palette is picked. Changing it re-draws the chart with new colors.
  const [paletteName, setPaletteName] = useState("Default");

  // Which continents are shown. Starts with all of them.
  const [selectedContinents, setSelectedContinents] = useState(continents);

  // Clicking a continent: remove it if it's shown, add it back if it's not
  const toggleContinent = (continent: string) => {
    if (selectedContinents.includes(continent)) {
      setSelectedContinents(selectedContinents.filter((c) => c !== continent));
    } else {
      setSelectedContinents([...selectedContinents, continent]);
    }
  };

  const colors = palettes[paletteName];

  return (
    <div className="layout">
      <Bubbleplot
        width={800}
        height={500}
        data={data}
        colors={colors}
        selectedContinents={selectedContinents}
      />
      <div className="sidebar">
        <PalettePicker selected={paletteName} onSelect={setPaletteName} />
        <ContinentPicker
          colors={colors}
          selected={selectedContinents}
          onToggle={toggleContinent}
        />
      </div>
    </div>
  );
};

createRoot(document.getElementById("root")!).render(<App />);
