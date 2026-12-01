// The screenshot scenes behind ?shot=start|play|season|end. Each one plays
// the real rules forward from a fresh garden for a fixed number of steps,
// steered by a simple autopilot (walk to the nearest plot that needs work and
// use Space there; buy seeds when the pouch is empty), so the frame is what a
// real game looks like and the same seed always gives the same frame.
import { CROPS, DAY_SECONDS, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 52;
const SEASON_SECONDS = 150;
const END_LIMIT_SECONDS = 400;
/** How close the gardener must stand before Space is pressed. */
const REACH = 40;

function nearestWork(state) {
  const g = state.gardener;
  let best = null;
  let bestD = Infinity;
  for (const plot of state.plots) {
    let want = false;
    let rank = 3;
    if (plot.crop !== null && plot.stage >= CROPS[plot.crop].stages) {
      want = true;
      rank = 0; // a ready crop first: it pays
    } else if (plot.crop === null && state.seeds[state.selected] > 0) {
      want = true;
      rank = 1; // then an empty bed to plant: a full garden beats one wet crop
    } else if (plot.crop !== null && plot.moisture <= 0) {
      want = true;
      rank = 2; // then a thirsty crop
    }
    if (!want) continue;
    const d = Math.hypot(plot.x - g.x, plot.y - g.y);
    const score = rank * 1000 + d;
    if (score < bestD) {
      bestD = score;
      best = plot;
    }
  }
  return best;
}

function autopilot(state) {
  const g = state.gardener;
  // Never stand idle over an empty seed pouch: switch to a seed that is in
  // stock (the season's favourite first) before looking for work, or the
  // garden stalls the moment one pouch runs dry.
  if (state.seeds[state.selected] <= 0) {
    const seasonBonus = { 0: 'sunpetal', 1: 'starcarrot', 2: 'moonberry' }[Math.floor((state.day - 1) / 7)];
    const pick = (seasonBonus && state.seeds[seasonBonus] > 0)
      ? seasonBonus
      : ['sunpetal', 'starcarrot', 'moonberry'].find((k) => state.seeds[k] > 0);
    if (pick) state.selected = pick;
  }
  const target = nearestWork(state);
  // No seeds and nothing growing: buy one of the selected seed, then plant.
  const growing = state.plots.some((p) => p.crop !== null);
  const seedsLeft = state.seeds.sunpetal + state.seeds.starcarrot + state.seeds.moonberry;
  // Keep the pouch stocked: whenever fewer than 6 seeds are left and the
  // coins cover one, buy alongside the walk — never wait for the garden to
  // empty first, or the beds sit idle between batches.
  let buy = false;
  let buyPick = null;
  if (seedsLeft < 6) {
    // Buy the crop the pouch is shortest of (the season's favourite wins a
    // tie), so the beds stay a mix instead of a monoculture of one bonus crop.
    const seasonBonus = { 0: 'sunpetal', 1: 'starcarrot', 2: 'moonberry' }[Math.floor((state.day - 1) / 7)];
    const order = ['sunpetal', 'starcarrot', 'moonberry']
      .sort((a, b) => state.seeds[a] - state.seeds[b] || (a === seasonBonus ? -1 : b === seasonBonus ? 1 : 0));
    buyPick = order.find((k) => state.coins >= CROPS[k].seedCost) ?? null;
    if (buyPick) buy = true;
  }
  if (target === null && !growing && seedsLeft === 0 && !buy) {
    return { move: { x: 0, y: 0 }, action: { interact: false, buy: false, select: null } };
  }
  // Plant a mix, one crop per column, so the beds show every crop at once;
  // fall back to the season's favourite, then to whatever is in stock.
  let select = state.selected;
  if (target !== null && target.crop === null) {
    const byColumn = ['sunpetal', 'sunpetal', 'starcarrot', 'moonberry'][target.col];
    const seasonBonus = { 0: 'sunpetal', 1: 'starcarrot', 2: 'moonberry' }[Math.floor((state.day - 1) / 7)];
    select = [byColumn, seasonBonus, 'sunpetal', 'starcarrot', 'moonberry']
      .find((k) => k && state.seeds[k] > 0) ?? state.selected;
  } else if (buy && buyPick) {
    // Not planting: the purchase follows the season's favourite.
    select = buyPick;
  }
  if (target === null) return { move: { x: 0, y: 0 }, action: { interact: false, buy, select } };
  const dx = target.x - g.x;
  const dy = target.y - g.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= REACH) {
    return { move: { x: 0, y: 0 }, action: { interact: true, buy, select } };
  }
  return { move: { x: dx / dist, y: dy / dist }, action: { interact: false, buy, select } };
}

/**
 * Set `world` to the named scene (start, play, season or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'season' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i++) world.step(STEP, { x: 0, y: 0 }, { interact: false, buy: false, select: null });
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'season' ? SEASON_SECONDS : name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < seconds / STEP; i++) {
    const plan = autopilot(world.state);
    if (world.step(STEP, plan.move, plan.action) & EVENT_OVER) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.coins };
}
