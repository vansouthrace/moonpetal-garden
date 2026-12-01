// Moonpetal Garden: the fixed field, the crops and the calendar. One season is
// 7 days, a year is 4 seasons (28 days), and the game ends when the year does.
// Every crop pays on its own schedule, and each season rewards one crop
// double, so what to plant is a real choice, not a habit.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const BEST_KEY = 'moonpetal-garden.best';

/** A day lasts this long in real seconds; the calendar then turns. */
export const DAY_SECONDS = 12;
export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = 4;
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASON_COUNT;

export const SEASONS = [
  { name: 'Spring', skyTop: '#bfe8c9', skyBottom: '#eef7d8', ground: '#7fae5a', bonus: 'sunpetal', growth: 1 },
  { name: 'Summer', skyTop: '#ffe9a8', skyBottom: '#fff6d6', ground: '#8fae4e', bonus: 'starcarrot', growth: 1.15 },
  { name: 'Autumn', skyTop: '#f7c98f', skyBottom: '#fbeed3', ground: '#a8843f', bonus: 'moonberry', growth: 0.9 },
  { name: 'Winter', skyTop: '#cdd9ee', skyBottom: '#f2f5fb', ground: '#9aa78f', bonus: null, growth: 0.6 },
];

// The crops: how many watered stages they grow through, how many seconds of
// watering each stage takes, what a harvest pays, and what a seed costs.
export const CROPS = {
  sunpetal: { name: 'Sunpetal', key: '1', stages: 3, stageTime: 4, value: 12, seedCost: 4, color: '#ffd23f', leaf: '#3f9d4e' },
  starcarrot: { name: 'Starcarrot', key: '2', stages: 4, stageTime: 5, value: 22, seedCost: 7, color: '#ff8c42', leaf: '#4c9a3f' },
  moonberry: { name: 'Moonberry', key: '3', stages: 4, stageTime: 6, value: 35, seedCost: 10, color: '#9b7ede', leaf: '#5a7d3a' },
};
export const CROP_ORDER = ['sunpetal', 'starcarrot', 'moonberry'];

// Watering a plot keeps it wet for this many seconds; wet soil is what lets
// a crop grow, and wet soil is NOT dried out by the day turning over.
export const WATER_SECONDS = 9;
export const START_COINS = 20;
export const START_SEEDS = 3;

export const GARDENER = {
  width: 46,
  height: 58,
  speed: 320,
  startX: FIELD.width / 2,
  startY: 600,
};

/** The beds: 3 rows of 4 plots, centred in the garden strip. */
export const BEDS = { rows: 3, cols: 4, plot: 96, gapX: 26, gapY: 22, top: 168, left: 244 };
export const INTERACT_RANGE = 86;

export const FONT = "'Trebuchet MS', 'Segoe UI', system-ui, sans-serif";
export const PALETTE = {
  hud: 'rgba(24, 38, 20, 0.72)',
  panel: '#fdf8e7',
  text: '#2e2a1e',
  muted: '#6b6350',
  soilDry: '#8a5a33',
  soilWet: '#5f3d22',
  soilEdge: '#6e4526',
  bedWood: '#a9713f',
  gold: '#e8a91c',
  white: '#ffffff',
};
