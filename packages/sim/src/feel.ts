/**
 * The feel spec: the single source of truth for how a ball moves.
 * See IMPLEMENTATION_PLAN.md §2. Nothing else in the codebase hard-codes movement values.
 *
 * Units are Box2D metres: 1 m = 2.5 tiles. Values are tuned to match the movement
 * of the original momentum-CTF genre (reverse-engineered, replay-fitted sources).
 */

/** Physics steps per second. Fixed. */
export const TICK_RATE = 60;
/** Seconds per tick. */
export const DT = 1 / TICK_RATE;
/** Tile size in metres (40 px in the original's pixel units). */
export const TILE = 0.4;
/** Spike radius in metres (14 px). */
export const SPIKE_RADIUS = 0.14;
/** Ball radius in metres (19 px). A ball (0.38 m) just fits a 1-tile gap. */
export const BALL_RADIUS = 0.19;

export type CapMode =
  /** Top speed only stops further acceleration on that axis (replay-fitted; default). */
  | 'stopAccel'
  /** Debug alternative: while pressing a direction, speed on that axis is clamped to top speed. */
  | 'hardClamp';

export interface Feel {
  // Movement
  /** Speed added per tick on each pressed axis, m/s (0.025 → 1.5 m/s²). */
  accel: number;
  /** Per-axis threshold for adding speed, m/s. Not a clamp. */
  topSpeed: number;
  /** Linear damping, 1/s. Applied as v *= 1 - d·dt each tick (Box2D 2.1 form). */
  linearDamping: number;
  /** Angular damping, 1/s, same form. */
  angularDamping: number;
  capMode: CapMode;

  // Modifiers (additive to accel, per tick)
  /** Grip powerup acceleration bonus, m/s per tick (0.025 → 0.031 = ×1.24). */
  gripAccelBonus: number;
  /** Own-team-tile acceleration bonus, m/s per tick (0.025 → 0.037 = ×1.48). */
  teamTileAccelBonus: number;
  /** Own-team-tile top speed, m/s. Not applied while carrying a flag. */
  teamTileTopSpeed: number;

  // Boost pads
  /** Speed a boost sets you to, along your current heading, m/s (3 × top speed). */
  boostSpeed: number;
  /** Ticks before a boost pad is usable again (10 s). */
  boostCooldownTicks: number;
  /** Below this speed a boost does nothing (no heading to launch along). */
  boostMinSpeed: number;
  /** Boost sensor radius, m (30 px diameter). */
  boostRadius: number;

  // Bodies and collisions
  ballDensity: number;
  ballFriction: number;
  ballRestitution: number;
  wallFriction: number;
  wallRestitution: number;
  velocityIterations: number;
  positionIterations: number;
}

export const DEFAULT_FEEL: Readonly<Feel> = Object.freeze({
  accel: 0.025,
  topSpeed: 2.5,
  linearDamping: 0.5,
  angularDamping: 0.5,
  capMode: 'stopAccel',

  gripAccelBonus: 0.006,
  teamTileAccelBonus: 0.012,
  teamTileTopSpeed: 5.0,

  boostSpeed: 7.5,
  boostCooldownTicks: 10 * TICK_RATE,
  boostMinSpeed: 0.01,
  boostRadius: 0.15,

  ballDensity: 1,
  ballFriction: 0.5,
  ballRestitution: 0.2,
  // Box2D combines friction as sqrt(a·b) → 0.32 against walls, restitution as max(a, b) → 0.2.
  wallFriction: 0.2,
  wallRestitution: 0,
  velocityIterations: 8,
  positionIterations: 3,
});

/**
 * What the default feel should produce, derived from the discrete per-tick model.
 * The conformance suite asserts the simulation hits these numbers.
 * Seconds unless noted; distances in tiles.
 */
export const SPEC = Object.freeze({
  /** Rest → 50% of top speed. */
  timeToHalfSpeed: 1.09,
  /** Rest → 90% of top speed. */
  timeTo90: 2.81,
  /** Rest → top speed reached (community wiki measured ≈3.67 s). */
  timeToTopSpeed: 3.65,
  /** Coasting speed half-life. */
  coastHalfLife: 1.38,
  /** Glide distance from top speed to rest, tiles. */
  glideTiles: 12.4,
  /** Holding the opposite key, top speed → 0. */
  stopTime: 1.215,
  /** Full reversal to 90% speed the other way. */
  reversalTo90: 4.03,
  /** Diagonal top speed, m/s (axes capped separately, no normalisation). */
  diagonalTopSpeed: 3.54,
  /** Boost: time to decay from boost speed back to top speed. */
  boostDecayTime: 2.19,
  /** Boost: distance covered while decaying, tiles. */
  boostDecayTiles: 24.8,
  /** Grip: rest → top speed. */
  gripTimeToTopSpeed: 2.26,
  /** Own team tile terminal speed, m/s (the 5 m/s cap is never reached). */
  teamTileTerminalSpeed: 4.40,
  /** Head-on wall bounce keeps about this fraction of normal speed. */
  wallRestitution: 0.2,
});
