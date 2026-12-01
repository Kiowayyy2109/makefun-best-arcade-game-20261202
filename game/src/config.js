// VOIDFORGE ARENA — every tuning number and colour in one place. The arena is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size. The pilot flies a forge-ship inside a sealed arena: geometric
// husks pour in from the edges in waves, the ship's cannon is aimed with the mouse, and
// Shift (or Space while playing) fires the dash thrusters.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 15,
  speed: 335,
  dashSpeed: 980,
  dashTime: 0.16,
  dashCooldown: 1.15,
  invulnerable: 1.6,
  fireInterval: 0.145,
  bulletSpeed: 860,
};

export const LIVES = 3;

export const BULLET = { radius: 4, life: 0.9 };

/** Enemy husks. Each kind is a separate shape with its own way of hunting the ship. */
export const ENEMY = {
  // Dart: small triangle, fast, flies straight at the ship.
  dart: { radius: 13, speed: 148, hp: 1, points: 50 },
  // Weaver: diamond that swerves side to side as it closes in.
  weaver: { radius: 16, speed: 112, hp: 2, points: 80, sway: 2.6, swaySpeed: 3.4 },
  // Splitter: hexagon that bursts into two mites when destroyed.
  splitter: { radius: 21, speed: 84, hp: 3, points: 120 },
  // Mite: the splitter's children — tiny, quick, fragile.
  mite: { radius: 9, speed: 196, hp: 1, points: 30 },
  // Bulwark: big slow octagon that soaks cannon fire.
  bulwark: { radius: 30, speed: 52, hp: 9, points: 300 },
};

/** Wave n sends a growing mix; the mix past wave 6 keeps the same weights and just grows. */
export const WAVE = {
  baseCount: 5,
  perWave: 3,
  spawnGap: 0.55,
  intermission: 2.6,
  bulwarkEvery: 4,
};

/** Fallen husks sometimes drop a star (bonus points) or, rarely, a heart (one life back). */
export const PICKUP = {
  radius: 11,
  starChance: 0.16,
  heartChance: 0.035,
  starPoints: 150,
  life: 14,
};

/** Pool sizes; every pool is allocated once, at boot, and never grows. */
export const POOL = { enemies: 96, bullets: 160, particles: 320, pickups: 24, floaters: 24 };

export const PALETTE = {
  backdrop: '#05060a',
  void: '#0a0d18',
  grid: '#161c30',
  ship: '#57f7ff',
  shipCore: '#eaffff',
  bullet: '#ffe45e',
  dart: '#ff5d73',
  weaver: '#c792ff',
  splitter: '#ffb35c',
  mite: '#ff8fa3',
  bulwark: '#ff3d5e',
  star: '#ffe45e',
  heart: '#ff6b9d',
  particle: '#9be7ff',
  panel: '#101527',
  panelEdge: '#2b3a5f',
  text: '#eef4ff',
  muted: '#8fa3c8',
  accent: '#57f7ff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'voidforge-arena.best';
