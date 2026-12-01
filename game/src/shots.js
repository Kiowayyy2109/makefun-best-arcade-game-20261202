// VOIDFORGE ARENA — the screenshot scenes behind ?shot=start|play|end. Each one plays
// the real rules forward from a fresh world for a fixed number of steps, steered by an
// autopilot, so the frame is what a short game really looks like and the same seed
// always gives the same frame.
//
// The play scene's pilot is a competent gunner: it aims with a little lead at the
// nearest husk, keeps its distance from everything hunting it, dashes out of corners
// and picks up what falls. The end scene's pilot flies the same way for half a minute,
// then its controls fail — as a beaten player's do — and the husks finish the ship.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_GOOD_SECONDS = 30;
const END_LIMIT_SECONDS = 300;
const IDLE = { mx: 0, my: 0, aimX: 0, aimY: 0, fire: false, dash: false };

function nearestEnemy(state) {
  const p = state.player;
  let best = null;
  let bestD = Infinity;
  for (const e of state.enemies) {
    if (!e.active) continue;
    const d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
    if (d < bestD) { bestD = d; best = e; }
  }
  return { enemy: best, dist: Math.sqrt(bestD) };
}

/** One autopilot input for this step. `skilled` false flies the end scene's failing pilot. */
function pilotInput(state, skilled, elapsed) {
  const p = state.player;
  const { enemy, dist } = nearestEnemy(state);

  // Aim: at the nearest husk, led by its flight time; the failing pilot's aim wanders.
  let aimX = p.x;
  let aimY = p.y - 100;
  if (enemy !== null) {
    const lead = Math.min(0.45, dist / PLAYER.bulletSpeed);
    aimX = enemy.x + enemy.vx * lead;
    aimY = enemy.y + enemy.vy * lead;
    if (!skilled) {
      const wander = 60 + elapsed * 2;
      aimX += Math.sin(elapsed * 1.7) * wander;
      aimY += Math.cos(elapsed * 1.3) * wander;
    }
  }

  // Movement: flee everything close (weighted by closeness), drift to the centre,
  // and lean toward a nearby pickup when nothing is about to bite.
  let mx = (FIELD.width / 2 - p.x) * 0.0016;
  let my = (FIELD.height / 2 - p.y) * 0.0016;
  let danger = 0;
  for (const e of state.enemies) {
    if (!e.active) continue;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 230) {
      const w = (230 - d) / 230;
      mx += (dx / d) * w * 2.4;
      my += (dy / d) * w * 2.4;
      if (d > danger) danger = d;
      if (d < 120) danger = 121; // something is very close: the dash check below reads this
    }
  }
  if (skilled) {
    for (const pk of state.pickups) {
      if (!pk.active) continue;
      const d = Math.hypot(pk.x - p.x, pk.y - p.y);
      if (d < 320) {
        mx += ((pk.x - p.x) / (d || 1)) * 0.8;
        my += ((pk.y - p.y) / (d || 1)) * 0.8;
      }
    }
  }
  const len = Math.hypot(mx, my);
  if (len > 1) { mx /= len; my /= len; }

  return {
    mx,
    my,
    aimX,
    aimY,
    fire: enemy !== null && dist < 640,
    dash: skilled && danger > 120 && p.dashCooldown === 0,
  };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, IDLE, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
      const input = pilotInput(world.state, true, i * STEP);
      if (world.step(STEP, input, false) & EVENT_OVER) break;
    }
    // The fixed run can land in the breath between waves — an empty arena undersells
    // the game. Keep flying until the frame is mid-fight: husks on screen and the
    // cannon lit (a few more seconds at most; the wave inbound timer bounds it).
    let extra = 0;
    const extraLimit = 15 / STEP;
    while (extra < extraLimit && world.state.lives > 0) {
      let foes = 0;
      for (const e of world.state.enemies) if (e.active) foes += 1;
      let shots = 0;
      for (const b of world.state.bullets) if (b.active) shots += 1;
      if (foes >= 5 && shots >= 3) break;
      const input = pilotInput(world.state, true, PLAY_SECONDS + extra * STEP);
      if (world.step(STEP, input, false) & EVENT_OVER) break;
      extra += 1;
    }
    const over = world.state.lives === 0;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  // end: fly well for a while, then fail, and let the husks finish it.
  let steps = 0;
  const limit = END_LIMIT_SECONDS / STEP;
  while (steps < limit) {
    const t = steps * STEP;
    const input = t < END_GOOD_SECONDS ? pilotInput(world.state, true, t) : IDLE;
    if (world.step(STEP, input, false) & EVENT_OVER) break;
    steps += 1;
  }
  return { screen: SCREEN_OVER, best: world.state.score };
}
