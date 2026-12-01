// The screenshot scenes behind ?shot=start|day|craft|night. Each one stages a real,
// reachable state of the game — the same state a player can reach by playing — then the
// renderer paints it twice. Fixed numbers, no randomness, so the same seed always gives
// the same frame. The cover (night) is the climax: Day 3, rain, the campfire lit, the
// pack circling the firelight, the checklist nearly done.
import { DAY_LENGTH } from './config.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function setTime(clock, day, time, weather) {
  clock.state.day = day;
  clock.state.time = time;
  clock.state.phase = time / DAY_LENGTH < 0.08 ? 'dawn'
    : time / DAY_LENGTH < 0.62 ? 'day'
    : time / DAY_LENGTH < 0.72 ? 'dusk' : 'night';
  if (weather) {
    clock.state.weather = weather;
    clock.state.rain = weather === 'rain' ? 1 : 0;
    clock.state.fog = weather === 'fog' ? 1 : 0;
  }
}

function stockInventory(inventory, items) {
  for (const [item, count] of Object.entries(items)) inventory.add(item, count);
}

function placeWolf(creatures, index, x, y, alpha) {
  const w = creatures.state.wolves[index];
  w.active = true;
  w.alpha = alpha;
  w.x = x;
  w.y = y;
  w.hp = alpha ? 3 : 2;
  w.cooldown = 0;
  w.flash = 0;
  w.angle = Math.atan2(800 - y, 1280 - x);
  w.circle = 0;
  return w;
}

export function stageShot(name, game) {
  const { world, clock, player, creatures, inventory } = game;
  world.reset();
  creatures.reset();
  player.reset();
  const fire = world.state.clearing;
  const px = fire.x;
  const py = fire.y + 40;

  if (name === 'start') {
    setTime(clock, 1, 6, 'clear');
    player.state.x = px;
    player.state.y = py;
    creatures.state.deer[0].x = px - 220;
    creatures.state.deer[0].y = py - 90;
    return { screen: SCREEN_TITLE, craftOpen: false, selectedRecipe: null, banner: null };
  }

  if (name === 'day') {
    setTime(clock, 1, 30, 'clear');
    // The tree nearest the home clearing, so the player works in the middle of the frame.
    let tree = null;
    let bestD = Infinity;
    for (const n of world.state.nodes) {
      if (n.kind !== 'tree' || n.hits <= 0) continue;
      const d = (n.x - fire.x) ** 2 + (n.y - fire.y) ** 2;
      if (d < bestD) { bestD = d; tree = n; }
    }
    player.state.x = tree.x + 44;
    player.state.y = tree.y + 30;
    player.state.gatherTarget = tree;
    player.state.gatherProgress = 0.6;
    stockInventory(inventory, { wood: 6, stone: 2, fiber: 4, berry: 3 });
    world.state.gathered.wood = 6;
    world.state.gathered.stone = 2;
    world.state.gathered.fiber = 4;
    world.state.gathered.berry = 3;
    creatures.state.deer[0].x = fire.x + 240;
    creatures.state.deer[0].y = fire.y - 140;
    creatures.state.deer[1].x = fire.x - 280;
    creatures.state.deer[1].y = fire.y + 120;
    return { screen: SCREEN_PLAY, craftOpen: false, selectedRecipe: null, banner: null };
  }

  if (name === 'craft') {
    setTime(clock, 1, 58, 'clear');
    world.addStructure('campfire', px, py - 60);
    world.state.crafted.campfire = 1;
    player.state.x = px;
    player.state.y = py + 30;
    player.state.torchLit = true;
    stockInventory(inventory, { wood: 4, stone: 1, fiber: 3, berry: 4, torch: 1 });
    world.state.gathered.wood = 9;
    world.state.gathered.stone = 4;
    world.state.gathered.fiber = 3;
    world.state.gathered.berry = 4;
    placeWolf(creatures, 0, px + 330, py - 160, false);
    return {
      screen: SCREEN_PLAY,
      craftOpen: true,
      selectedRecipe: 'spear',
      banner: { text: 'DUSK — LIGHT THE FIRE BEFORE DARK', danger: false },
    };
  }

  // Night: the cover. Day 3, rain, campfire blazing, shelter up, the pack at the fire's edge.
  setTime(clock, 3, 70, 'rain');
  world.addStructure('campfire', px, py - 60);
  world.addStructure('shelter', px - 150, py + 110);
  // Clear the ground around the fire so the pack reads: fell every node inside the
  // firelight circle (stumps stay, the circle stays open).
  for (const n of world.state.nodes) {
    if ((n.x - px) ** 2 + (n.y - (py - 60)) ** 2 < 280 * 280) {
      n.hits = 0;
      n.regrow = 9999;
    }
  }
  world.state.crafted.campfire = 1;
  world.state.crafted.shelter = 1;
  world.state.crafted.spear = 1;
  world.state.crafted.meal = 2;
  world.state.crafted.torch = 1;
  player.state.x = px + 40;
  player.state.y = py + 10;
  player.state.face = 1;
  player.state.swing = 0.16;
  player.state.torchLit = true;
  player.state.health = 78;
  player.state.hunger = 64;
  player.state.warmth = 82;
  stockInventory(inventory, { wood: 12, stone: 8, fiber: 6, berry: 5, meal: 2, torch: 1, spear: 1 });
  world.state.gathered.wood = 24;
  world.state.gathered.stone = 11;
  world.state.gathered.fiber = 9;
  world.state.gathered.berry = 9;
  world.state.wolfKills = 4;
  // The pack on the open dirt, inside the firelight, all three readable in one frame.
  placeWolf(creatures, 0, px - 200, py + 10, false);
  placeWolf(creatures, 1, px + 220, py - 10, false);
  placeWolf(creatures, 2, px - 40, py - 200, true);
  return {
    screen: SCREEN_PLAY,
    craftOpen: false,
    selectedRecipe: null,
    banner: { text: 'NIGHT 3 — THE PACK CLOSES IN', danger: true },
  };
}
