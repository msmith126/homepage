import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from "react";
import { createRoot } from "react-dom/client";
import { CopyButton } from "./CopyButton";
import { DemoChart } from "./DemoChart";
import {
  brightness,
  extractColors,
  loadImage,
  readPixels,
  type Rgb,
} from "./extractColors";
import { searchAlbums, searchMovies, type Artwork } from "./search";
import { useDimensions } from "./useDimensions";

type Kind = "album" | "movie";
type Order = "common" | "light";

// One-click searches shown under the search box
const suggestions: Record<Kind, string[]> = {
  album: [
    "Lorde Melodrama",
    "Paramore After Laughter",
    "Glass Animals Dreamland",
    "Portugal. The Man Evil Friends",
  ],
  movie: ["The Shining", "Midsommar", "Suspiria", "Blade Runner 2049"],
};

// "After Laughter" -> "after_laughter", for naming the colormap in the snippets
const toName = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "palette";

// The demo chart in its panel. The chart fills the panel, so the panel
// measures itself and passes its size down.
const ChartPanel = ({ colors }: { colors: string[] }) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const { width, height } = useDimensions(chartRef);

  return (
    <section className="panel">
      <div className="panel__heading">
        <h3>In a chart</h3>
        <span className="note">Sample data</span>
      </div>
      <div className="chart" ref={chartRef}>
        {/* Wait for the first measurement before drawing anything */}
        {width > 0 && (
          <DemoChart width={width} height={height} colors={colors} />
        )}
      </div>
    </section>
  );
};

const App = () => {
  // What the search box is looking for
  const [kind, setKind] = useState<Kind>("album");
  const [query, setQuery] = useState("");

  // What the last search found, and a message to show while it runs or fails
  const [results, setResults] = useState<Artwork[]>([]);
  const [message, setMessage] = useState("");

  // The cover or poster that was clicked, and its pixels once loaded
  const [selected, setSelected] = useState<Artwork | null>(null);
  const [pixels, setPixels] = useState<Rgb[]>([]);

  // The palette settings
  const [count, setCount] = useState(8);
  const [order, setOrder] = useState<Order>("common");

  // Counters that go up with every search and every pick. Searches and
  // pictures take a while to arrive, so when one does, these tell us whether
  // something newer has happened in the meantime and it should be ignored.
  const latestSearch = useRef(0);
  const latestChoice = useRef(0);

  const choose = async (artwork: Artwork) => {
    const thisChoice = ++latestChoice.current;
    setSelected(artwork);
    setPixels([]);

    try {
      const image = await loadImage(artwork.imageUrl);
      // A different picture was picked while this one was loading
      if (thisChoice !== latestChoice.current) return;
      setPixels(readPixels(image));
    } catch {
      setMessage("That picture couldn't be read. Try another one.");
    }
  };

  // Use a picture the visitor supplies themselves (pasted, dropped or chosen
  // from their computer) instead of one from a search
  const addOwnImage = (file: Blob) => {
    choose({
      // Starting the id with "own-" marks it as the visitor's own picture
      id: `own-${Date.now()}`,
      title: "My image",
      subtitle: "Your own picture",
      // A temporary address for the picture that only works on this page
      imageUrl: URL.createObjectURL(file),
    });
  };

  // Pasting a copied picture anywhere on the page uses that picture
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const files = Array.from(event.clipboardData?.files ?? []);
      const picture = files.find((file) => file.type.startsWith("image/"));
      if (picture) {
        event.preventDefault();
        addOwnImage(picture);
      }
    };

    document.addEventListener("paste", onPaste);
    // Stop listening when the app goes away
    return () => document.removeEventListener("paste", onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dropping a picture file onto the box uses that picture
  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    // Stop the browser from opening the file in place of this page
    event.preventDefault();
    const files = Array.from(event.dataTransfer.files);
    const picture = files.find((file) => file.type.startsWith("image/"));
    if (picture) {
      addOwnImage(picture);
    } else {
      setMessage(
        "That didn't come through as a picture. Copy the image and paste it instead.",
      );
    }
  };

  // Look something up. With chooseFirst, the top result is opened straight away.
  const runSearch = async (
    searchKind: Kind,
    text: string,
    chooseFirst = false,
  ) => {
    if (text.trim() === "") return;

    const thisSearch = ++latestSearch.current;
    const choiceAtStart = latestChoice.current;

    setMessage("Searching…");
    setResults([]);

    try {
      const found =
        searchKind === "album"
          ? await searchAlbums(text)
          : await searchMovies(text);
      // A newer search was started while this one was running
      if (thisSearch !== latestSearch.current) return;

      setResults(found);
      setMessage(found.length === 0 ? "Nothing found. Try other words." : "");

      // Don't open the top result if something else was picked in the meantime
      const nothingPickedSince = choiceAtStart === latestChoice.current;
      if (chooseFirst && found.length > 0 && nothingPickedSince) {
        choose(found[0]);
      }
    } catch {
      if (thisSearch !== latestSearch.current) return;
      setMessage("The search didn't work. Check your connection and try again.");
    }
  };

  const submit = (event: FormEvent) => {
    // Stop the form from reloading the page
    event.preventDefault();
    runSearch(kind, query);
  };

  const trySuggestion = (text: string) => {
    setQuery(text);
    runSearch(kind, text, true);
  };

  // Open the first suggestion when the page loads, so it never starts empty
  useEffect(() => {
    trySuggestion(suggestions.album[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Work out the palette again only when the picture or the settings change
  const palette = useMemo(() => {
    const colors = extractColors(pixels, count);
    return order === "light"
      ? [...colors].sort((a, b) => brightness(a.rgb) - brightness(b.rgb))
      : colors;
  }, [pixels, count, order]);

  const hexes = palette.map((color) => color.hex);
  const name = selected ? toName(selected.title) : "palette";

  // Ready-to-paste code for the palette
  const hexList = hexes.map((hex) => `"${hex}"`).join(", ");
  const pythonSnippet =
    "from matplotlib.colors import ListedColormap\n\n" +
    `${name} = ListedColormap([${hexList}], name="${name}")`;
  const jsSnippet = `const ${name} = [${hexList}];`;

  return (
    <div className="app">
      <aside className="panel sidebar">
        <form onSubmit={submit}>
          {/* Two buttons that act like a switch between albums and movies */}
          <div className="kind-picker">
            <button
              type="button"
              aria-pressed={kind === "album"}
              onClick={() => setKind("album")}
            >
              Albums
            </button>
            <button
              type="button"
              aria-pressed={kind === "movie"}
              onClick={() => setKind("movie")}
            >
              Movies
            </button>
          </div>

          <div className="search-row">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={
                kind === "album" ? "Artist and album" : "Movie title"
              }
              aria-label="Search"
            />
            <button type="submit" className="primary">
              Search
            </button>
          </div>
        </form>

        <div className="suggestions">
          <span>Try</span>
          {suggestions[kind].map((text) => (
            <button key={text} onClick={() => trySuggestion(text)}>
              {text}
            </button>
          ))}
        </div>

        {/* A <label> around a hidden file input: clicking it opens the file picker */}
        <label
          className="own-image"
          onDragOver={(event) => event.preventDefault()}
          onDrop={onDrop}
        >
          <strong>Can't find it?</strong> Copy any picture and paste it here
          (⌘V), drop a file, or click to choose one.
          <input
            type="file"
            accept="image/*"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) addOwnImage(file);
            }}
          />
        </label>

        {message && <p className="message">{message}</p>}

        <div className="results">
          {results.map((artwork) => (
            <button
              key={artwork.id}
              className="result"
              aria-pressed={selected?.id === artwork.id}
              onClick={() => choose(artwork)}
            >
              <img src={artwork.thumbUrl ?? artwork.imageUrl} alt="" />
              <span className="result__title">{artwork.title}</span>
              <span className="result__subtitle">{artwork.subtitle}</span>
            </button>
          ))}
        </div>
      </aside>

      {selected && palette.length > 0 ? (
        <main className="output">
          {/* The chosen cover, its palette as one strip, and the settings */}
          <section className="panel hero">
            <img src={selected.imageUrl} alt="" />
            <div className="hero__body">
              {selected.id.startsWith("own-") ? (
                // Your own picture has no name yet, so the title can be typed in
                <input
                  className="hero__name"
                  aria-label="Name for this palette"
                  value={selected.title}
                  onChange={(event) =>
                    setSelected({ ...selected, title: event.target.value })
                  }
                />
              ) : (
                <h2>{selected.title}</h2>
              )}
              <p className="hero__subtitle">
                {selected.id.startsWith("own-")
                  ? "Your own picture. Click the name to change it."
                  : selected.subtitle}
              </p>

              <div className="strip">
                {palette.map((color, i) => (
                  <div
                    key={i}
                    title={color.hex}
                    style={{ background: color.hex }}
                  />
                ))}
              </div>

              <div className="settings">
                <label className="setting">
                  <span>
                    Colours <strong>{count}</strong>
                  </span>
                  <input
                    type="range"
                    min={2}
                    max={32}
                    value={count}
                    onChange={(event) => setCount(Number(event.target.value))}
                  />
                </label>

                <label className="setting">
                  <span>Order</span>
                  <select
                    value={order}
                    onChange={(event) => setOrder(event.target.value as Order)}
                  >
                    <option value="common">Most common first</option>
                    <option value="light">Dark to light</option>
                  </select>
                </label>
              </div>
            </div>
          </section>

          <div className="column">
            <section className="panel">
              <div className="panel__heading">
                <h3>Palette</h3>
                <CopyButton text={hexes.join(", ")} label="Copy hex codes" />
              </div>
              <div className="swatches">
                {palette.map((color, i) => (
                  <div key={i} className="swatch">
                    <div
                      className="swatch__color"
                      style={{ background: color.hex }}
                    />
                    <span className="swatch__hex">{color.hex}</span>
                    <span className="swatch__share">
                      {Math.round(color.share * 100)}%
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel">
              <div className="panel__heading">
                <h3>matplotlib</h3>
                <CopyButton text={pythonSnippet} label="Copy" />
              </div>
              <pre>{pythonSnippet}</pre>

              <div className="panel__heading panel__heading--second">
                <h3>JavaScript / D3</h3>
                <CopyButton text={jsSnippet} label="Copy" />
              </div>
              <pre>{jsSnippet}</pre>
            </section>
          </div>

          <ChartPanel colors={hexes} />
        </main>
      ) : (
        <main className="panel empty">
          Search for an album or a movie to build a palette from its artwork.
        </main>
      )}
    </div>
  );
};

createRoot(document.getElementById("root")!).render(<App />);
