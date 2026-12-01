// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over; the
// crafting panel opens over play. ?shot=start|day|craft|night (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, MODES, OBJECTIVES, RECIPES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createDayNight } from './daynight.js';
import { createWorld } from './world.js';
import { createInventory, craft, craftBlocker } from './crafting.js';
import { createPlayer, EVENT_DEAD } from './player.js';
import { createCreatures } from './wolves.js';
import { ACTION_ATTACK, ACTION_CONFIRM, ACTION_CRAFT, ACTION_EAT_BERRY, ACTION_EAT_MEAL, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;
const BANNER_SECONDS = 4;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const clock = createDayNight(random);
const inventory = createInventory();
let creatures = createCreatures(random, MODES.survivor);
const renderer = createRenderer(canvas);

let modeId = 'survivor';
let player = createPlayer(MODES.survivor);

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
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

/** Score from what the player has actually done: days, gathering, crafting, kills. */
function computeScore() {
  const gathered = Object.values(world.state.gathered).reduce((a, b) => a + b, 0);
  const crafted = Object.values(world.state.crafted).reduce((a, b) => a + b, 0);
  return (clock.state.day - 1) * 1000 + gathered * 5 + crafted * 50 + world.state.wolfKills * 25;
}

function objectivesDone() {
  return {
    wood: world.state.gathered.wood >= 8,
    fire: world.state.crafted.campfire >= 1,
    spear: world.state.crafted.spear >= 1,
    meal: world.state.crafted.meal >= 1,
    night1: clock.state.day >= 2,
    day3: clock.state.day >= 3,
  };
}

function runShot(name) {
  const scene = stageShot(name, { world, clock, player, creatures, inventory });
  player.state.score = name === 'night' ? 3480 : computeScore();
  const view = makeView(scene.screen, scene);
  view.snap = true;
  let painted = 0;
  function paint() {
    renderer.draw(view);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function makeView(screen, extra) {
  return {
    world,
    clock,
    player,
    creatures,
    inventory,
    screen,
    mode: modeId,
    objectivesDone: objectivesDone(),
    best: readBest(),
    banner: extra?.banner ?? null,
    craftOpen: extra?.craftOpen ?? false,
    selectedRecipe: extra?.selectedRecipe ?? null,
    craftBlocker: (id) => craftBlocker(id, inventory, world.nearestFire(player.state.x, player.state.y, 170) !== null),
    time: clock.state.time + clock.state.day * 100,
    daysSurvived: Math.max(1, clock.state.day - (screen === SCREEN_OVER ? 1 : 0)),
  };
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let time = 0;
  let craftOpen = false;
  let selectedRecipe = null;
  let banner = null;
  let bannerTimer = 0;
  let prevPhase = clock.state.phase;
  /** Set by handleActions when Space / click asks for a swing; consumed by the next step. */
  let attackQueued = false;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    creatures.reset();
    clock.state.day = 1;
    clock.state.time = 6;
    clock.state.weather = 'clear';
    clock.state.rain = 0;
    clock.state.fog = 0;
    for (const key of Object.keys(inventory.bag)) inventory.bag[key] = 0;
    player.reset();
    player.state.torchLit = false;
    craftOpen = false;
    selectedRecipe = null;
    banner = null;
    screen = SCREEN_PLAY;
    announce('Playing. Gather wood before dark.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (player.state.score > best) {
      best = player.state.score;
      saveBest(best);
    }
    announce(`The wild claims another. Score ${player.state.score}. Best ${best}.`);
  }

  function tryCraft(id) {
    const blocker = craftBlocker(id, inventory, world.nearestFire(player.state.x, player.state.y, 170) !== null);
    if (blocker) {
      announce(blocker);
      return;
    }
    const made = craft(id, inventory);
    if (!made) return;
    if (made === 'campfire') {
      world.addStructure('campfire', player.state.x + player.state.face * 70, player.state.y + 30);
      world.state.crafted.campfire += 1;
    } else if (made === 'shelter') {
      world.addStructure('shelter', player.state.x + player.state.face * 90, player.state.y + 40);
      world.state.crafted.shelter += 1;
    } else {
      world.state.crafted[made] += 1;
      if (made === 'torch') player.state.torchLit = true;
    }
    world.addFloater(player.state.x, player.state.y - 34, `Crafted ${RECIPES[made].label}!`, '#7ddb6a');
    announce(`Crafted ${RECIPES[made].label}.`);
  }

  /** Craft-panel rows, in logical coordinates, for mouse clicks. */
  function craftRowAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const ox = (rect.width - 1280 * scale) / 2;
    const oy = (rect.height - 720 * scale) / 2;
    const lx = (clientX - rect.left - ox) / scale;
    const ly = (clientY - rect.top - oy) / scale;
    const ids = Object.keys(RECIPES);
    const height = 150 + ids.length * 46;
    const x = (1280 - 560) / 2;
    const y = (720 - height) / 2;
    if (lx < x + 16 || lx > x + 544) return null;
    for (let i = 0; i < ids.length; i += 1) {
      const ry = y + 96 + i * 46;
      if (ly >= ry && ly <= ry + 38) return ids[i];
    }
    return null;
  }

  function handleActions() {
    const actions = input.takeActions();
    const click = input.takeClick();
    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_CONFIRM) startGame();
      // Number keys 1/2/3 pick the mode (they arrive as eat/attack flags on the title screen).
      else if (actions & ACTION_EAT_BERRY) { modeId = 'settler'; player = createPlayer(MODES.settler); creatures = createCreatures(random, MODES.settler); }
      else if (actions & ACTION_EAT_MEAL) { modeId = 'survivor'; player = createPlayer(MODES.survivor); creatures = createCreatures(random, MODES.survivor); }
      else if (actions & ACTION_ATTACK) { modeId = 'ashen'; player = createPlayer(MODES.ashen); creatures = createCreatures(random, MODES.ashen); }
      return;
    }
    if (screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) startGame();
      return;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_CRAFT) {
      craftOpen = !craftOpen;
      selectedRecipe = null;
      return;
    }
    if (craftOpen) {
      const ids = Object.keys(RECIPES);
      if (actions & ACTION_EAT_BERRY) tryCraft(ids[0]);
      else if (actions & ACTION_EAT_MEAL) tryCraft(ids[1]);
      else if (actions & ACTION_ATTACK) tryCraft(ids[2]);
      if (click) {
        const id = craftRowAt(click.x, click.y);
        if (id) tryCraft(id);
      }
      return;
    }
    if (actions & ACTION_EAT_BERRY && player.eat('berry', inventory)) announce('Ate a berry. +12 hunger.');
    if (actions & ACTION_EAT_MEAL && player.eat('meal', inventory)) announce('Ate a cooked meal. +35 hunger, +10 health.');
    if (actions & ACTION_CONFIRM) attackQueued = true;
  }

  function step() {
    time += STEP;
    const wantAttack = attackQueued;
    attackQueued = false;
    const events = player.step(STEP, input.move(), input.gathering(), wantAttack, {
      world,
      clock,
      inventory,
      wolves: creatures,
    });
    void events;
    const bitten = creatures.step(STEP, player.state, world, clock.state.day, clock.isNight());
    for (let i = 0; i < bitten; i += 1) {
      if (player.hurt(Math.round(12 * MODES[modeId].damage))) {
        announce('A wolf bites you!');
      }
    }
    world.step(STEP);
    clock.step(STEP);
    world.state.wolfKills = player.state.kills;
    player.state.score = computeScore();
    // Banners on phase changes.
    if (clock.state.phase !== prevPhase) {
      if (clock.state.phase === 'night') {
        banner = { text: `NIGHT ${clock.state.day} — THE PACK HUNTS`, danger: true };
        bannerTimer = BANNER_SECONDS;
        announce(`Night ${clock.state.day}. The pack hunts.`);
      } else if (clock.state.phase === 'dawn' && clock.state.day > 1) {
        banner = { text: `YOU SURVIVED NIGHT ${clock.state.day - 1}`, danger: false };
        bannerTimer = BANNER_SECONDS - 1;
        announce(`Dawn of day ${clock.state.day}. You survived the night.`);
      }
      prevPhase = clock.state.phase;
    }
    if (bannerTimer > 0) {
      bannerTimer -= STEP;
      if (bannerTimer <= 0) banner = null;
    }
    const finalEvents = player.state.health <= 0 ? EVENT_DEAD : 0;
    if (finalEvents & EVENT_DEAD) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE) {
      // The title screen's backdrop: a living morning world.
      world.step(STEP);
      clock.step(STEP * 0.2);
    } else if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const view = makeView(screen, { banner, craftOpen, selectedRecipe });
    view.time = time;
    renderer.draw(view);
  }

  // Leaving the tab pauses a running game rather than letting wolves hunt unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // Test hook: the playtest driver reads the live state through this.
  window.__game = {
    get screen() { return screen; },
    get day() { return clock.state.day; },
    get phase() { return clock.state.phase; },
    get player() { return player.state; },
    get inventory() { return { ...inventory.bag }; },
    get wolves() { return creatures.state.wolves.filter((w) => w.active).length; },
    get objectives() { return objectivesDone(); },
    get score() { return player.state.score; },
  };

  announce('Emberfall. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
