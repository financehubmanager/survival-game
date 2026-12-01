// The survivor: movement, gathering, attacking, eating and the three vitals (health, hunger,
// warmth). The world owns the nodes, the clock owns the time of day; the player only owns
// itself and asks the others what is near. step() returns bit flags for the loop to announce.
import { PLAYER, VITALS, WORLD } from './config.js';
import { clamp, distanceSquared } from './random.js';

export const EVENT_GATHER = 1;
export const EVENT_HIT = 2;
export const EVENT_DEAD = 4;
export const EVENT_CRAFT = 8;
export const EVENT_EAT = 16;
export const EVENT_KILL = 32;

export function createPlayer(mode) {
  const state = {
    x: WORLD.width / 2,
    y: WORLD.height / 2 + 40,
    vx: 0,
    vy: 0,
    face: 1,
    moving: false,
    health: VITALS.max,
    hunger: VITALS.max,
    warmth: VITALS.max,
    invulnerable: 0,
    gatherTarget: null,
    gatherProgress: 0,
    attackCooldown: 0,
    swing: 0,
    shake: 0,
    flash: 0,
    torchLit: false,
    inShelter: false,
    score: 0,
    kills: 0,
  };

  function reset() {
    state.x = WORLD.width / 2;
    state.y = WORLD.height / 2 + 40;
    state.vx = 0;
    state.vy = 0;
    state.face = 1;
    state.moving = false;
    state.health = VITALS.max;
    state.hunger = VITALS.max;
    state.warmth = VITALS.max;
    state.invulnerable = 0;
    state.gatherTarget = null;
    state.gatherProgress = 0;
    state.attackCooldown = 0;
    state.swing = 0;
    state.shake = 0;
    state.flash = 0;
    state.torchLit = false;
    state.inShelter = false;
    state.score = 0;
    state.kills = 0;
  }

  function hurt(amount) {
    if (state.invulnerable > 0) return false;
    state.health = Math.max(0, state.health - amount);
    state.invulnerable = PLAYER.invulnerable;
    state.flash = 0.35;
    state.shake = 0.5;
    return true;
  }

  /**
   * One fixed step. `move` is {x, y} normalised, `wantGather` holds E, `wantAttack` holds
   * Space. `env` carries what the world and clock say: { world, clock, inventory, wolves }.
   */
  function step(dt, move, wantGather, wantAttack, env) {
    let events = 0;
    const { world, clock, inventory } = env;
    const night = clock.isNight();
    const raining = clock.state.rain > 0.5;

    // --- movement ---
    const speed = PLAYER.speed;
    state.vx = move.x * speed;
    state.vy = move.y * speed;
    state.x = clamp(state.x + state.vx * dt, 24, WORLD.width - 24);
    state.y = clamp(state.y + state.vy * dt, 24, WORLD.height - 24);
    state.moving = move.x !== 0 || move.y !== 0;
    if (move.x !== 0) state.face = move.x > 0 ? 1 : -1;

    // --- vitals ---
    state.hunger = Math.max(0, state.hunger - VITALS.hungerDrain * mode.hunger * dt);
    let warmthDrain = night ? VITALS.warmthDrainNight : VITALS.warmthDrainDay;
    if (raining) warmthDrain += VITALS.warmthDrainRain;
    if (state.torchLit) warmthDrain *= 0.6;
    const fire = world.nearestFire(state.x, state.y, 170);
    if (fire) state.warmth = Math.min(VITALS.max, state.warmth + VITALS.fireWarmth * dt);
    else state.warmth = Math.max(0, state.warmth - warmthDrain * dt);
    const shelter = world.nearestShelter(state.x, state.y, 90);
    state.inShelter = shelter !== null;
    if (state.inShelter && state.warmth > 40) {
      state.health = Math.min(VITALS.max, state.health + VITALS.shelterRegen * dt);
      state.warmth = Math.min(VITALS.max, state.warmth + VITALS.fireWarmth * 0.4 * dt);
    }
    if (state.hunger <= 0) state.health = Math.max(0, state.health - VITALS.starveDamage * dt);
    if (state.warmth <= 0) state.health = Math.max(0, state.health - VITALS.freezeDamage * dt);
    if (state.invulnerable > 0) state.invulnerable = Math.max(0, state.invulnerable - dt);
    if (state.attackCooldown > 0) state.attackCooldown = Math.max(0, state.attackCooldown - dt);
    if (state.swing > 0) state.swing = Math.max(0, state.swing - dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);

    // --- gathering: hold E near a node, each full hold is one hit ---
    if (wantGather) {
      const node = state.gatherTarget && state.gatherTarget.hits > 0
        ? state.gatherTarget
        : world.nearestNode(state.x, state.y, PLAYER.gatherRange + 26);
      state.gatherTarget = node;
      if (node) {
        state.gatherProgress += dt / PLAYER.gatherTime;
        if (state.gatherProgress >= 1) {
          state.gatherProgress = 0;
          const got = world.hitNode(node);
          if (got) {
            inventory.add(got.item, got.count);
            world.addFloater(node.x, node.y - 30, `+${got.count} ${got.item}`, '#ffd23e');
            events |= EVENT_GATHER;
          }
        }
      } else {
        state.gatherProgress = 0;
      }
    } else {
      state.gatherTarget = null;
      state.gatherProgress = 0;
    }

    // --- attack: Space swings the spear (or a bare hand) in an arc ahead ---
    if (wantAttack && state.attackCooldown <= 0) {
      state.attackCooldown = PLAYER.attackCooldown;
      state.swing = 0.28;
      const kills = env.wolves.strike(state.x + state.face * 30, state.y, PLAYER.attackRange, PLAYER.attackArc, state.face, inventory.count('spear') > 0 ? 1 : 0);
      if (kills > 0) {
        state.score += kills * 25;
        state.kills += kills;
        events |= EVENT_KILL;
      }
    }

    if (state.health <= 0) events |= EVENT_DEAD;
    return events;
  }

  function eat(item, inventory) {
    if (item === 'berry' && inventory.take('berry', 1)) {
      state.hunger = Math.min(VITALS.max, state.hunger + 12);
      return true;
    }
    if (item === 'meal' && inventory.take('meal', 1)) {
      state.hunger = Math.min(VITALS.max, state.hunger + 35);
      state.health = Math.min(VITALS.max, state.health + 10);
      return true;
    }
    return false;
  }

  return { state, reset, step, hurt, eat };
}
