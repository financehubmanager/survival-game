// The creatures: grey wolves that hunt at night, an alpha that leads the pack from Day 3,
// and deer that graze by day and flee. Wolves fear firelight and are driven off by a spear;
// a wolf that reaches the player bites, then backs off to circle again. Pure rules, no drawing.
import { DEER, WOLF, WORLD } from './config.js';
import { clamp, distanceSquared, range } from './random.js';

export function createCreatures(random, mode) {
  const wolves = [];
  for (let i = 0; i < 12; i += 1) {
    wolves.push({ active: false, alpha: false, x: 0, y: 0, hp: WOLF.health, cooldown: 0, angle: 0, circle: 0, flash: 0 });
  }
  const deer = [];
  for (let i = 0; i < 4; i += 1) {
    deer.push({ x: 0, y: 0, angle: random() * Math.PI * 2, graze: random() * 4 });
  }

  const state = { wolves, deer, spawnTimer: 4, deerTimer: 0 };

  function reset() {
    for (const w of wolves) { w.active = false; w.hp = WOLF.health; w.cooldown = 0; w.flash = 0; }
    for (const d of deer) {
      d.x = range(random, 300, WORLD.width - 300);
      d.y = range(random, 300, WORLD.height - 300);
      d.angle = random() * Math.PI * 2;
      d.graze = random() * 4;
    }
    state.spawnTimer = 4;
  }

  function spawnWolf(alpha, nearX, nearY) {
    for (const w of wolves) {
      if (w.active) continue;
      const angle = random() * Math.PI * 2;
      const dist = 420 + random() * 260;
      w.active = true;
      w.alpha = alpha;
      w.x = clamp(nearX + Math.cos(angle) * dist, 40, WORLD.width - 40);
      w.y = clamp(nearY + Math.sin(angle) * dist, 40, WORLD.height - 40);
      w.hp = alpha ? WOLF.alphaHealth : WOLF.health;
      w.cooldown = 0;
      w.flash = 0;
      w.circle = random() * Math.PI * 2;
      return w;
    }
    return null;
  }

  function activeWolves() {
    let n = 0;
    for (const w of wolves) if (w.active) n += 1;
    return n;
  }

  /**
   * One fixed step. `player` is the player state, `world` the world (for fire fear),
   * `day` the current day number, `night` whether wolves hunt. Returns bit flags the
   * caller turns into a bite: EVENT_BITE is defined here for the loop.
   */
  function step(dt, player, world, day, night) {
    let bitten = 0;
    // Spawn pressure: at night a wolf joins the hunt every few seconds, up to the pack cap.
    state.spawnTimer -= dt;
    const cap = Math.min(WOLF.maxPack, 2 + Math.floor(day * 1.2)) * mode.wolves;
    if (night && state.spawnTimer <= 0 && activeWolves() < cap) {
      const alpha = day >= 3 && !wolves.some((w) => w.active && w.alpha) && random() < 0.3;
      spawnWolf(alpha, player.x, player.y);
      state.spawnTimer = 5 + random() * 4;
    }
    // By day the pack melts away.
    if (!night) {
      for (const w of wolves) {
        if (!w.active) continue;
        w.circle += dt;
        w.x += Math.cos(w.circle) * 40 * dt;
        w.y += Math.sin(w.circle) * 40 * dt;
        if (Math.random() < 0.002) w.active = false;
      }
    }
    for (const w of wolves) {
      if (!w.active) continue;
      if (w.cooldown > 0) w.cooldown -= dt;
      if (w.flash > 0) w.flash -= dt;
      const dx = player.x - w.x;
      const dy = player.y - w.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const fire = world.nearestFire(w.x, w.y, WOLF.fireFear);
      const speed = (w.alpha ? WOLF.alphaSpeed : WOLF.speed) * (night ? 1 : 0.55);
      if (fire) {
        // Firelight drives the pack back: circle the fire at its edge, never through it.
        w.circle += dt * 0.9;
        const fx = fire.x + Math.cos(w.circle) * (WOLF.fireFear + 30);
        const fy = fire.y + Math.sin(w.circle) * (WOLF.fireFear + 30);
        w.x += (fx - w.x) * Math.min(1, dt * 1.2);
        w.y += (fy - w.y) * Math.min(1, dt * 1.2);
        continue;
      }
      if (dist < WOLF.attackRange && w.cooldown <= 0) {
        w.cooldown = WOLF.attackCooldown;
        bitten += 1;
      } else if (dist > WOLF.attackRange + 6) {
        w.x += (dx / dist) * speed * dt;
        w.y += (dy / dist) * speed * dt;
      }
      w.angle = Math.atan2(dy, dx);
    }
    // Deer graze and flee.
    for (const d of deer) {
      d.graze -= dt;
      const pdx = player.x - d.x;
      const pdy = player.y - d.y;
      const pd = Math.sqrt(pdx * pdx + pdy * pdy) || 1;
      if (pd < DEER.fleeRange) {
        d.x -= (pdx / pd) * DEER.speed * dt;
        d.y -= (pdy / pd) * DEER.speed * dt;
        d.angle = Math.atan2(-pdy, -pdx);
        d.graze = 1;
      } else if (d.graze <= 0) {
        d.angle += (random() - 0.5) * 1.6;
        d.x += Math.cos(d.angle) * 26 * dt;
        d.y += Math.sin(d.angle) * 26 * dt;
        if (random() < 0.01) d.graze = 2 + random() * 4;
      }
      d.x = clamp(d.x, 30, WORLD.width - 30);
      d.y = clamp(d.y, 30, WORLD.height - 30);
    }
    return bitten;
  }

  /**
   * A spear (or hand) swing at (x, y) in an arc facing `face`. A spear hit is 1 damage,
   * a bare hand only startles (0 damage, the wolf backs off). Returns kills.
   */
  function strike(x, y, rangePx, arc, face, armed) {
    let kills = 0;
    for (const w of wolves) {
      if (!w.active) continue;
      const dx = w.x - x;
      const dy = w.y - y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > rangePx + WOLF.radius) continue;
      const angle = Math.atan2(dy, dx);
      const facing = face > 0 ? 0 : Math.PI;
      let diff = Math.abs(angle - facing);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff > arc) continue;
      if (armed) {
        w.hp -= 1;
        w.flash = 0.25;
        if (w.hp <= 0) {
          w.active = false;
          kills += 1;
        }
      }
      // Either way the wolf is shoved back.
      w.x += (dx / (dist || 1)) * 60;
      w.y += (dy / (dist || 1)) * 60;
    }
    return kills;
  }

  reset();
  return { state, reset, step, strike, activeWolves, spawnWolf };
}

export const EVENT_BITE = 1;
