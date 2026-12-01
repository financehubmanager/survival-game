// Drawing only: the world's state and the current screen in, pixels out. The camera pans
// over the 2560x1600 world and centres on the player with a look-ahead toward movement, so
// danger walks into view before it reaches the player. Night is painted as a darkness layer
// with holes punched for firelight, torchlight and the moon's edge. Flat canvas shapes and
// text; the HUD uses the same palette as the world.
import { DEER, MODES, OBJECTIVES, PALETTE, RECIPES, VIEW, WOLF, WORLD } from './config.js';
import { clamp } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 640, line: 32 };

function cachedLabel(prefix) {
  let value = null;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const light = document.createElement('canvas');
  const lightCtx = light.getContext('2d');
  const camera = { x: 0, y: 0 };
  const fonts = new Map();
  const dayLabel = cachedLabel('Day ');
  const scoreLabel = cachedLabel('Score ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    light.width = canvas.width;
    light.height = canvas.height;
  }

  function font(size, bold) {
    const key = `${size}:${bold ? 1 : 0}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px system-ui, -apple-system, "Segoe UI", sans-serif`);
    return fonts.get(key);
  }

  function text(value, x, y, size, color, align, bold) {
    context.font = font(size, bold);
    context.fillStyle = color;
    context.textAlign = align ?? 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function viewScale() {
    return Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  }

  function updateCamera(player, snap) {
    const tx = clamp(player.x + player.vx * 0.35 - VIEW.width / 2, 0, WORLD.width - VIEW.width);
    const ty = clamp(player.y + player.vy * 0.35 - VIEW.height / 2, 0, WORLD.height - VIEW.height);
    if (snap) {
      camera.x = tx;
      camera.y = ty;
      return;
    }
    camera.x += (tx - camera.x) * 0.12;
    camera.y += (ty - camera.y) * 0.12;
  }

  function drawGround(world, time) {
    // Grass with slow-shifting light patches.
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, 0, WORLD.width, WORLD.height);
    for (let i = 0; i < 90; i += 1) {
      const px = ((i * 397) % WORLD.width) + 40;
      const py = ((i * 631) % WORLD.height) + 30;
      context.fillStyle = i % 3 === 0 ? PALETTE.grassLight : PALETTE.grassDark;
      context.beginPath();
      context.ellipse(px, py, 90 + (i % 5) * 22, 46 + (i % 3) * 14, 0, 0, Math.PI * 2);
      context.fill();
    }
    // The home clearing: packed dirt where the camp stands.
    context.fillStyle = PALETTE.dirt;
    context.beginPath();
    context.ellipse(world.state.clearing.x, world.state.clearing.y, 250, 190, 0, 0, Math.PI * 2);
    context.fill();
    // The pond.
    const pond = world.state.pond;
    context.fillStyle = PALETTE.pondDeep;
    context.beginPath();
    context.ellipse(pond.x, pond.y, pond.r + 12, (pond.r + 12) * 0.72, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.pond;
    context.beginPath();
    context.ellipse(pond.x, pond.y, pond.r, pond.r * 0.72, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(255,255,255,0.25)';
    context.lineWidth = 2;
    context.beginPath();
    context.ellipse(pond.x - 20, pond.y - 12, pond.r * 0.55, pond.r * 0.34, -0.2, Math.PI * 1.05, Math.PI * 1.6);
    context.stroke();
  }

  function drawNode(node, time) {
    const sway = Math.sin(time * 1.1 + node.sway) * 2;
    if (node.kind === 'tree') {
      const h = node.hits <= 0 ? 0.4 : 1;
      context.fillStyle = PALETTE.trunk;
      context.fillRect(node.x - 5, node.y - 8, 10, 26 * h + 8);
      context.fillStyle = node.hits <= 0 ? PALETTE.pineDark : PALETTE.pine;
      context.beginPath();
      context.moveTo(node.x + sway - 34, node.y - 6);
      context.lineTo(node.x + sway, node.y - 78 * h);
      context.lineTo(node.x + sway + 34, node.y - 6);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.pineDark;
      context.beginPath();
      context.moveTo(node.x + sway - 24, node.y - 34);
      context.lineTo(node.x + sway, node.y - 96 * h);
      context.lineTo(node.x + sway + 24, node.y - 34);
      context.closePath();
      context.fill();
      if (node.hits > 0 && node.hits < node.maxHits) {
        context.fillStyle = PALETTE.gold;
        text(`${node.hits}/${node.maxHits}`, node.x, node.y - 100, 13, PALETTE.gold, 'center', true);
      }
    } else if (node.kind === 'rock') {
      context.fillStyle = PALETTE.rockDark;
      context.beginPath();
      context.ellipse(node.x, node.y + 4, 26, 16, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.rock;
      context.beginPath();
      context.ellipse(node.x - 3, node.y, 22, 15, -0.2, 0, Math.PI * 2);
      context.fill();
      if (node.hits > 0 && node.hits < node.maxHits) {
        text(`${node.hits}/${node.maxHits}`, node.x, node.y - 26, 13, PALETTE.gold, 'center', true);
      }
    } else if (node.kind === 'bush') {
      context.fillStyle = PALETTE.bush;
      context.beginPath();
      context.ellipse(node.x, node.y, 26, 18, 0, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.ellipse(node.x - 14, node.y + 4, 16, 11, 0, 0, Math.PI * 2);
      context.fill();
      if (node.hits > 0) {
        context.fillStyle = PALETTE.berry;
        for (let i = 0; i < 5; i += 1) {
          const bx = node.x - 16 + i * 8;
          const by = node.y - 6 + (i % 2) * 9;
          context.beginPath();
          context.arc(bx, by, 3.4, 0, Math.PI * 2);
          context.fill();
        }
      }
    } else {
      context.strokeStyle = PALETTE.grassTuft;
      context.lineWidth = 2.5;
      for (let i = -1; i <= 1; i += 1) {
        context.beginPath();
        context.moveTo(node.x + i * 7, node.y + 6);
        context.quadraticCurveTo(node.x + i * 7 + sway, node.y - 8, node.x + i * 7 + sway * 1.6, node.y - 16);
        context.stroke();
      }
    }
  }

  function drawStructure(s, time) {
    if (s.kind === 'campfire') {
      const flick = Math.sin(time * 9 + s.x) * 3 + Math.sin(time * 17) * 2;
      context.fillStyle = PALETTE.rockDark;
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        context.beginPath();
        context.arc(s.x + Math.cos(a) * 20, s.y + Math.sin(a) * 12, 6, 0, Math.PI * 2);
        context.fill();
      }
      context.fillStyle = PALETTE.trunk;
      context.fillRect(s.x - 16, s.y - 4, 32, 5);
      context.fillRect(s.x - 14, s.y - 2, 28, 5);
      context.fillStyle = PALETTE.fire;
      context.beginPath();
      context.moveTo(s.x - 13, s.y - 2);
      context.quadraticCurveTo(s.x - 16, s.y - 30 - flick, s.x + flick * 0.4, s.y - 44 - flick);
      context.quadraticCurveTo(s.x + 16, s.y - 28 - flick, s.x + 13, s.y - 2);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.fireCore;
      context.beginPath();
      context.moveTo(s.x - 7, s.y - 2);
      context.quadraticCurveTo(s.x - 8, s.y - 18 - flick * 0.5, s.x, s.y - 28 - flick * 0.5);
      context.quadraticCurveTo(s.x + 8, s.y - 16 - flick * 0.5, s.x + 7, s.y - 2);
      context.closePath();
      context.fill();
    } else {
      // Shelter: a hide tent on poles.
      context.strokeStyle = PALETTE.trunk;
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(s.x - 34, s.y + 16);
      context.lineTo(s.x, s.y - 34);
      context.lineTo(s.x + 34, s.y + 16);
      context.stroke();
      context.fillStyle = '#a8763e';
      context.beginPath();
      context.moveTo(s.x - 34, s.y + 16);
      context.lineTo(s.x, s.y - 34);
      context.lineTo(s.x + 34, s.y + 16);
      context.closePath();
      context.fill();
      context.fillStyle = '#0d1210';
      context.beginPath();
      context.moveTo(s.x - 12, s.y + 16);
      context.lineTo(s.x, s.y - 8);
      context.lineTo(s.x + 12, s.y + 16);
      context.closePath();
      context.fill();
    }
  }

  function drawDeer(d, time) {
    const bob = Math.sin(time * 2 + d.x) * 1.5;
    context.fillStyle = PALETTE.deer;
    context.beginPath();
    context.ellipse(d.x, d.y, 20, 11, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(d.x + Math.cos(d.angle) * 20, d.y + Math.sin(d.angle) * 12 - 8 + bob, 8, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.deer;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(d.x + Math.cos(d.angle) * 20, d.y + Math.sin(d.angle) * 12 - 14 + bob);
    context.lineTo(d.x + Math.cos(d.angle) * 20 - 4, d.y + Math.sin(d.angle) * 12 - 24 + bob);
    context.moveTo(d.x + Math.cos(d.angle) * 20, d.y + Math.sin(d.angle) * 12 - 14 + bob);
    context.lineTo(d.x + Math.cos(d.angle) * 20 + 4, d.y + Math.sin(d.angle) * 12 - 24 + bob);
    context.stroke();
  }

  function drawWolf(w, time) {
    const size = w.alpha ? 1.3 : 1;
    const trot = Math.sin(time * 10 + w.x * 0.05) * 2;
    context.fillStyle = w.flash > 0 ? '#ffffff' : w.alpha ? '#4a4f58' : PALETTE.wolf;
    context.beginPath();
    context.ellipse(w.x, w.y + trot * 0.3, 24 * size, 12 * size, 0, 0, Math.PI * 2);
    context.fill();
    const hx = w.x + Math.cos(w.angle) * 22 * size;
    const hy = w.y + Math.sin(w.angle) * 11 * size - 4;
    context.beginPath();
    context.arc(hx, hy, 10 * size, 0, Math.PI * 2);
    context.fill();
    // Ears and snout.
    context.beginPath();
    context.moveTo(hx - 6 * size, hy - 7 * size);
    context.lineTo(hx - 9 * size, hy - 15 * size);
    context.lineTo(hx - 2 * size, hy - 9 * size);
    context.moveTo(hx + 6 * size, hy - 7 * size);
    context.lineTo(hx + 9 * size, hy - 15 * size);
    context.lineTo(hx + 2 * size, hy - 9 * size);
    context.fill();
    context.beginPath();
    context.ellipse(hx + Math.cos(w.angle) * 9 * size, hy + Math.sin(w.angle) * 5 * size, 5 * size, 3.5 * size, w.angle, 0, Math.PI * 2);
    context.fill();
    // Eyes: amber for grey wolves, red for the alpha.
    context.fillStyle = w.alpha ? '#ff3b30' : PALETTE.gold;
    context.beginPath();
    context.arc(hx + Math.cos(w.angle - 0.5) * 5 * size, hy + Math.sin(w.angle - 0.5) * 4 * size - 2, 1.8 * size, 0, Math.PI * 2);
    context.arc(hx + Math.cos(w.angle + 0.5) * 5 * size, hy + Math.sin(w.angle + 0.5) * 4 * size - 2, 1.8 * size, 0, Math.PI * 2);
    context.fill();
    if (w.alpha) {
      text('ALPHA', w.x, w.y - 26 * size, 12, '#ff8a7a', 'center', true);
    }
  }

  function drawPlayer(p, inventory, time) {
    const blink = p.state.invulnerable > 0 && Math.floor(p.state.invulnerable * 10) % 2 === 0;
    if (blink) return;
    const bob = p.state.moving ? Math.sin(time * 12) * 2 : Math.sin(time * 2) * 1;
    const x = p.state.x;
    const y = p.state.y + bob * 0.4;
    // Shadow.
    context.fillStyle = 'rgba(0,0,0,0.3)';
    context.beginPath();
    context.ellipse(x, p.state.y + 16, 16, 6, 0, 0, Math.PI * 2);
    context.fill();
    // Cloak body.
    context.fillStyle = PALETTE.cloak;
    context.beginPath();
    context.moveTo(x - 13, y + 14);
    context.quadraticCurveTo(x - 15, y - 6, x, y - 12);
    context.quadraticCurveTo(x + 15, y - 6, x + 13, y + 14);
    context.closePath();
    context.fill();
    // Hood + face.
    context.fillStyle = PALETTE.cloak;
    context.beginPath();
    context.arc(x, y - 12, 10, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#e8c39a';
    context.beginPath();
    context.arc(x + p.state.face * 3, y - 11, 5.5, 0, Math.PI * 2);
    context.fill();
    // Torch in hand, or spear on the back.
    if (p.state.torchLit || inventory.count('torch') > 0) {
      context.strokeStyle = PALETTE.trunk;
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(x + 13, y + 2);
      context.lineTo(x + 20, y - 12);
      context.stroke();
      context.fillStyle = PALETTE.fire;
      context.beginPath();
      context.arc(x + 20, y - 15, 5 + Math.sin(time * 11) * 1.5, 0, Math.PI * 2);
      context.fill();
    }
    if (inventory.count('spear') > 0) {
      const sw = p.state.swing > 0 ? (0.28 - p.state.swing) / 0.28 : 0;
      const ang = -0.6 + sw * 1.8;
      context.save();
      context.translate(x, y);
      context.rotate(p.state.face > 0 ? ang : Math.PI - ang);
      context.strokeStyle = '#c9a86a';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(-6, 6);
      context.lineTo(34, -14);
      context.stroke();
      context.fillStyle = '#d7d7de';
      context.beginPath();
      context.moveTo(34, -14);
      context.lineTo(44, -18);
      context.lineTo(38, -8);
      context.closePath();
      context.fill();
      context.restore();
    }
    // Gather progress ring.
    if (p.state.gatherTarget && p.state.gatherProgress > 0) {
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 4;
      context.beginPath();
      context.arc(x, y - 26, 12, -Math.PI / 2, -Math.PI / 2 + p.state.gatherProgress * Math.PI * 2);
      context.stroke();
    }
  }

  function drawFloaters(world) {
    for (const f of world.state.floaters) {
      context.globalAlpha = Math.min(1, f.life);
      text(f.text, f.x, f.y, 17, f.color, 'center', true);
    }
    context.globalAlpha = 1;
  }

  function drawLighting(view, player, world, inventory) {
    const dark = view.clock.darkness();
    if (dark <= 0.02) return;
    const scale = viewScale();
    lightCtx.setTransform(1, 0, 0, 1, 0, 0);
    lightCtx.clearRect(0, 0, light.width, light.height);
    lightCtx.fillStyle = `rgba(6,10,30,${dark})`;
    lightCtx.fillRect(0, 0, light.width, light.height);
    lightCtx.globalCompositeOperation = 'destination-out';
    const punch = (wx, wy, radius, strength) => {
      const sx = (wx - camera.x) * scale;
      const sy = (wy - camera.y) * scale;
      const r = radius * scale;
      const g = lightCtx.createRadialGradient(sx, sy, r * 0.15, sx, sy, r);
      g.addColorStop(0, `rgba(0,0,0,${strength})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = g;
      lightCtx.beginPath();
      lightCtx.arc(sx, sy, r, 0, Math.PI * 2);
      lightCtx.fill();
    };
    punch(player.state.x, player.state.y, player.state.torchLit ? 240 : 170, 0.85);
    for (const s of world.state.structures) {
      if (s.kind === 'campfire') punch(s.x, s.y, 330, 0.95);
    }
    lightCtx.globalCompositeOperation = 'source-over';
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.drawImage(light, 0, 0);
  }

  function drawWeather(view) {
    const rain = view.clock.state.rain;
    if (rain > 0.05) {
      context.save();
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.strokeStyle = `rgba(174,194,224,${0.5 * rain})`;
      context.lineWidth = 1.5;
      const t = view.time * 900;
      for (let i = 0; i < 70; i += 1) {
        const x = ((i * 173 + t) % (canvas.width + 40)) - 20;
        const y = (i * 97 + t * 1.4) % (canvas.height + 40) - 20;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x - 7, y + 18);
        context.stroke();
      }
      context.restore();
    }
    const fog = view.clock.state.fog;
    if (fog > 0.05) {
      context.save();
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.fillStyle = `rgba(200,205,210,${0.16 * fog})`;
      for (let i = 0; i < 5; i += 1) {
        const fy = ((i * 173 + view.time * 12) % (canvas.height + 120)) - 60;
        context.fillRect(0, fy, canvas.width, 70);
      }
      context.restore();
    }
  }

  function drawBar(x, y, w, h, frac, color, label, icon) {
    context.fillStyle = 'rgba(0,0,0,0.55)';
    context.fillRect(x - 2, y - 2, w + 4, h + 4);
    context.fillStyle = '#2c2c2c';
    context.fillRect(x, y, w, h);
    context.fillStyle = color;
    context.fillRect(x, y, Math.max(0, w * frac), h);
    text(`${icon} ${label}`, x, y - 7, 14, PALETTE.text, 'left', true);
    text(`${Math.round(frac * 100)}`, x + w + 8, y + h - 3, 14, PALETTE.text, 'left', true);
  }

  function drawHud(view) {
    const p = view.player.state;
    const inv = view.inventory;
    const scale = viewScale();
    context.setTransform(scale, 0, 0, scale, 0, 0);
    // Top-left vitals panel.
    context.fillStyle = 'rgba(16,20,16,0.72)';
    context.fillRect(12, 12, 250, 108);
    context.strokeStyle = PALETTE.hudEdge;
    context.lineWidth = 2;
    context.strokeRect(12, 12, 250, 108);
    drawBar(24, 40, 180, 13, p.health / 100, '#e5534b', 'Health', '♥');
    drawBar(24, 70, 180, 13, p.hunger / 100, '#f2a94c', 'Hunger', '◆');
    drawBar(24, 100, 180, 13, p.warmth / 100, '#4fc3f7', 'Warmth', '▲');
    // Top-centre: day, clock, weather, score.
    const clock = view.clock;
    const phaseName = { dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night' }[clock.state.phase];
    const weatherName = { clear: 'Clear', rain: 'Rain', fog: 'Fog' }[clock.state.weather];
    context.fillStyle = 'rgba(16,20,16,0.72)';
    context.fillRect(VIEW.width / 2 - 190, 12, 380, 52);
    context.strokeStyle = PALETTE.hudEdge;
    context.strokeRect(VIEW.width / 2 - 190, 12, 380, 52);
    text(`${dayLabel(clock.state.day)}  •  ${phaseName} ${clock.clockLabel()}  •  ${weatherName}`, VIEW.width / 2, 34, 19, PALETTE.text, 'center', true);
    text(scoreLabel(p.score), VIEW.width / 2, 56, 16, PALETTE.gold, 'center', true);
    // Objectives checklist, left.
    const done = view.objectivesDone;
    context.fillStyle = 'rgba(16,20,16,0.72)';
    const listH = 30 + OBJECTIVES.length * 24;
    context.fillRect(12, 132, 250, listH);
    context.strokeStyle = PALETTE.hudEdge;
    context.strokeRect(12, 132, 250, listH);
    text('SURVIVE THE WILD', 24, 156, 15, PALETTE.gold, 'left', true);
    OBJECTIVES.forEach((obj, i) => {
      const isDone = done[obj.id];
      text(isDone ? '✓' : '○', 24, 180 + i * 24, 15, isDone ? PALETTE.good : PALETTE.muted, 'left', true);
      text(obj.label, 46, 180 + i * 24, 15, isDone ? PALETTE.good : PALETTE.text, 'left');
    });
    // Minimap, top-right.
    const mmW = 190;
    const mmH = 118;
    const mmX = VIEW.width - mmW - 12;
    const mmY = 12;
    context.fillStyle = 'rgba(16,20,16,0.72)';
    context.fillRect(mmX, mmY, mmW, mmH);
    context.strokeStyle = PALETTE.hudEdge;
    context.strokeRect(mmX, mmY, mmW, mmH);
    const sx = mmW / WORLD.width;
    const sy = mmH / WORLD.height;
    context.fillStyle = PALETTE.pond;
    context.beginPath();
    context.ellipse(mmX + view.world.state.pond.x * sx, mmY + view.world.state.pond.y * sy, 150 * sx, 150 * sy * 0.72, 0, 0, Math.PI * 2);
    context.fill();
    for (const s of view.world.state.structures) {
      context.fillStyle = s.kind === 'campfire' ? PALETTE.fire : '#a8763e';
      context.beginPath();
      context.arc(mmX + s.x * sx, mmY + s.y * sy, 4, 0, Math.PI * 2);
      context.fill();
    }
    for (const w of view.creatures.state.wolves) {
      if (!w.active) continue;
      context.fillStyle = '#ff5a4a';
      context.beginPath();
      context.arc(mmX + w.x * sx, mmY + w.y * sy, 3, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = PALETTE.gold;
    context.beginPath();
    context.arc(mmX + p.x * sx, mmY + p.y * sy, 4, 0, Math.PI * 2);
    context.fill();
    // Inventory bar, bottom.
    const slots = inv.slots();
    const slotW = 76;
    const barW = slots.length * slotW + 16;
    const barX = (VIEW.width - barW) / 2;
    const barY = VIEW.height - 66;
    context.fillStyle = 'rgba(16,20,16,0.78)';
    context.fillRect(barX, barY, barW, 54);
    context.strokeStyle = PALETTE.hudEdge;
    context.strokeRect(barX, barY, barW, 54);
    const icons = { wood: '🪵', stone: '🪨', fiber: '🌿', berry: '🫐', meal: '🍲', torch: '🔥', spear: '🗡' };
    const names = { wood: 'Wood', stone: 'Stone', fiber: 'Fiber', berry: 'Berry', meal: 'Meal', torch: 'Torch', spear: 'Spear' };
    slots.forEach((item, i) => {
      const x = barX + 8 + i * slotW;
      text(icons[item], x + 14, barY + 24, 17, PALETTE.text, 'left');
      text(names[item], x + 36, barY + 20, 13, PALETTE.muted, 'left');
      text(String(inv.count(item)), x + 36, barY + 40, 17, PALETTE.text, 'left', true);
    });
    // Event banner.
    if (view.banner) {
      const bw = 560;
      context.fillStyle = view.banner.danger ? 'rgba(90,20,16,0.85)' : 'rgba(20,50,24,0.85)';
      context.fillRect((VIEW.width - bw) / 2, 78, bw, 40);
      context.strokeStyle = view.banner.danger ? PALETTE.danger : PALETTE.good;
      context.strokeRect((VIEW.width - bw) / 2, 78, bw, 40);
      text(view.banner.text, VIEW.width / 2, 105, 19, PALETTE.text, 'center', true);
    }
    // Off-screen wolf warnings: red chevrons at the screen edge.
    for (const w of view.creatures.state.wolves) {
      if (!w.active) continue;
      const wx = (w.x - camera.x) * scale;
      const wy = (w.y - camera.y) * scale;
      if (wx > 40 && wx < canvas.width - 40 && wy > 40 && wy < canvas.height - 40) continue;
      const cx = clamp(wx, 30, canvas.width - 30);
      const cy = clamp(wy, 30, canvas.height - 30);
      context.save();
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.fillStyle = '#ff5a4a';
      context.beginPath();
      context.moveTo(cx, cy - 12);
      context.lineTo(cx + 10, cy + 8);
      context.lineTo(cx - 10, cy + 8);
      context.closePath();
      context.fill();
      context.font = font(15, true);
      context.textAlign = 'center';
      context.fillText('!', cx, cy + 26);
      context.restore();
      context.setTransform(scale, 0, 0, scale, 0, 0);
    }
    // Damage flash.
    if (p.flash > 0) {
      context.fillStyle = `rgba(255,40,30,${p.flash * 0.45})`;
      context.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  }

  function drawPanel(title, lines, prompt, accent) {
    const height = 120 + lines.length * PANEL.line + 60;
    const x = (VIEW.width - PANEL.width) / 2;
    const y = (VIEW.height - height) / 2;
    context.fillStyle = 'rgba(12,16,12,0.92)';
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = accent ?? PALETTE.hudEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    text(title, VIEW.width / 2, y + 62, 42, PALETTE.text, 'center', true);
    lines.forEach((line, i) => {
      text(line, VIEW.width / 2, y + 112 + i * PANEL.line, 20, PALETTE.muted, 'center');
    });
    text(prompt, VIEW.width / 2, y + height - 30, 21, PALETTE.gold, 'center', true);
  }

  function drawCraftPanel(view) {
    const ids = Object.keys(RECIPES);
    const height = 150 + ids.length * 46;
    const x = (VIEW.width - 560) / 2;
    const y = (VIEW.height - height) / 2;
    context.fillStyle = 'rgba(12,16,12,0.94)';
    context.fillRect(x, y, 560, height);
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 2;
    context.strokeRect(x, y, 560, height);
    text('CRAFTING', VIEW.width / 2, y + 46, 30, PALETTE.text, 'center', true);
    text('Click a recipe, or press its number — C to close', VIEW.width / 2, y + 74, 16, PALETTE.muted, 'center');
    ids.forEach((id, i) => {
      const recipe = RECIPES[id];
      const ry = y + 96 + i * 46;
      const costs = Object.entries(recipe)
        .filter(([k]) => k !== 'label' && k !== 'hint')
        .map(([item, count]) => `${count} ${item}`)
        .join(' + ');
      const blocker = view.craftBlocker(id);
      const ok = blocker === null;
      context.fillStyle = ok ? 'rgba(125,219,106,0.14)' : 'rgba(255,90,74,0.08)';
      context.fillRect(x + 16, ry, 528, 38);
      text(`${i + 1}. ${recipe.label}`, x + 30, ry + 24, 18, ok ? PALETTE.text : PALETTE.muted, 'left', true);
      text(costs, x + 250, ry + 24, 16, PALETTE.muted, 'left');
      text(ok ? 'READY' : blocker, x + 544, ry + 24, 15, ok ? PALETTE.good : PALETTE.danger, 'right', true);
    });
    const sel = view.selectedRecipe;
    if (sel) text(RECIPES[sel].hint, VIEW.width / 2, y + height - 18, 16, PALETTE.gold, 'center');
  }

  function drawTitle(view) {
    const lines = [
      'Gather by day. Craft by dusk. Hold the fire line at night.',
      'WASD / Arrows — move    E — gather    Space — strike    C — craft',
      '1 — eat a berry    2 — eat a cooked meal    P — pause',
      '',
      'Pick your winter:',
    ];
    const height = 150 + lines.length * 30 + 3 * 52 + 90;
    const x = (VIEW.width - 680) / 2;
    const y = (VIEW.height - height) / 2;
    context.fillStyle = 'rgba(12,16,12,0.9)';
    context.fillRect(x, y, 680, height);
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 2;
    context.strokeRect(x, y, 680, height);
    text('EMBERFALL', VIEW.width / 2, y + 66, 54, PALETTE.gold, 'center', true);
    text('Survive the Ashen Wilds', VIEW.width / 2, y + 100, 22, PALETTE.text, 'center');
    lines.forEach((line, i) => {
      text(line, VIEW.width / 2, y + 142 + i * 30, 18, i === 4 ? PALETTE.gold : PALETTE.muted, 'center', i === 4);
    });
    Object.entries(MODES).forEach(([id, mode], i) => {
      const my = y + 142 + lines.length * 30 + i * 52;
      const selected = view.mode === id;
      context.fillStyle = selected ? 'rgba(255,210,62,0.2)' : 'rgba(255,255,255,0.05)';
      context.fillRect(x + 40, my, 600, 44);
      context.strokeStyle = selected ? PALETTE.gold : PALETTE.hudEdge;
      context.strokeRect(x + 40, my, 600, 44);
      text(`${i + 1}. ${mode.label}`, x + 60, my + 28, 19, PALETTE.text, 'left', true);
      text(mode.hint, x + 640, my + 28, 16, PALETTE.muted, 'right');
    });
    text('Press 1 / 2 / 3 to choose, then Space to begin', VIEW.width / 2, y + height - 28, 19, PALETTE.gold, 'center', true);
  }

  /** Paint one frame: the world through the camera, then the HUD or a panel. */
  function draw(view) {
    const scale = viewScale();
    const p = view.player;
    if (view.screen === SCREEN_PLAY || view.screen === SCREEN_PAUSED) updateCamera(p.state, view.snap);
    else {
      camera.x = clamp(p.state.x - VIEW.width / 2, 0, WORLD.width - VIEW.width);
      camera.y = clamp(p.state.y - VIEW.height / 2, 0, WORLD.height - VIEW.height);
    }
    const shakeX = p.state.shake > 0 ? (Math.random() - 0.5) * p.state.shake * 14 : 0;
    const shakeY = p.state.shake > 0 ? (Math.random() - 0.5) * p.state.shake * 14 : 0;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(scale, 0, 0, scale, (-camera.x + shakeX) * scale, (-camera.y + shakeY) * scale);
    drawGround(view.world, view.time);
    // Draw in y order: nodes and structures sorted with creatures and the player.
    const drawables = [];
    for (const node of view.world.state.nodes) if (node.hits > 0 || node.kind === 'tree') drawables.push({ y: node.y, fn: () => drawNode(node, view.time) });
    for (const s of view.world.state.structures) drawables.push({ y: s.y, fn: () => drawStructure(s, view.time) });
    for (const d of view.creatures.state.deer) drawables.push({ y: d.y, fn: () => drawDeer(d, view.time) });
    for (const w of view.creatures.state.wolves) if (w.active) drawables.push({ y: w.y, fn: () => drawWolf(w, view.time) });
    drawables.push({ y: p.state.y, fn: () => drawPlayer(p, view.inventory, view.time) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.fn();
    drawFloaters(view.world);
    drawLighting(view, p, view.world, view.inventory);
    drawWeather(view);
    drawHud(view);
    if (view.screen === SCREEN_TITLE) drawTitle(view);
    else if (view.screen === SCREEN_PAUSED) drawPanel('Paused', ['The wolves will wait for you.'], 'Press P to resume');
    else if (view.screen === SCREEN_OVER) {
      drawPanel('The wild claims another', [
        `You survived ${view.daysSurvived} day${view.daysSurvived === 1 ? '' : 's'} — score ${view.player.state.score}.`,
        `Best ${view.best}.`,
        '',
      ], 'Press Space to try again', PALETTE.danger);
    }
    if (view.craftOpen && view.screen === SCREEN_PLAY) drawCraftPanel(view);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
