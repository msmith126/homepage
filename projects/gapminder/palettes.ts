// The continents, in the order their colors are listed in each palette.
// Used by the chart and both pickers, so colors always line up.
export const continents = ["Africa", "Americas", "Asia", "Europe", "Oceania"];

// Color schemes for the continents. Each one needs 5 colors, one per
// continent, in the order above.
// To add a scheme, add a new line here and it shows up in the picker.
export const palettes: Record<string, string[]> = {
  Default: ["#e15759", "#f28e2c", "#4e79a7", "#59a14f", "#b07aa1"],
  "Gramma loreto": ["#020122", "#492AD7", "#A511DF", "#E3386A", "#F0BF0B"],
  "John Singer Sargent": [
    "#778BD0FF",
    "#E2D76BFF",
    "#95BF78FF",
    "#4E6A3DFF",
    "#5F4F38FF",
  ],
};
