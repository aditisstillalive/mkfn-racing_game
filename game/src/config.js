// Shared tuning constants for KERBFIRE. Units: metres, seconds, radians; speeds in m/s inside the
// simulation and km/h on screen.

/** Fixed simulation step: physics, AI and timing all advance by this much. */
export const STEP = 1 / 120;
/** Laps in a race unless a mode says otherwise. */
export const RACE_LAPS = 3;
/** Cars on the grid: the player plus seven rivals. */
export const GRID_SIZE = 8;
/** Gravity, for grip limits. */
export const G = 9.81;
/** m/s to km/h. */
export const KMH = 3.6;
/** Spacing of the sampled track centre line. */
export const TRACK_SAMPLE_SPACING = 2;
/** Asphalt width and the run-off band on each side before the barrier. */
export const TRACK_WIDTH = 14;
export const RUNOFF_WIDTH = 9;
/** Curvature (1/m) above which a section gets kerbs. */
export const KERB_CURVATURE = 1 / 90;
/** Number of timing sectors per lap. */
export const SECTORS = 3;
/** Distance between timing beacons used for live gaps. */
export const BEACON_SPACING = 25;
/** Collision radius of a car body (two circles per car). */
export const CAR_RADIUS = 1.15;
/** Pixels per metre at zoom 1 before speed zoom-out. */
export const BASE_PIXELS_PER_METRE = 11.5;
/** Start lights: seconds per light, number of lights. */
export const START_LIGHT_INTERVAL = 0.8;
export const START_LIGHTS = 5;
/** Championship points for P1..P8. */
export const POINTS = [25, 18, 15, 12, 10, 8, 6, 4];
/** Prize credits for P1..P8. */
export const PRIZE = [4000, 2800, 2000, 1500, 1100, 800, 600, 400];
/** localStorage key for the career save. */
export const SAVE_KEY = 'kerbfire.career.v1';

export const FONT = "'Segoe UI', 'DejaVu Sans', Arial, sans-serif";
export const FONT_MONO = "'DejaVu Sans Mono', Consolas, 'Courier New', monospace";

/** Interface palette (HUD and menus). */
export const UI = {
  panel: 'rgba(10, 12, 20, 0.78)',
  panelEdge: 'rgba(255, 255, 255, 0.10)',
  text: '#f4f1ea',
  dim: '#9aa3b5',
  accent: '#ff5a1f',
  accent2: '#ffc23d',
  good: '#3ddc84',
  best: '#b46cff',
  bad: '#ff4d5e',
  cool: '#3fb6ff',
};
