// The world: one seeded clearing with a pond, pine stands, boulders, berry bushes and grass
// tufts, plus the structures the player builds (campfires, shelters) and the floating pickup
// texts. No drawing and no input here: step() advances timers and regrowth, the player and
// the wolves ask it where things are.
import { NODE, WORLD } from './config.js';
import { clamp, distanceSquared, range, rangeInt } from './random.js';

export const NODE_TREE = 'tree';
export const NODE_ROCK = 'rock';
export const NODE_BUSH = 'bush';
export const NODE_GRASS = 'grass';

function scatter(random, count, margin, avoid) {
  const points = [];
  let guard = 0;
  while (points.length < count && guard < count * 40) {
    guard += 1;
    const x = range(random, margin, WORLD.width - margin);
    const y = range(random, margin, WORLD.height - margin);
    let ok = true;
    for (const zone of avoid) {
      if (distanceSquared(x, y, zone.x, zone.y) < zone.r * zone.r) { ok = false; break; }
    }
    if (!ok) continue;
    for (const p of points) {
      if (distanceSquared(x, y, p.x, p.y) < 70 * 70) { ok = false; break; }
    }
    if (ok) points.push({ x, y });
  }
  return points;
}

export function createWorld(random) {
  const pond = { x: WORLD.width * 0.78, y: WORLD.height * 0.3, r: 150 };
  const clearing = { x: WORLD.width / 2, y: WORLD.height / 2, r: 260 };
  const avoid = [pond, clearing];

  const nodes = [];
  for (const p of scatter(random, 46, 90, [pond])) {
    nodes.push({ kind: NODE_TREE, x: p.x, y: p.y, hits: NODE.tree.hits, maxHits: NODE.tree.hits, regrow: 0, sway: random() * Math.PI * 2 });
  }
  for (const p of scatter(random, 22, 90, [pond])) {
    nodes.push({ kind: NODE_ROCK, x: p.x, y: p.y, hits: NODE.rock.hits, maxHits: NODE.rock.hits, regrow: 0, sway: 0 });
  }
  for (const p of scatter(random, 18, 90, [pond])) {
    nodes.push({ kind: NODE_BUSH, x: p.x, y: p.y, hits: NODE.bush.hits, maxHits: NODE.bush.hits, regrow: 0, sway: random() * Math.PI * 2 });
  }
  for (const p of scatter(random, 26, 90, [pond])) {
    nodes.push({ kind: NODE_GRASS, x: p.x, y: p.y, hits: NODE.grass.hits, maxHits: NODE.grass.hits, regrow: 0, sway: random() * Math.PI * 2 });
  }

  const state = {
    nodes,
    pond,
    clearing,
    structures: [],
    floaters: [],
    gathered: { wood: 0, stone: 0, fiber: 0, berry: 0 },
    crafted: { campfire: 0, torch: 0, spear: 0, meal: 0, shelter: 0 },
    wolfKills: 0,
    elapsed: 0,
  };

  function reset() {
    for (const node of nodes) {
      node.hits = node.maxHits;
      node.regrow = 0;
    }
    state.structures.length = 0;
    state.floaters.length = 0;
    state.gathered = { wood: 0, stone: 0, fiber: 0, berry: 0 };
    state.crafted = { campfire: 0, torch: 0, spear: 0, meal: 0, shelter: 0 };
    state.wolfKills = 0;
    state.elapsed = 0;
  }

  function step(dt) {
    state.elapsed += dt;
    for (const node of nodes) {
      if (node.hits <= 0) {
        node.regrow -= dt;
        if (node.regrow <= 0) node.hits = node.maxHits;
      }
    }
    for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
      const f = state.floaters[i];
      f.life -= dt;
      f.y -= 34 * dt;
      if (f.life <= 0) state.floaters.splice(i, 1);
    }
  }

  function addFloater(x, y, text, color) {
    state.floaters.push({ x, y, text, color, life: 1.4 });
  }

  /** Nearest living node of any kind within range of (x, y), or null. */
  function nearestNode(x, y, rangePx) {
    let best = null;
    let bestD = rangePx * rangePx;
    for (const node of state.nodes) {
      if (node.hits <= 0) continue;
      const d = distanceSquared(x, y, node.x, node.y);
      if (d < bestD) { bestD = d; best = node; }
    }
    return best;
  }

  /**
   * One gather hit on a node. Returns the yield {item, count} or null when the node is spent.
   * The caller (player) owns the timing; this only owns the node's state.
   */
  function hitNode(node) {
    if (!node || node.hits <= 0) return null;
    node.hits -= 1;
    let yieldItem = null;
    if (node.kind === NODE_TREE) yieldItem = { item: 'wood', count: NODE.tree.yieldWood };
    else if (node.kind === NODE_ROCK) yieldItem = { item: 'stone', count: NODE.rock.yieldStone };
    else if (node.kind === NODE_BUSH) yieldItem = { item: 'berry', count: NODE.bush.yieldBerry };
    else yieldItem = { item: 'fiber', count: NODE.grass.yieldFiber };
    if (node.hits <= 0) {
      node.regrow = node.kind === NODE_TREE ? NODE.tree.regrow
        : node.kind === NODE_ROCK ? NODE.rock.regrow
        : node.kind === NODE_BUSH ? NODE.bush.regrow : NODE.grass.regrow;
    }
    state.gathered[yieldItem.item] += yieldItem.count;
    return yieldItem;
  }

  function addStructure(kind, x, y) {
    const s = { kind, x: clamp(x, 60, WORLD.width - 60), y: clamp(y, 60, WORLD.height - 60), lit: kind === 'campfire', flicker: 0 };
    state.structures.push(s);
    return s;
  }

  function nearestFire(x, y, rangePx) {
    let best = null;
    let bestD = rangePx * rangePx;
    for (const s of state.structures) {
      if (s.kind !== 'campfire') continue;
      const d = distanceSquared(x, y, s.x, s.y);
      if (d < bestD) { bestD = d; best = s; }
    }
    return best;
  }

  function nearestShelter(x, y, rangePx) {
    for (const s of state.structures) {
      if (s.kind !== 'shelter' && distanceSquared(x, y, s.x, s.y) < rangePx * rangePx) return s;
    }
    return null;
  }

  return { state, reset, step, addFloater, nearestNode, hitNode, addStructure, nearestFire, nearestShelter };
}
