// Draws the wiki flower on one square pixel grid, so petals at any angle keep
// upright Minecraft-like pixels (rotating a sprite would tilt them).
export const GRID = 96;
export const CORE = 13;
const TIP = 44;

// Outline, then dark to light. One ramp per sidebar group.
const RAMPS = [
  ["#6b3d00", "#c98312", "#eeae22", "#ffd139", "#ffe47a"],
  ["#6e2c00", "#c45c0c", "#ea7d1a", "#ffa02e", "#ffc36b"],
  ["#6b1f35", "#b8456a", "#dd6488", "#f788a4", "#ffb3c4"],
];
const SEEDS = ["#241003", "#4a260b", "#6b3a12", "#8a5220"];
const PLATE = "#241003";

export type Layer = { fill: string; d: string };

// Stable per-cell noise in 0..1.
function noise(x: number, y: number) {
  const n = Math.imul(x * 374761393 + y * 668265263, 1274126177);
  return (((n ^ (n >>> 15)) >>> 0) % 1000) / 1000;
}

// One path per colour, neighbouring cells in a row merged.
function toLayers(colorAt: (x: number, y: number) => string | null): Layer[] {
  const paths = new Map<string, string>();
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; ) {
      const fill = colorAt(x, y);
      let end = x + 1;
      while (end < GRID && colorAt(end, y) === fill) end++;
      if (fill) paths.set(fill, `${paths.get(fill) ?? ""}M${x} ${y}h${end - x}v1h${x - end}z`);
      x = end;
    }
  }
  return [...paths].map(([fill, d]) => ({ fill, d }));
}

export function drawFlower(tones: number[]) {
  const count = tones.length;
  const turn = (2 * Math.PI) / count;

  // Which petal a cell belongs to, and where in it: s from base to tip, v across.
  function locate(x: number, y: number) {
    const dx = x + 0.5 - GRID / 2;
    const dy = y + 0.5 - GRID / 2;
    const r = Math.hypot(dx, dy);
    const angle = Math.atan2(dx, -dy);
    const step = Math.round(angle / turn);
    const u = r * Math.cos(angle - step * turn);
    const v = r * Math.sin(angle - step * turn);
    const s = (u - CORE + 3) / (TIP - CORE + 3);
    if (s < 0 || s > 1) return null;
    const half = s < 0.6 ? 5 + 7 * Math.sin((s / 0.6) * (Math.PI / 2)) : 12 * Math.sqrt(1 - ((s - 0.6) / 0.4) ** 2);
    if (Math.abs(v) >= half) return null;
    return { i: (step + count) % count, r, s, v, side: v / half };
  }

  const petals = tones.map((tone, i) =>
    toLayers((x, y) => {
      const p = locate(x, y);
      if (p?.i !== i) return null;
      const ramp = RAMPS[tone % RAMPS.length];
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => locate(x + a, y + b)?.i !== i)) return ramp[0];
      // Lit from the top left, darker by the core and along the vein.
      const lit = -0.7 * p.side * (Math.cos(i * turn) + Math.sin(i * turn));
      let shade = 0.62 + 0.4 * lit + 0.35 * (p.s - 0.5) + 0.3 * (noise(x, y) - 0.5);
      if (Math.abs(p.v) < 0.7 && p.s < 0.5) shade -= 0.3;
      if (p.r < CORE + 4) shade -= 0.45;
      return ramp[1 + Math.min(3, Math.max(0, Math.floor(shade * 4)))];
    }),
  );

  const core = toLayers((x, y) => {
    const r = Math.hypot(x + 0.5 - GRID / 2, y + 0.5 - GRID / 2);
    if (r > CORE) return null;
    if (r > CORE - 1) return SEEDS[0];
    if (r < CORE - 3) return PLATE;
    return SEEDS[1 + Math.floor(noise(x, y) * 3)];
  });

  const shadow = toLayers((x, y) => (locate(x, y) ? "#000" : null));
  return { petals, core, shadow };
}
