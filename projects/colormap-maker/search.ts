// One search result: a cover or poster the palette can be made from
export type Artwork = {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  // A smaller copy for the list of search results, when the source has one
  thumbUrl?: string;
};

// Wait a moment before carrying on
const wait = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

// Check a picture really exists by trying to load it. Gives up after 8 seconds.
const imageExists = (url: string) =>
  new Promise<boolean>((resolve) => {
    const image = new Image();
    const timer = setTimeout(() => resolve(false), 8000);
    image.onload = () => {
      clearTimeout(timer);
      resolve(true);
    };
    image.onerror = () => {
      clearTimeout(timer);
      resolve(false);
    };
    image.src = url;
  });

// The main album search, in two steps (no key needed for either):
//   1. MusicBrainz, a free music encyclopedia, finds the albums and their ids
//   2. the Cover Art Archive holds the cover for each of those ids
const searchCoverArtArchive = async (query: string): Promise<Artwork[]> => {
  const url =
    "https://musicbrainz.org/ws/2/release-group?fmt=json&limit=10&query=" +
    encodeURIComponent(query);

  // MusicBrainz often answers "busy, try again later", so try up to 4 times,
  // waiting a little longer before each new try (1.5s, 3s, then 4.5s)
  let response = await fetch(url);
  for (let attempt = 1; attempt < 4 && response.status === 503; attempt++) {
    await wait(attempt * 1500);
    response = await fetch(url);
  }
  if (!response.ok) throw new Error("MusicBrainz is busy");

  const json = await response.json();

  type ReleaseGroup = {
    id: string;
    title: string;
    "first-release-date"?: string;
    "artist-credit"?: { name: string }[];
  };

  const albums: Artwork[] = json["release-groups"].map(
    (group: ReleaseGroup): Artwork => {
      const artists = (group["artist-credit"] ?? [])
        .map((artist) => artist.name)
        .join(", ");
      // "1973-03-01" -> "1973"
      const year = (group["first-release-date"] ?? "").slice(0, 4);
      const cover = `https://coverartarchive.org/release-group/${group.id}`;

      return {
        id: group.id,
        title: group.title,
        subtitle: [artists, year].filter(Boolean).join(" · "),
        imageUrl: `${cover}/front-500`,
        thumbUrl: `${cover}/front-250`,
      };
    },
  );

  // Not every album has a cover uploaded, so keep only the ones that do
  const hasCover = await Promise.all(
    albums.map((album) => imageExists(album.thumbUrl!)),
  );
  return albums.filter((_, i) => hasCover[i]).slice(0, 8);
};

// The backup album search: the iTunes search API (no key needed), the same
// one the original Python script used.
const searchItunes = async (query: string): Promise<Artwork[]> => {
  const url =
    "https://itunes.apple.com/search?media=music&entity=album&limit=8&term=" +
    encodeURIComponent(query);

  const response = await fetch(url);
  const json = await response.json();

  return json.results.map(
    (album: {
      collectionId: number;
      collectionName: string;
      artistName: string;
      artworkUrl100: string;
    }): Artwork => ({
      id: String(album.collectionId),
      title: album.collectionName,
      subtitle: album.artistName,
      // iTunes hands back a tiny 100px cover; the same URL works at 600px
      imageUrl: album.artworkUrl100.replace("100x100", "600x600"),
    }),
  );
};

// Albums: try the Cover Art Archive first. If MusicBrainz is too busy, or it
// has no covers for this search, use iTunes instead.
export const searchAlbums = async (query: string): Promise<Artwork[]> => {
  try {
    const albums = await searchCoverArtArchive(query);
    if (albums.length > 0) return albums;
  } catch {
    // Fall through to the backup below
  }
  return searchItunes(query);
};

// Movie posters come from Wikipedia (no key needed): film articles use the
// poster as their main image.
export const searchMovies = async (query: string): Promise<Artwork[]> => {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    // Lets a web page on another site read the answer
    origin: "*",
    // Search for articles, then fetch each one's image and short description
    generator: "search",
    gsrsearch: `${query} film`,
    gsrlimit: "12",
    prop: "pageimages|description",
    piprop: "thumbnail",
    pithumbsize: "600",
    // Posters are non-free images, which are left out unless asked for
    pilicense: "any",
  });

  const response = await fetch(`https://en.wikipedia.org/w/api.php?${params}`);
  const json = await response.json();

  type Page = {
    pageid: number;
    index: number;
    title: string;
    description?: string;
    thumbnail?: { source: string };
  };

  const pages: Page[] = Object.values(json.query?.pages ?? {});

  // Best match first, and only articles that have a picture
  const withImages = pages
    .filter((page) => page.thumbnail)
    .sort((a, b) => a.index - b.index);

  // Keep the ones Wikipedia describes as a film ("2010 film by ...").
  // If none say so, show everything rather than nothing.
  const films = withImages.filter((page) => /film/i.test(page.description ?? ""));
  const chosen = films.length > 0 ? films : withImages;

  return chosen.slice(0, 8).map((page) => ({
    id: String(page.pageid),
    // "The Shining (film)" -> "The Shining"
    title: page.title.replace(/ \([^)]*film[^)]*\)$/, ""),
    subtitle: page.description ?? "",
    imageUrl: page.thumbnail!.source,
  }));
};
