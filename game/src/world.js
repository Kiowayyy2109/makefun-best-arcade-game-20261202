// VOIDFORGE ARENA — the game's rules and state, with no drawing and no browser in it:
// the forge-ship, its cannon, the husks that hunt it, particles, pickups and waves.
// step() advances one fixed step and returns what happened as bit flags, so the caller
// can react (sound, announcements) without the world knowing about screens. All pools
// are allocated once in createWorld; nothing allocates per frame except score popups.
import { BULLET, ENEMY, FIELD, LIVES, PICKUP, PLAYER, POOL, WAVE } from './config.js';

export const KIND_DART = 'dart';
export const KIND_WEAVER = 'weaver';
export const KIND_SPLITTER = 'splitter';
export const KIND_MITE = 'mite';
export const KIND_BULWARK = 'bulwark';

export const EVENT_HIT = 1;
export const EVENT_KILL = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE = 8;
export const EVENT_PICKUP = 16;
export const EVENT_DASH = 32;

const TAU = Math.PI * 2;

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function createWorld(random) {
  const player = {
    x: FIELD.width / 2, y: FIELD.height / 2, vx: 0, vy: 0, angle: -Math.PI / 2,
    radius: PLAYER.radius, dashTime: 0, dashCooldown: 0, invulnerable: 0, fireTimer: 0,
  };
  const enemies = [];
  for (let i = 0; i < POOL.enemies; i += 1) {
    enemies.push({ active: false, kind: KIND_DART, x: 0, y: 0, vx: 0, vy: 0, hp: 1, radius: 10, angle: 0, spin: 0, t: 0, phase: 0 });
  }
  const bullets = [];
  for (let i = 0; i < POOL.bullets; i += 1) bullets.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0 });
  const particles = [];
  for (let i = 0; i < POOL.particles; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 2, color: '#ffffff' });
  }
  const pickups = [];
  for (let i = 0; i < POOL.pickups; i += 1) pickups.push({ active: false, kind: 'star', x: 0, y: 0, life: 0, t: 0 });
  const floaters = [];
  for (let i = 0; i < POOL.floaters; i += 1) floaters.push({ active: false, x: 0, y: 0, life: 0, text: '' });

  const state = {
    player, enemies, bullets, particles, pickups, floaters,
    score: 0, lives: LIVES, wave: 0, elapsed: 0, kills: 0,
    phase: 'intermission', phaseTimer: 1.4, spawnLeft: 0, spawnTimer: 0, shake: 0,
  };

  function freeOf(pool) {
    for (let i = 0; i < pool.length; i += 1) if (!pool[i].active) return pool[i];
    return null;
  }

  function burst(x, y, color, count, speed, size) {
    for (let i = 0; i < count; i += 1) {
      const p = freeOf(particles);
      if (p === null) return;
      const a = random() * TAU;
      const s = speed * (0.25 + random() * 0.75);
      p.active = true;
      p.x = x; p.y = y;
      p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s;
      p.maxLife = 0.35 + random() * 0.45;
      p.life = p.maxLife;
      p.size = size * (0.6 + random() * 0.8);
      p.color = color;
    }
  }

  function floater(x, y, text) {
    const f = freeOf(floaters);
    if (f === null) return;
    f.active = true;
    f.x = x; f.y = y;
    f.life = 0.9;
    f.text = text;
  }

  function spawnEnemy(kind, x, y) {
    const e = freeOf(enemies);
    if (e === null) return null;
    const spec = ENEMY[kind];
    e.active = true;
    e.kind = kind;
    e.x = x; e.y = y;
    e.vx = 0; e.vy = 0;
    e.hp = spec.hp;
    e.radius = spec.radius;
    e.angle = random() * TAU;
    e.spin = (random() - 0.5) * 2.4;
    e.t = 0;
    e.phase = random() * TAU;
    return e;
  }

  /** A point on a random arena edge, kept well away from the ship so nothing spawns on top of it. */
  function edgePoint() {
    for (let tries = 0; tries < 8; tries += 1) {
      const side = Math.floor(random() * 4);
      let x = 0;
      let y = 0;
      if (side === 0) { x = random() * FIELD.width; y = 26; }
      else if (side === 1) { x = random() * FIELD.width; y = FIELD.height - 26; }
      else if (side === 2) { x = 26; y = random() * FIELD.height; }
      else { x = FIELD.width - 26; y = random() * FIELD.height; }
      if (dist2(x, y, player.x, player.y) > 300 * 300) return { x, y };
    }
    return { x: 26, y: 26 };
  }

  /** The wave's mix: darts always, weavers from wave 2, splitters from 3, a bulwark every 4th. */
  function waveKind(index, wave) {
    if (wave % WAVE.bulwarkEvery === 0 && index === 0) return KIND_BULWARK;
    const roll = random();
    if (wave >= 3 && roll < 0.2) return KIND_SPLITTER;
    if (wave >= 2 && roll < 0.48) return KIND_WEAVER;
    return KIND_DART;
  }

  function startWave() {
    state.wave += 1;
    state.spawnLeft = WAVE.baseCount + (state.wave - 1) * WAVE.perWave;
    state.spawnTimer = 0;
    state.phase = 'combat';
  }

  function reset() {
    player.x = FIELD.width / 2;
    player.y = FIELD.height / 2;
    player.vx = 0; player.vy = 0;
    player.angle = -Math.PI / 2;
    player.dashTime = 0; player.dashCooldown = 0;
    player.invulnerable = 0; player.fireTimer = 0;
    for (const pool of [enemies, bullets, particles, pickups, floaters]) {
      for (const item of pool) item.active = false;
    }
    state.score = 0;
    state.lives = LIVES;
    state.wave = 0;
    state.elapsed = 0;
    state.kills = 0;
    state.phase = 'intermission';
    state.phaseTimer = 1.4;
    state.spawnLeft = 0;
    state.spawnTimer = 0;
    state.shake = 0;
  }

  function killEnemy(e, events) {
    const spec = ENEMY[e.kind];
    state.score += spec.points;
    state.kills += 1;
    floater(e.x, e.y - e.radius - 6, `+${spec.points}`);
    burst(e.x, e.y, e.kind === KIND_BULWARK ? '#ff3d5e' : '#9be7ff', e.kind === KIND_BULWARK ? 26 : 12, 260, 3);
    if (e.kind === KIND_BULWARK) state.shake = Math.max(state.shake, 7);
    if (e.kind === KIND_SPLITTER) {
      for (let i = 0; i < 2; i += 1) {
        const mite = spawnEnemy(KIND_MITE, e.x + (i === 0 ? -14 : 14), e.y + (i === 0 ? -10 : 10));
        if (mite !== null) {
          mite.vx = (i === 0 ? -1 : 1) * 120;
          mite.vy = (i === 0 ? -1 : 1) * 90;
        }
      }
    }
    const roll = random();
    if (roll < PICKUP.heartChance && state.lives < LIVES + 2) dropPickup('heart', e.x, e.y);
    else if (roll < PICKUP.heartChance + PICKUP.starChance) dropPickup('star', e.x, e.y);
    e.active = false;
    return events | EVENT_KILL;
  }

  function dropPickup(kind, x, y) {
    const p = freeOf(pickups);
    if (p === null) return;
    p.active = true;
    p.kind = kind;
    p.x = x; p.y = y;
    p.life = PICKUP.life;
    p.t = random() * TAU;
  }

  function stepPlayer(dt, input, events) {
    let mx = input.mx;
    let my = input.my;
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }

    if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    if (input.dash && player.dashCooldown === 0 && player.dashTime === 0) {
      let dx = mx;
      let dy = my;
      if (dx === 0 && dy === 0) { dx = Math.cos(player.angle); dy = Math.sin(player.angle); }
      const dl = Math.hypot(dx, dy) || 1;
      player.dashTime = PLAYER.dashTime;
      player.dashCooldown = PLAYER.dashCooldown;
      player.vx = (dx / dl) * PLAYER.dashSpeed;
      player.vy = (dy / dl) * PLAYER.dashSpeed;
      burst(player.x, player.y, '#57f7ff', 8, 140, 2.5);
      events |= EVENT_DASH;
    }

    if (player.dashTime > 0) {
      player.dashTime = Math.max(0, player.dashTime - dt);
    } else {
      player.vx = mx * PLAYER.speed;
      player.vy = my * PLAYER.speed;
    }
    player.x = Math.min(FIELD.width - player.radius, Math.max(player.radius, player.x + player.vx * dt));
    player.y = Math.min(FIELD.height - player.radius, Math.max(player.radius, player.y + player.vy * dt));
    player.angle = Math.atan2(input.aimY - player.y, input.aimX - player.x);

    if (player.fireTimer > 0) player.fireTimer = Math.max(0, player.fireTimer - dt);
    if (input.fire && player.fireTimer === 0) {
      const b = freeOf(bullets);
      if (b !== null) {
        b.active = true;
        b.x = player.x + Math.cos(player.angle) * (player.radius + 6);
        b.y = player.y + Math.sin(player.angle) * (player.radius + 6);
        b.vx = Math.cos(player.angle) * PLAYER.bulletSpeed;
        b.vy = Math.sin(player.angle) * PLAYER.bulletSpeed;
        b.life = BULLET.life;
      }
      player.fireTimer = PLAYER.fireInterval;
    }
    return events;
  }

  function stepEnemies(dt, harmless) {
    for (let i = 0; i < enemies.length; i += 1) {
      const e = enemies[i];
      if (!e.active) continue;
      e.t += dt;
      const spec = ENEMY[e.kind];
      let dx = player.x - e.x;
      let dy = player.y - e.y;
      if (harmless) {
        // Title-screen drift: husks wander the void, turning slowly, hunting nothing.
        dx = Math.cos(e.phase + e.t * 0.35) * 100;
        dy = Math.sin(e.phase + e.t * 0.35) * 100;
      }
      const d = Math.hypot(dx, dy) || 1;
      let vx = (dx / d) * spec.speed;
      let vy = (dy / d) * spec.speed;
      if (e.kind === KIND_WEAVER) {
        const sway = Math.sin(e.t * spec.swaySpeed + e.phase) * spec.sway * 40;
        vx += (-dy / d) * sway;
        vy += (dx / d) * sway;
      }
      if (e.kind === KIND_MITE) {
        vx += Math.cos(e.t * 9 + e.phase) * 34;
        vy += Math.sin(e.t * 9 + e.phase) * 34;
      }
      e.vx = vx;
      e.vy = vy;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.x = Math.min(FIELD.width - e.radius, Math.max(e.radius, e.x));
      e.y = Math.min(FIELD.height - e.radius, Math.max(e.radius, e.y));
      e.angle += e.spin * dt;
    }
  }

  /**
   * One fixed step. `input` is { mx, my, aimX, aimY, fire, dash }. With `harmless` set
   * (the title screen's backdrop) husks drift and nothing hunts, shoots or scores.
   */
  function step(dt, input, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);

    if (harmless) {
      let alive = 0;
      for (const e of enemies) if (e.active) alive += 1;
      if (alive < 7) {
        const p = edgePoint();
        spawnEnemy(random() < 0.5 ? KIND_DART : KIND_WEAVER, p.x, p.y);
      }
      stepEnemies(dt, true);
      stepParticles(dt);
      return events;
    }

    events = stepPlayer(dt, input, events);

    // Waves: spawn the wave's husks over time; a cleared wave earns a breath, then the next.
    if (state.phase === 'intermission') {
      state.phaseTimer -= dt;
      if (state.phaseTimer <= 0) {
        startWave();
        events |= EVENT_WAVE;
      }
    } else if (state.spawnLeft > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        const p = edgePoint();
        spawnEnemy(waveKind(state.spawnLeft, state.wave), p.x, p.y);
        state.spawnLeft -= 1;
        state.spawnTimer = WAVE.spawnGap;
      }
    } else {
      let alive = 0;
      for (const e of enemies) if (e.active) alive += 1;
      if (alive === 0) {
        state.phase = 'intermission';
        state.phaseTimer = WAVE.intermission;
      }
    }

    stepEnemies(dt, false);

    // Bullets fly, then meet husks.
    for (let i = 0; i < bullets.length; i += 1) {
      const b = bullets[i];
      if (!b.active) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20) {
        b.active = false;
        continue;
      }
      for (let j = 0; j < enemies.length; j += 1) {
        const e = enemies[j];
        if (!e.active) continue;
        const rr = e.radius + BULLET.radius;
        if (dist2(b.x, b.y, e.x, e.y) < rr * rr) {
          b.active = false;
          e.hp -= 1;
          burst(b.x, b.y, '#ffe45e', 3, 160, 2);
          if (e.hp <= 0) events = killEnemy(e, events);
          break;
        }
      }
    }

    // Husks that reach the ship tear a life out of it (and are destroyed doing so).
    if (state.lives > 0) {
      for (let i = 0; i < enemies.length; i += 1) {
        const e = enemies[i];
        if (!e.active) continue;
        const rr = e.radius + player.radius;
        if (dist2(e.x, e.y, player.x, player.y) < rr * rr) {
          burst(e.x, e.y, '#ff5d73', 14, 280, 3);
          e.active = false;
          if (player.invulnerable === 0 && player.dashTime === 0) {
            state.lives -= 1;
            player.invulnerable = PLAYER.invulnerable;
            state.shake = Math.max(state.shake, 10);
            events |= EVENT_HIT;
            if (state.lives === 0) {
              burst(player.x, player.y, '#57f7ff', 40, 340, 3.5);
              events |= EVENT_OVER;
            }
          }
        }
      }
    }

    // Pickups drift toward a nearby ship and are gathered on touch.
    for (let i = 0; i < pickups.length; i += 1) {
      const p = pickups[i];
      if (!p.active) continue;
      p.t += dt;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      const d2 = dist2(p.x, p.y, player.x, player.y);
      if (d2 < 130 * 130) {
        const d = Math.sqrt(d2) || 1;
        p.x += ((player.x - p.x) / d) * 190 * dt;
        p.y += ((player.y - p.y) / d) * 190 * dt;
      }
      const rr = PICKUP.radius + player.radius + 4;
      if (d2 < rr * rr) {
        p.active = false;
        if (p.kind === 'heart') {
          state.lives = Math.min(LIVES + 2, state.lives + 1);
          floater(p.x, p.y - 16, '+1 HULL');
        } else {
          state.score += PICKUP.starPoints;
          floater(p.x, p.y - 16, `+${PICKUP.starPoints}`);
        }
        burst(p.x, p.y, p.kind === 'heart' ? '#ff6b9d' : '#ffe45e', 8, 170, 2.5);
        events |= EVENT_PICKUP;
      }
    }

    stepParticles(dt);
    for (let i = 0; i < floaters.length; i += 1) {
      const f = floaters[i];
      if (!f.active) continue;
      f.life -= dt;
      f.y -= 34 * dt;
      if (f.life <= 0) f.active = false;
    }
    return events;
  }

  function stepParticles(dt) {
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
    }
  }

  reset();
  return { state, reset, step };
}
