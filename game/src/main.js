// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play,
// paused and the season's end.
//
// ?seed=N fixes the garden's weeds and butterflies. ?shot=start|play|season|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP, TOTAL_DAYS } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DAY, EVENT_HARVEST, EVENT_OVER, EVENT_PLANT, EVENT_SEASON, EVENT_WATER } from './world.js';
import { ACTION_BUY, ACTION_INTERACT, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

// A tiny synth: short oscillator chimes, no audio files. Silent until the
// player first interacts (browsers demand that), and never fatal when muted.
let audio = null;
function blip(freq, dur, type, vol) {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') void audio.resume();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + dur);
  } catch {
    // No audio here: the garden grows on silently.
  }
}
function playEvents(events) {
  if (events & EVENT_PLANT) blip(520, 0.1, 'triangle', 0.1);
  if (events & EVENT_WATER) blip(740, 0.12, 'sine', 0.08);
  if (events & EVENT_HARVEST) {
    blip(660, 0.1, 'triangle', 0.1);
    setTimeout(() => blip(880, 0.14, 'triangle', 0.1), 90);
  }
  if (events & EVENT_DAY) blip(440, 0.08, 'sine', 0.05);
  if (events & EVENT_SEASON) blip(587, 0.16, 'triangle', 0.08);
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best harvest then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, world, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each harvest.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing. Day 1 of ${TOTAL_DAYS}.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.coins > best) {
      best = world.state.coins;
      saveBest(best);
    }
    announce(`Season's end. ${world.state.coins} coins, ${world.state.totalHarvest} crops harvested. Best ${best}.`);
  }

  function handleActions(taken) {
    if (taken.actions & ACTION_INTERACT && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (taken.actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (taken.actions & (ACTION_PAUSE | ACTION_INTERACT) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // The frame's presses are taken once here and handed to the first step
    // below; later steps in the same frame get none, so one press is one action.
    const taken = input.takeActions();
    handleActions(taken);
    let firstStep = true;
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        const move = input.move(canvas);
        let mx = 0;
        let my = 0;
        if (move.pointer) {
          // Walk toward the pointer, gently: full speed only when far away.
          const dx = move.pointer.x - world.state.gardener.x;
          const dy = move.pointer.y - world.state.gardener.y;
          mx = Math.max(-1, Math.min(1, dx / 60));
          my = Math.max(-1, Math.min(1, dy / 60));
        } else {
          mx = move.x;
          my = move.y;
        }
        const action = firstStep
          ? {
              interact: Boolean(taken.actions & ACTION_INTERACT) && screen === SCREEN_PLAY,
              buy: Boolean(taken.actions & ACTION_BUY) && screen === SCREEN_PLAY,
              select: taken.select,
            }
          : { interact: false, buy: false, select: null };
        firstStep = false;
        if (screen === SCREEN_TITLE) {
          world.step(STEP, { x: 0, y: 0 }, { interact: false, buy: false, select: null });
        } else {
          const events = world.step(STEP, { x: mx, y: my }, action);
          playEvents(events);
          if (events & EVENT_OVER) endGame();
          else if (events & EVENT_HARVEST) announce(`Harvested. ${world.state.coins} coins.`);
          else if (events & EVENT_SEASON) announce(`Day ${world.state.day}. A new season begins.`);
        }
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, world, best);
  }

  // Leaving the tab pauses a running game rather than letting the day run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce("Moonpetal Garden. Press Space or click to start.");
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
