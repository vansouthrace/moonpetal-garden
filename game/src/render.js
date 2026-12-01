// The renderer: paints the garden on a canvas scaled from the fixed 1280x720
// field. Four screens: title, play, paused and the season's end. The beds are
// the hero; the HUD carries the coins, the season calendar and both
// inventories, and the gardener always holds the watering can.
import {
  BEDS, CROPS, CROP_ORDER, DAYS_PER_SEASON, FIELD, FONT, GARDENER, PALETTE,
  SEASONS, SEASON_COUNT, TOTAL_DAYS,
} from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(canvas.clientWidth * dpr);
    canvas.height = Math.floor(canvas.clientHeight * dpr);
  }
  resize();
  window.addEventListener('resize', resize);

  function scale() {
    return Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  }

  function text(str, x, y, size, color, align = 'center', weight = '600') {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${Math.round(size * scale())}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawSky(season, time) {
    const w = canvas.width;
    const h = canvas.height;
    const grad = ctx.createLinearGradient(0, 0, 0, h * 0.55);
    grad.addColorStop(0, season.skyTop);
    grad.addColorStop(1, season.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h * 0.55);
    // The sun, low in the sky, and a few drifting clouds.
    const s = scale();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(w * 0.88, h * 0.14, 34 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 3; i++) {
      const cx = ((time * 6 + i * 420) % (FIELD.width + 240)) - 120;
      const cy = 56 + i * 34;
      ctx.beginPath();
      ctx.ellipse(cx * s, cy * s, 52 * s, 15 * s, 0, 0, Math.PI * 2);
      ctx.ellipse((cx + 36) * s, (cy + 6) * s, 34 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Grass from the horizon down.
    ctx.fillStyle = season.ground;
    ctx.fillRect(0, h * 0.42, w, h * 0.58);
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    for (let i = 0; i < 24; i++) {
      const gx = ((i * 173) % FIELD.width) * s;
      ctx.fillRect(gx, (330 + (i % 5) * 62) * s, 3 * s, 14 * s);
    }
  }

  function drawButterflies(state) {
    const s = scale();
    for (const b of state.butterflies) {
      const flap = Math.sin(state.time * 14 + b.phase) * 0.5;
      ctx.save();
      ctx.translate(b.x * s, b.y * s);
      ctx.fillStyle = '#ffb3d9';
      ctx.beginPath();
      ctx.ellipse(-5 * s, -flap * 6 * s, 6 * s, 4 * s, -0.5, 0, Math.PI * 2);
      ctx.ellipse(5 * s, flap * 6 * s, 6 * s, 4 * s, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5a3d2b';
      ctx.fillRect(-1 * s, -3 * s, 2 * s, 6 * s);
      ctx.restore();
    }
  }

  /** One crop at its stage: sprout, leaves, buds, then the ready harvest. */
  function drawCrop(plot, crop) {
    const s = scale();
    const cx = plot.x * s;
    const base = (plot.y + BEDS.plot / 2 - 6) * s;
    const stage = plot.stage;
    const ready = stage >= crop.stages;
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = Math.max(2, 3 * s);
    ctx.lineCap = 'round';
    if (stage === 0) {
      // Two small leaves breaking the soil.
      ctx.beginPath();
      ctx.moveTo(cx, base);
      ctx.quadraticCurveTo(cx - 8 * s, base - 12 * s, cx - 14 * s, base - 14 * s);
      ctx.moveTo(cx, base);
      ctx.quadraticCurveTo(cx + 8 * s, base - 12 * s, cx + 14 * s, base - 14 * s);
      ctx.stroke();
      return;
    }
    // Stem, taller with each stage.
    const stemH = (10 + stage * 9) * s;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - stemH);
    ctx.stroke();
    // Leaves on the stem.
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse((cx - 10) * s, (base - stemH * 0.55) * s, 10 * s, 5 * s, -0.5, 0, Math.PI * 2);
    ctx.ellipse((cx + 10) * s, (base - stemH * 0.75) * s, 10 * s, 5 * s, 0.5, 0, Math.PI * 2);
    ctx.fill();
    const top = base - stemH;
    if (stage === 1) return;
    if (stage === 2) {
      // A closed bud.
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(cx, top - 4 * s, 6 * s, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    // Ready: the crop itself, big and unmistakable.
    if (ready) {
      ctx.fillStyle = '#fff2a8';
      ctx.beginPath();
      ctx.arc(cx, top - 6 * s, 15 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.color;
    if (crop === CROPS.sunpetal) {
      // A yellow flower: six petals around a brown heart.
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * 10 * s, top - 6 * s + Math.sin(a) * 10 * s, 7 * s, 5 * s, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#8a5a33';
      ctx.beginPath();
      ctx.arc(cx, top - 6 * s, 6 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop === CROPS.starcarrot) {
      // An orange carrot shouldering out of the soil, green top above.
      ctx.beginPath();
      ctx.moveTo(cx - 9 * s, top + 2 * s);
      ctx.lineTo(cx + 9 * s, top + 2 * s);
      ctx.lineTo(cx, top + 20 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = crop.leaf;
      ctx.beginPath();
      ctx.moveTo(cx, top + 2 * s);
      ctx.lineTo(cx - 7 * s, top - 10 * s);
      ctx.moveTo(cx, top + 2 * s);
      ctx.lineTo(cx + 7 * s, top - 10 * s);
      ctx.stroke();
    } else {
      // Moonberries: a cluster of purple fruit.
      for (const [dx, dy] of [[-7, 0], [7, 0], [0, -7], [-3, 6], [4, 6]]) {
        ctx.beginPath();
        ctx.arc(cx + dx * s, top - 4 * s + dy * s, 5.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#e6dcff';
      ctx.beginPath();
      ctx.arc(cx - 7 * s, top - 6 * s, 1.8 * s, 0, Math.PI * 2);
      ctx.arc(cx + 7 * s, top - 6 * s, 1.8 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlots(state, world) {
    const s = scale();
    const { bedW, bedH, left } = world.layout;
    // The three beds, wooden frames on the grass.
    ctx.fillStyle = PALETTE.bedWood;
    for (let r = 0; r < BEDS.rows; r++) {
      const y = (BEDS.top - 10 + r * (BEDS.plot + BEDS.gapY)) * s;
      ctx.beginPath();
      ctx.roundRect((left - 12) * s, y, (bedW + 24) * s, (BEDS.plot + 20) * s, 12 * s);
      ctx.fill();
    }
    for (const plot of state.plots) {
      const px = (plot.x - BEDS.plot / 2) * s;
      const py = (plot.y - BEDS.plot / 2) * s;
      const size = BEDS.plot * s;
      // Soil: wet plots are dark and damp, dry ones light.
      ctx.fillStyle = plot.moisture > 0 ? PALETTE.soilWet : PALETTE.soilDry;
      ctx.beginPath();
      ctx.roundRect(px, py, size, size, 10 * s);
      ctx.fill();
      ctx.strokeStyle = PALETTE.soilEdge;
      ctx.lineWidth = Math.max(1.5, 2 * s);
      ctx.stroke();
      // A weed in an empty plot, just for character.
      if (plot.crop === null && state.weeds[state.plots.indexOf(plot)]) {
        ctx.strokeStyle = '#4c9a3f';
        ctx.lineWidth = Math.max(1.5, 2 * s);
        ctx.beginPath();
        ctx.moveTo(plot.x * s, (plot.y + 20) * s);
        ctx.lineTo((plot.x - 8) * s, (plot.y - 2) * s);
        ctx.moveTo(plot.x * s, (plot.y + 20) * s);
        ctx.lineTo((plot.x + 8) * s, (plot.y - 2) * s);
        ctx.stroke();
      }
      if (plot.crop !== null) drawCrop(plot, CROPS[plot.crop]);
      // Wet sheen and the growth ring of a growing crop.
      if (plot.moisture > 0) {
        ctx.fillStyle = 'rgba(120, 180, 255, 0.25)';
        ctx.beginPath();
        ctx.roundRect(px + 4 * s, py + 4 * s, size - 8 * s, (size - 8 * s) * (plot.moisture / 9), 8 * s);
        ctx.fill();
      }
      if (plot.crop !== null && plot.stage < CROPS[plot.crop].stages) {
        const frac = (plot.stage + plot.progress / CROPS[plot.crop].stageTime) / CROPS[plot.crop].stages;
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = Math.max(2, 3 * s);
        ctx.beginPath();
        ctx.arc(plot.x * s, plot.y * s, (BEDS.plot / 2 - 6) * s, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
        ctx.stroke();
      }
      // A ready crop sparkles.
      if (plot.crop !== null && plot.stage >= CROPS[plot.crop].stages) {
        const tw = 0.5 + 0.5 * Math.sin(state.time * 5 + plot.x);
        ctx.fillStyle = `rgba(255, 242, 168, ${0.5 + tw * 0.5})`;
        ctx.font = `${Math.round(16 * s)}px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✦', (plot.x + 30) * s, (plot.y - 30) * s);
      }
    }
  }

  function drawGardener(state) {
    const s = scale();
    const g = state.gardener;
    const x = g.x * s;
    const y = g.y * s;
    const bob = g.moving ? Math.sin(state.time * 12) * 2 * s : 0;
    ctx.save();
    ctx.translate(x, y + bob);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(0, GARDENER.height / 2 * s, 22 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body: green apron over a cream shirt.
    ctx.fillStyle = '#f5ead0';
    ctx.beginPath();
    ctx.roundRect(-13 * s, -8 * s, 26 * s, 26 * s, 8 * s);
    ctx.fill();
    ctx.fillStyle = '#4c9a3f';
    ctx.beginPath();
    ctx.roundRect(-11 * s, 2 * s, 22 * s, 16 * s, 6 * s);
    ctx.fill();
    // Head and straw hat.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(0, -16 * s, 11 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath();
    ctx.ellipse(0, -22 * s, 19 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -24 * s, 9 * s, Math.PI, 0);
    ctx.fill();
    // The watering can, always in hand, tilted while pouring.
    const tilt = g.watering > 0 ? -0.5 : -0.15;
    ctx.save();
    ctx.translate(g.dir * 16 * s, 2 * s);
    ctx.rotate(g.dir * tilt);
    ctx.fillStyle = '#7d8a99';
    ctx.beginPath();
    ctx.roundRect(-9 * s, -8 * s, 18 * s, 16 * s, 4 * s);
    ctx.fill();
    ctx.strokeStyle = '#5a6673';
    ctx.lineWidth = Math.max(1.5, 2 * s);
    ctx.beginPath();
    ctx.moveTo(g.dir * 9 * s, -4 * s);
    ctx.lineTo(g.dir * 20 * s, 2 * s);
    ctx.stroke();
    ctx.fillStyle = '#5a6673';
    ctx.beginPath();
    ctx.arc(g.dir * 21 * s, 3 * s, 3 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Water drops while pouring.
    if (g.watering > 0) {
      ctx.fillStyle = '#7ec8ff';
      for (let i = 0; i < 4; i++) {
        const dy = ((state.time * 90 + i * 14) % 34) * s;
        ctx.beginPath();
        ctx.arc(g.dir * (34 + i * 3) * s, (10 + dy) * s, 2.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawHud(state, world) {
    const w = canvas.width;
    const h = canvas.height;
    const s = scale();
    // Top bar: coins left, season calendar centre, day right.
    ctx.fillStyle = PALETTE.hud;
    ctx.fillRect(0, 0, w, 52 * s);
    // A gold coin disc, then the balance.
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(36 * s, 27 * s, 10 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b8860b';
    ctx.font = `${800} ${Math.round(13 * s)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('C', 36 * s, 28 * s);
    text(`${state.coins}`, 54 * s, 27 * s, 24, '#ffd23f', 'left', '800');
    const seasonIdx = world.seasonIndex();
    const season = SEASONS[seasonIdx];
    const dayIn = world.seasonDay();
    // The calendar: four season blocks, seven day dots each.
    const calW = 420 * s;
    const calX = (w - calW) / 2;
    const blockW = calW / SEASON_COUNT;
    for (let i = 0; i < SEASON_COUNT; i++) {
      const bx = calX + i * blockW;
      const isCurrent = i === seasonIdx;
      ctx.fillStyle = isCurrent ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.roundRect(bx + 2 * s, 8 * s, blockW - 4 * s, 36 * s, 8 * s);
      ctx.fill();
      text(SEASONS[i].name.slice(0, 3), bx + blockW / 2, 17 * s, 11, isCurrent ? '#ffffff' : 'rgba(255,255,255,0.55)', 'center', '700');
      for (let d = 0; d < DAYS_PER_SEASON; d++) {
        const dx = bx + blockW / 2 + (d - 3) * 12 * s;
        const filled = i < seasonIdx || (i === seasonIdx && d < dayIn);
        const isToday = isCurrent && d === dayIn - 1;
        ctx.fillStyle = isToday ? '#ffd23f' : filled ? '#ffffff' : 'rgba(255,255,255,0.3)';
        ctx.beginPath();
        ctx.arc(dx, 33 * s, (isToday ? 5 : 3.5) * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    text(`Day ${Math.min(state.day, TOTAL_DAYS)} / 28 · ${season.name}`, w - 24 * s, 27 * s, 20, '#ffffff', 'right', '700');

    // Bottom shelf: seed inventory (keys 1/2/3) and the harvest basket.
    const shelfY = h - 62 * s;
    ctx.fillStyle = PALETTE.hud;
    ctx.fillRect(0, shelfY, w, 62 * s);
    let x = 24 * s;
    text('SEEDS', x, shelfY + 16 * s, 13, 'rgba(255,255,255,0.6)', 'left', '700');
    for (const key of CROP_ORDER) {
      const crop = CROPS[key];
      const cardW = 150 * s;
      const selected = state.selected === key;
      ctx.fillStyle = selected ? 'rgba(255,210,63,0.9)' : 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.roundRect(x, shelfY + 24 * s, cardW, 30 * s, 8 * s);
      ctx.fill();
      ctx.fillStyle = selected ? '#2e2a1e' : '#ffffff';
      ctx.font = `${700} ${Math.round(15 * s)}px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${crop.key} ${crop.name} ×${state.seeds[key]}`, x + 10 * s, shelfY + 39 * s);
      x += cardW + 10 * s;
    }
    // Harvest basket.
    const hx = w - 24 * s;
    text('HARVEST', hx, shelfY + 16 * s, 13, 'rgba(255,255,255,0.6)', 'right', '700');
    let hw = hx;
    for (const key of CROP_ORDER) {
      const label = `${CROPS[key].name} ×${state.harvest[key]}`;
      text(label, hw, shelfY + 39 * s, 15, '#ffffff', 'right', '700');
      hw -= ctx.measureText(label).width + 18 * s;
    }
    // The day's remaining time, a thin line under the top bar.
    const frac = state.dayTimer / 12;
    ctx.fillStyle = 'rgba(255,210,63,0.9)';
    ctx.fillRect(0, 52 * s, w * frac, 4 * s);
    // Season-change banner.
    if (state.bannerTime > 0) {
      ctx.globalAlpha = Math.min(1, state.bannerTime);
      text(state.banner, w / 2, 110 * s, 30, '#ffffff', 'center', '800');
      ctx.globalAlpha = 1;
    }
  }

  function panel(title, lines, hint) {
    const w = canvas.width;
    const h = canvas.height;
    const s = scale();
    ctx.fillStyle = 'rgba(20, 28, 16, 0.55)';
    ctx.fillRect(0, 0, w, h);
    const pw = 660 * s;
    const ph = (150 + lines.length * 44) * s;
    const px = (w - pw) / 2;
    const py = (h - ph) / 2;
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 18 * s);
    ctx.fill();
    ctx.strokeStyle = 'rgba(76, 154, 63, 0.7)';
    ctx.lineWidth = Math.max(1.5, 2 * s);
    ctx.stroke();
    text(title, w / 2, py + 52 * s, 38, '#4c9a3f', 'center', '800');
    lines.forEach((line, i) => {
      text(line, w / 2, py + (112 + i * 44) * s, 22, PALETTE.text, 'center', '500');
    });
    if (hint) text(hint, w / 2, py + ph - 34 * s, 19, PALETTE.muted, 'center', '600');
  }

  function draw(state, screen, world, best) {
    const season = SEASONS[world.seasonIndex()];
    drawSky(season, state.time);
    if (screen === SCREEN_TITLE) {
      drawButterflies(state);
      drawPlots(state, world);
      drawGardener(state);
      // A cream card behind the title, so the words read over the beds.
      const s = scale();
      const pw = 940 * s;
      const ph = 220 * s;
      const px = (canvas.width - pw) / 2;
      const py = 64 * s;
      ctx.fillStyle = 'rgba(253, 248, 231, 0.94)';
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 18 * s);
      ctx.fill();
      ctx.strokeStyle = 'rgba(76, 154, 63, 0.7)';
      ctx.lineWidth = Math.max(1.5, 2 * s);
      ctx.stroke();
      text('MOONPETAL GARDEN', canvas.width / 2, py + 52 * s, 54, '#2e5d23', 'center', '800');
      text('Plant, water and harvest through four seasons — and mind what each season rewards.', canvas.width / 2, py + 104 * s, 21, PALETTE.text, 'center', '500');
      text('Move with Arrow keys or WASD  •  Space plants, waters and harvests  •  1/2/3 picks a seed  •  B buys seeds', canvas.width / 2, py + 140 * s, 18, PALETTE.muted, 'center', '600');
      text('Space to start  •  P to pause', canvas.width / 2, py + 172 * s, 19, PALETTE.muted, 'center', '600');
      if (best > 0) text(`Best harvest: ${best} coins`, canvas.width / 2, py + 204 * s, 20, '#e8a91c', 'center', '700');
      return;
    }
    drawButterflies(state);
    drawPlots(state, world);
    drawGardener(state);
    drawHud(state, world);
    if (screen === SCREEN_PAUSED) {
      panel('PAUSED', ['The garden waits. The soil stays wet.'], 'Press P or Space to keep gardening');
    } else if (screen === SCREEN_OVER) {
      const parts = CROP_ORDER.map((k) => `${CROPS[k].name} ×${state.harvest[k]}`).join('  ·  ');
      panel("SEASON'S END", [
        `Final coins: ${state.coins}`,
        `Harvested: ${state.totalHarvest} crops`,
        parts,
        `Best harvest: ${best} coins`,
      ], 'Press Space to plant a new year');
    }
  }

  return { draw };
}
