import { palettes } from "./palettes";

type PalettePickerProps = {
  selected: string; // name of the palette currently in use
  onSelect: (name: string) => void; // called with a name when one is clicked
};

export const PalettePicker = ({ selected, onSelect }: PalettePickerProps) => {
  // One button per palette: its name, plus a row of its colors
  const options = Object.entries(palettes).map(([name, colors]) => (
    <button
      key={name}
      className="palette-option"
      aria-pressed={name === selected}
      onClick={() => onSelect(name)}
    >
      {name}
      <span className="swatches">
        {colors.map((color) => (
          <span key={color} className="swatch" style={{ background: color }} />
        ))}
      </span>
    </button>
  ));

  return (
    <div className="palette-picker">
      <h4>Color scheme</h4>
      {options}
    </div>
  );
};
