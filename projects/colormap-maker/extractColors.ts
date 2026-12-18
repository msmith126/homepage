// A colour as [red, green, blue], each 0 to 255
export type Rgb = [number, number, number];

// One colour of the finished palette
export type PaletteColor = {
  hex: string;
  rgb: Rgb;
  // What fraction of the picture is this colour (0 to 1)
  share: number;
};

// The picture is shrunk to this size before reading it. Colours barely change
// and there are far fewer pixels to sort through.
const sampleSize = 120;

// How many rounds of k-means to run
const rounds = 12;

// Download a picture so its pixels can be read
export const loadImage = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    // Needed to read the pixels of a picture from another website
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not load the image"));
    image.src = url;
  });

// Draw the picture on a hidden canvas and read every pixel's colour
export const readPixels = (image: HTMLImageElement): Rgb[] => {
  const scale = sampleSize / Math.max(image.width, image.height);
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d")!;
  context.drawImage(image, 0, 0, width, height);

  // One long list: red, green, blue, alpha, red, green, blue, alpha, ...
  const values = context.getImageData(0, 0, width, height).data;

  const pixels: Rgb[] = [];
  for (let i = 0; i < values.length; i += 4) {
    // Skip see-through pixels
    if (values[i + 3] < 128) continue;
    pixels.push([values[i], values[i + 1], values[i + 2]]);
  }
  return pixels;
};

// How bright a colour looks, 0 (black) to 255 (white)
export const brightness = ([r, g, b]: Rgb) => 0.299 * r + 0.587 * g + 0.114 * b;

const toHex = (rgb: Rgb) =>
  "#" + rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

// How far apart two colours are
const distance = (a: Rgb, b: Rgb) =>
  (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

// Group the pixels into `count` colours with k-means clustering, the same idea
// as the original Python script:
//   1. start with `count` guesses for the colours
//   2. give every pixel to the guess it is closest to
//   3. move each guess to the average of the pixels it was given
//   4. repeat 2 and 3 a few times
// The result is ordered from most common colour to least common.
export const extractColors = (pixels: Rgb[], count: number): PaletteColor[] => {
  if (pixels.length === 0) return [];

  // Starting guesses: pixels spread evenly from the darkest to the brightest.
  // Starting the same way every time means the same picture always gives the
  // same palette.
  const sorted = [...pixels].sort((a, b) => brightness(a) - brightness(b));
  let centers: Rgb[] = [];
  for (let i = 0; i < count; i++) {
    const position = Math.floor(((i + 0.5) / count) * sorted.length);
    centers.push([...sorted[position]]);
  }

  // How many pixels belong to each centre
  let sizes: number[] = [];

  for (let round = 0; round < rounds; round++) {
    const sums: Rgb[] = centers.map(() => [0, 0, 0]);
    sizes = centers.map(() => 0);

    for (const pixel of pixels) {
      // Find the closest centre to this pixel
      let closest = 0;
      let closestDistance = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const d = distance(pixel, centers[c]);
        if (d < closestDistance) {
          closestDistance = d;
          closest = c;
        }
      }

      sums[closest][0] += pixel[0];
      sums[closest][1] += pixel[1];
      sums[closest][2] += pixel[2];
      sizes[closest] += 1;
    }

    // Move each centre to the average of its pixels
    centers = centers.map((center, c) =>
      sizes[c] === 0
        ? center
        : [sums[c][0] / sizes[c], sums[c][1] / sizes[c], sums[c][2] / sizes[c]],
    );
  }

  return centers
    .map((rgb, c) => ({
      hex: toHex(rgb),
      rgb,
      share: sizes[c] / pixels.length,
    }))
    // A centre that ended up with no pixels isn't a real colour in the picture
    .filter((color) => color.share > 0)
    .sort((a, b) => b.share - a.share);
};
