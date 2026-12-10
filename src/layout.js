export const HUES = [310, 150, 185, 55, 335, 270, 20, 95];
export const CELL = 600;
export const PIECE_WIDTH = 440;
const JITTER = 100;
// Height-to-width ratio used when a thumbnail's real size isn't known.
const FALLBACK_ASPECT = 1.3;

export const EYE_COUNT = 70;
// Most of the empty space is in the bands around the art (sides, top, bottom),
// so without a cap those fill up first and the gaps between pieces stay empty.
export const OUTER_EYE_COUNT = 14;
export const EYE_ART_MARGIN = 28;
const EYE_GAP = 14;
const EYE_MIN = 90;
const EYE_MAX = 230;

// Seeded so the layout stays the same between reloads.
function rng(seed) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export const COLUMNS = 8;

function gridColumns(n) {
  return Math.max(1, Math.min(n, COLUMNS));
}

// originals maps file paths to image URLs. thumbs maps the same paths to
// { src, width, height } (or a plain URL). info is src/art/info.json.
export function layoutPieces(originals, thumbs = {}, info = {}) {
  const files = Object.entries(originals).sort(([a], [b]) => a.localeCompare(b));
  const cols = gridColumns(files.length);

  return files.map(([path, src], i) => {
    const r = rng(i + 1);
    const file = path.split("/").pop();
    const slug = file.replace(/\.png$/i, "");
    const meta = { ...info._default, ...info[file] };
    const thumb = thumbs[path];
    const aspect = thumb?.width ? thumb.height / thumb.width : FALLBACK_ASPECT;

    return {
      id: path,
      slug,
      src,
      thumb: thumb?.src || thumb || src,
      name: meta.title || slug.replace(/[-_]+/g, " "),
      meta,
      x: (i % cols) * CELL + (r() - 0.5) * JITTER,
      y: Math.floor(i / cols) * CELL + (r() - 0.5) * JITTER,
      w: PIECE_WIDTH,
      h: PIECE_WIDTH * aspect,
      rot: (r() - 0.5) * 8,
      depth: 0.7 + r() * 0.6,
      hue: HUES[i % HUES.length],
      floatDelay: -r() * 8,
    };
  });
}

export function artBounds(pieces) {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const p of pieces) {
    x1 = Math.min(x1, p.x);
    y1 = Math.min(y1, p.y);
    x2 = Math.max(x2, p.x + p.w);
    y2 = Math.max(y2, p.y + p.h);
  }
  return { x1, y1, x2, y2 };
}

const overlaps = (a, b) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;

// Space around a piece that eyes stay out of. The margin covers the floating
// animation and the slight rotation.
const keepOut = (p) => ({
  x1: p.x - EYE_ART_MARGIN,
  y1: p.y - EYE_ART_MARGIN,
  x2: p.x + p.w + EYE_ART_MARGIN,
  y2: p.y + p.h + EYE_ART_MARGIN,
});

function eyeArea(art) {
  return {
    x1: Math.min(...art.map((b) => b.x1)) - CELL * 1.6,
    x2: Math.max(...art.map((b) => b.x2)) + CELL * 1.6,
    y1: Math.min(...art.map((b) => b.y1)) - CELL * 0.6,
    y2: Math.max(...art.map((b) => b.y2)) + CELL * 0.6,
  };
}

// The region the eyes fill. Panning is kept inside it.
export function roamBounds(pieces) {
  return eyeArea(pieces.map(keepOut));
}

// Scatters eyes around and between the art, never on top of or underneath a piece.
export function buildEyes(pieces) {
  if (!pieces.length) return [];
  const r = rng(777);
  const art = pieces.map(keepOut);
  const area = eyeArea(art);
  const artLeft = Math.min(...art.map((b) => b.x1));
  const artRight = Math.max(...art.map((b) => b.x2));
  const artTop = Math.min(...art.map((b) => b.y1));
  const artBottom = Math.max(...art.map((b) => b.y2));
  const eyes = [];
  let outerEyes = 0;

  for (let tries = 0; tries < EYE_COUNT * 80 && eyes.length < EYE_COUNT; tries++) {
    // Squaring leans toward smaller eyes, which are the ones that fit between pieces.
    const size = EYE_MIN + r() ** 2 * (EYE_MAX - EYE_MIN);
    const height = size * 0.62;
    const x = area.x1 + r() * (area.x2 - area.x1 - size);
    const y = area.y1 + r() * (area.y2 - area.y1 - height);
    const box = { x1: x, y1: y, x2: x + size, y2: y + height };
    const padded = { x1: x - EYE_GAP, y1: y - EYE_GAP, x2: box.x2 + EYE_GAP, y2: box.y2 + EYE_GAP };

    if (art.some((b) => overlaps(box, b))) continue;
    if (eyes.some((e) => overlaps(padded, e.box))) continue;

    const outside = box.x2 <= artLeft || box.x1 >= artRight || box.y2 <= artTop || box.y1 >= artBottom;
    if (outside && outerEyes >= OUTER_EYE_COUNT) continue;
    if (outside) outerEyes++;

    eyes.push({
      id: eyes.length,
      box,
      x,
      y,
      size,
      hue: HUES[Math.floor(r() * HUES.length)],
      slit: r() > 0.5,
      blink: 4 + r() * 6,
      delay: -r() * 8,
    });
  }
  return eyes;
}
