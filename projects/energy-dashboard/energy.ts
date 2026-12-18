// One year of energy use for one country. Missing values come through as null.
export type EnergyRow = {
  country: string;
  year: number;
  coal: number | null;
  oil: number | null;
  gas: number | null;
  nuclear: number | null;
  hydro: number | null;
  solar: number | null;
  wind: number | null;
  biofuel: number | null;
  other_renewable: number | null;
};

// The layers every chart stacks, in order. Each name is also a key in sourceColors.
export const sources = ["coal", "oil", "gas", "nuclear", "renewables"];

// Reshape a row to the five layers, adding every renewable source together
export const groupSources = (d: EnergyRow) => ({
  country: d.country,
  year: d.year,
  coal: d.coal ?? 0,
  oil: d.oil ?? 0,
  gas: d.gas ?? 0,
  nuclear: d.nuclear ?? 0,
  renewables:
    (d.hydro ?? 0) +
    (d.solar ?? 0) +
    (d.wind ?? 0) +
    (d.biofuel ?? 0) +
    (d.other_renewable ?? 0),
});

// What groupSources returns
export type GroupedRow = ReturnType<typeof groupSources>;

// How see-through a source should be drawn. While one source is hovered in the
// legend, every other source fades so the hovered one stands out.
export const fade = (source: string, hovered: string | null) =>
  hovered === null || hovered === source ? 1 : 0.2;
