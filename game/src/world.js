// The garden: one gardener, twelve plots in three beds, a calendar of four
// seasons, and an economy of seeds and coins. Nothing here draws or listens;
// it only advances the state one fixed step at a time and reports what
// happened as event bits, so the same world can be played by a person or by
// the autopilot that stages the screenshots.
import {
  BEDS, CROPS, CROP_ORDER, DAY_SECONDS, DAYS_PER_SEASON, FIELD, GARDENER,
  INTERACT_RANGE, SEASONS, SEASON_COUNT, START_COINS, START_SEEDS, STEP,
  TOTAL_DAYS, WATER_SECONDS,
} from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_DAY = 8;
export const EVENT_SEASON = 16;
export const EVENT_OVER = 32;
export const EVENT_BUY = 64;

function plotPositions() {
  const plots = [];
  const bedW = BEDS.cols * BEDS.plot + (BEDS.cols - 1) * BEDS.gapX;
  const bedH = BEDS.rows * BEDS.plot + (BEDS.rows - 1) * BEDS.gapY;
  const left = (FIELD.width - bedW) / 2;
  for (let r = 0; r < BEDS.rows; r++) {
    for (let c = 0; c < BEDS.cols; c++) {
      plots.push({
        x: left + c * (BEDS.plot + BEDS.gapX) + BEDS.plot / 2,
        y: BEDS.top + r * (BEDS.plot + BEDS.gapY) + BEDS.plot / 2,
        row: r,
        col: c,
      });
    }
  }
  return { plots, bedW, bedH, left };
}

const LAYOUT = plotPositions();

export function createWorld(random) {
  const state = {
    time: 0,
    gardener: { x: GARDENER.startX, y: GARDENER.startY, dir: -1, moving: false, watering: 0 },
    plots: LAYOUT.plots.map((p) => ({ ...p, crop: null, stage: 0, progress: 0, moisture: 0 })),
    day: 1,
    dayTimer: DAY_SECONDS,
    coins: START_COINS,
    seeds: { sunpetal: START_SEEDS, starcarrot: START_SEEDS, moonberry: START_SEEDS },
    harvest: { sunpetal: 0, starcarrot: 0, moonberry: 0 },
    totalHarvest: 0,
    selected: 'sunpetal',
    over: false,
    // Butterflies drift over the garden; weeds sprout in empty plots.
    butterflies: [],
    weeds: [],
    banner: '',
    bannerTime: 0,
  };

  function seasonIndex() {
    return Math.min(SEASON_COUNT - 1, Math.floor((state.day - 1) / DAYS_PER_SEASON));
  }

  function seasonDay() {
    return ((state.day - 1) % DAYS_PER_SEASON) + 1;
  }

  function reset() {
    state.time = 0;
    state.gardener.x = GARDENER.startX;
    state.gardener.y = GARDENER.startY;
    state.gardener.dir = -1;
    state.gardener.moving = false;
    state.gardener.watering = 0;
    for (const plot of state.plots) {
      plot.crop = null;
      plot.stage = 0;
      plot.progress = 0;
      plot.moisture = 0;
    }
    state.day = 1;
    state.dayTimer = DAY_SECONDS;
    state.coins = START_COINS;
    state.seeds = { sunpetal: START_SEEDS, starcarrot: START_SEEDS, moonberry: START_SEEDS };
    state.harvest = { sunpetal: 0, starcarrot: 0, moonberry: 0 };
    state.totalHarvest = 0;
    state.selected = 'sunpetal';
    state.over = false;
    state.banner = '';
    state.bannerTime = 0;
    state.butterflies = [];
    for (let i = 0; i < 3; i++) {
      state.butterflies.push({
        x: random() * FIELD.width,
        y: 120 + random() * 200,
        phase: random() * Math.PI * 2,
        speed: 18 + random() * 22,
      });
    }
    state.weeds = state.plots.map(() => random() < 0.35);
  }

  /** The plot nearest the gardener that Space can reach, or null. */
  function nearestPlot() {
    let best = null;
    let bestD = INTERACT_RANGE;
    for (const plot of state.plots) {
      const d = Math.hypot(plot.x - state.gardener.x, plot.y - state.gardener.y);
      if (d < bestD) {
        bestD = d;
        best = plot;
      }
    }
    return best;
  }

  function interact() {
    const plot = nearestPlot();
    if (plot === null) return 0;
    // A ready crop is harvested: coins pay the crop's value, doubled when
    // the season favours it, and the plant drops its harvest in the basket.
    if (plot.crop !== null && plot.stage >= CROPS[plot.crop].stages) {
      const crop = CROPS[plot.crop];
      const bonus = SEASONS[seasonIndex()].bonus === plot.crop ? 2 : 1;
      state.coins += crop.value * bonus;
      state.harvest[plot.crop] += 1;
      state.totalHarvest += 1;
      plot.crop = null;
      plot.stage = 0;
      plot.progress = 0;
      plot.moisture = 0;
      return EVENT_HARVEST;
    }
    // An empty plot takes the selected seed, if one is left.
    if (plot.crop === null) {
      if (state.seeds[state.selected] <= 0) return 0;
      state.seeds[state.selected] -= 1;
      plot.crop = state.selected;
      plot.stage = 0;
      plot.progress = 0;
      plot.moisture = 0;
      return EVENT_PLANT;
    }
    // A growing crop that has dried out is watered: nine wet seconds.
    if (plot.moisture <= 0) {
      plot.moisture = WATER_SECONDS;
      state.gardener.watering = 0.5;
      return EVENT_WATER;
    }
    return 0;
  }

  /** Buy one seed of the selected crop, if the coins cover it. */
  function buySeed() {
    const cost = CROPS[state.selected].seedCost;
    if (state.coins < cost) return 0;
    state.coins -= cost;
    state.seeds[state.selected] += 1;
    return EVENT_BUY;
  }

  function step(dt, move, action) {
    if (state.over) return 0;
    let events = 0;
    state.time += dt;
    const g = state.gardener;
    if (g.watering > 0) g.watering -= dt;

    // The gardener walks the garden strip (below the HUD, above the shelf).
    const speed = GARDENER.speed;
    let mx = move.x;
    let my = move.y;
    if (move.pointer) {
      const dx = move.pointer.x - g.x;
      const dy = move.pointer.y - g.y;
      mx = Math.max(-1, Math.min(1, dx / 60));
      my = Math.max(-1, Math.min(1, dy / 60));
    }
    const len = Math.hypot(mx, my);
    if (len > 0.01) {
      g.moving = true;
      if (Math.abs(mx) > 0.1) g.dir = mx > 0 ? 1 : -1;
      g.x = Math.min(FIELD.width - 30, Math.max(30, g.x + (mx / Math.max(1, len)) * speed * dt));
      g.y = Math.min(648, Math.max(150, g.y + (my / Math.max(1, len)) * speed * dt));
    } else {
      g.moving = false;
    }
    // The seed choice applies before the action, so pressing 1 and then Space
    // in the same frame plants the seed just picked, not the previous one.
    if (action.select && CROP_ORDER.includes(action.select)) state.selected = action.select;
    if (action.interact) events |= interact();
    if (action.buy) events |= buySeed();

    // Wet soil grows crops; dry soil waits. The season sets the pace, and
    // moisture is never reset by the day turning — water carries over.
    const growth = SEASONS[seasonIndex()].growth;
    for (const plot of state.plots) {
      if (plot.crop === null || plot.stage >= CROPS[plot.crop].stages) continue;
      if (plot.moisture > 0) {
        plot.moisture = Math.max(0, plot.moisture - dt);
        plot.progress += dt * growth;
        if (plot.progress >= CROPS[plot.crop].stageTime) {
          plot.progress = 0;
          plot.stage += 1;
        }
      }
    }

    // Butterflies wander; a new one arrives when a season turns.
    for (const b of state.butterflies) {
      b.phase += dt;
      b.x += Math.cos(b.phase * 0.7) * b.speed * dt;
      b.y += Math.sin(b.phase * 1.1) * 10 * dt;
      if (b.x < -20) b.x = FIELD.width + 20;
      if (b.x > FIELD.width + 20) b.x = -20;
      if (b.y < 100) b.y = 100;
      if (b.y > 340) b.y = 340;
    }

    // The day turns: the calendar advances, and the last day ends the year.
    state.dayTimer -= dt;
    if (state.bannerTime > 0) state.bannerTime -= dt;
    if (state.dayTimer <= 0) {
      state.day += 1;
      if (state.day > TOTAL_DAYS) {
        state.over = true;
        return events | EVENT_OVER;
      }
      state.dayTimer = DAY_SECONDS;
      events |= EVENT_DAY;
      if (seasonDay() === 1) {
        events |= EVENT_SEASON;
        state.banner = `${SEASONS[seasonIndex()].name} has come`;
        state.bannerTime = 2.2;
        state.butterflies.push({
          x: random() * FIELD.width,
          y: 140 + random() * 160,
          phase: random() * Math.PI * 2,
          speed: 18 + random() * 22,
        });
      }
    }
    return events;
  }

  reset();
  return {
    state,
    reset,
    step,
    seasonIndex,
    seasonDay,
    layout: LAYOUT,
  };
}
