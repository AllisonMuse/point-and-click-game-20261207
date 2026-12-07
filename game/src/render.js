// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Everything is painted in code — a dusk sky, a fogged bay, the lantern room's brass
// and wood — so the game needs no image files at all. Text that holds a number is rebuilt
// only when the number changes, so a frame allocates nothing.
import { FIELD, FONT, HOTSPOTS, ITEMS, PALETTE, UI_FONT } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const MUTE_RECT = { x: 1230, y: 12, w: 36, h: 36 };

export function muteRect() {
  return MUTE_RECT;
}

/** Wrap a line of dialogue to at most `max` lines of `width` pixels, at `size`. */
function wrapText(context, text, width, size) {
  context.font = `${size}px ${FONT}`;
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line === '' ? word : `${line} ${word}`;
    if (context.measureText(next).width > width && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line !== '') lines.push(line);
  return lines.slice(0, 3);
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, width: 0, height: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
    view.width = width;
    view.height = height;
  }

  function text(value, x, y, size, color, align, font) {
    const key = `${size}|${font ?? FONT}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font ?? FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align ?? 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function logicalFromClient(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width / FIELD.width;
    const scaleY = rect.height / FIELD.height;
    const scale = Math.min(scaleX, scaleY);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    return { x: (clientX - rect.left - ox) / scale, y: (clientY - rect.top - oy) / scale };
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function ellipse(cx, cy, rx, ry) {
    context.beginPath();
    context.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    context.fill();
  }

  // ---- the bay, seen through the window ----

  function drawBay(state) {
    // Everything the window shows is clipped to its opening: the sky, the sea and the fog
    // never spill onto the wall.
    context.save();
    context.beginPath();
    context.rect(88, 118, 184, 242);
    context.clip();
    const g = context.createLinearGradient(0, 110, 0, 360);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.horizon);
    context.fillStyle = g;
    context.fillRect(88, 118, 184, 242);
    // Stars, fading as the lantern warms the room.
    context.fillStyle = `rgba(240, 236, 220, ${0.8 * (1 - state.glow)})`;
    for (const s of state.stars) {
      if (s.x > 88 && s.x < 272 && s.y > 118 && s.y < 240) ellipse(s.x, s.y, s.r, s.r);
    }
    // The moon, low over the water.
    context.fillStyle = '#e8e0c4';
    ellipse(238, 168, 16, 16);
    context.fillStyle = 'rgba(232, 224, 196, 0.25)';
    ellipse(238, 168, 24, 24);
    // The sea.
    context.fillStyle = PALETTE.sea;
    context.fillRect(88, 290, 184, 70);
    context.strokeStyle = PALETTE.seaLine;
    context.lineWidth = 2;
    for (const w of state.waves) {
      context.beginPath();
      for (let x = 88; x <= 272; x += 8) {
        const y = w.y + Math.sin(x / 46 + w.phase + state.time * w.speed) * 3;
        if (x === 88) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
    }
    // The Marenna, feeling her way home, her small light answering when the lantern burns.
    context.fillStyle = '#0d1520';
    context.fillRect(150, 306, 52, 10);
    context.fillRect(172, 292, 6, 16);
    context.fillStyle = state.glow > 0.5 ? '#ffe9a8' : '#8a7a5a';
    ellipse(175, 290, 3, 3);
    // Fog banks drifting over the water.
    for (const fog of state.fogs) {
      context.fillStyle = `rgba(184, 196, 212, ${fog.alpha * (1 - state.glow * 0.6)})`;
      ellipse(fog.x, fog.y, fog.rx, fog.ry);
    }
    context.restore();
  }

  // ---- the lantern room ----

  function drawRoom(state) {
    // Walls: warm wood panelling below, plaster above.
    const g = context.createLinearGradient(0, 0, 0, FIELD.floorY);
    g.addColorStop(0, PALETTE.wallTop);
    g.addColorStop(1, PALETTE.wallBottom);
    context.fillStyle = g;
    context.fillRect(0, 0, FIELD.width, FIELD.floorY);
    context.fillStyle = 'rgba(0,0,0,0.25)';
    for (let x = 0; x < FIELD.width; x += 96) context.fillRect(x, 0, 2, FIELD.floorY);
    context.fillStyle = PALETTE.floor;
    context.fillRect(0, FIELD.floorY, FIELD.width, 40);
    context.fillStyle = PALETTE.floorLine;
    for (let x = 0; x < FIELD.width; x += 128) context.fillRect(x, FIELD.floorY, 2, 40);
    context.fillRect(0, FIELD.floorY, FIELD.width, 2);
    // The window's stone arch.
    context.fillStyle = '#171310';
    context.fillRect(72, 102, 216, 268);
    context.strokeStyle = '#6b5a3a';
    context.lineWidth = 6;
    context.strokeRect(72, 102, 216, 268);
    drawBay(state);
    // A hanging oil lamp, swaying almost imperceptibly.
    const sway = Math.sin(state.time * 0.7) * 4;
    context.strokeStyle = '#1c1712';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(640 + sway, 0);
    context.lineTo(640 + sway, 86);
    context.stroke();
    context.fillStyle = PALETTE.brassDark;
    ellipse(640 + sway, 96, 16, 20);
    context.fillStyle = state.glow > 0.3 ? PALETTE.warmCore : '#3a3226';
    ellipse(640 + sway, 98, 9, 11);
    // Rope coils by the wall.
    context.strokeStyle = '#8a6f4d';
    context.lineWidth = 5;
    for (let r = 26; r > 8; r -= 8) {
      context.beginPath();
      context.arc(1160, 566, r, 0, Math.PI * 2);
      context.stroke();
    }
  }

  function drawDesk(state) {
    // The desk, and Elara's logbook open on it.
    context.fillStyle = PALETTE.desk;
    context.fillRect(380, 500, 200, 18);
    context.fillRect(396, 518, 14, 82);
    context.fillRect(550, 518, 14, 82);
    context.fillStyle = '#3a2a1a';
    context.fillRect(400, 486, 160, 16);
    // The logbook: two cream pages, a ribbon, a few lines of handwriting.
    context.fillStyle = PALETTE.paper;
    context.save();
    context.translate(485, 472);
    context.rotate(-0.04);
    context.fillRect(-52, -14, 104, 28);
    context.strokeStyle = '#7a6a4a';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(0, -14);
    context.lineTo(0, 14);
    context.stroke();
    context.strokeStyle = 'rgba(90, 70, 40, 0.7)';
    for (let i = 0; i < 3; i += 1) {
      context.beginPath();
      context.moveTo(-46, -8 + i * 8);
      context.lineTo(-6, -8 + i * 8);
      context.stroke();
      context.beginPath();
      context.moveTo(6, -8 + i * 8);
      context.lineTo(46, -8 + i * 8);
      context.stroke();
    }
    context.restore();
    // An inkwell and a quill beside it.
    context.fillStyle = '#1c1c22';
    ellipse(560, 478, 8, 7);
    context.strokeStyle = '#d8d2c4';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(566, 472);
    context.quadraticCurveTo(584, 462, 596, 470);
    context.stroke();
  }

  function drawChest(state) {
    const open = state.flags.chestOpen;
    context.fillStyle = PALETTE.chest;
    roundRect(140, 520, 200, 90, 10);
    context.fill();
    context.fillStyle = '#4a2c18';
    roundRect(140, 520, 200, 26, 10);
    context.fill();
    context.fillStyle = PALETTE.chestBand;
    context.fillRect(180, 520, 12, 90);
    context.fillRect(288, 520, 12, 90);
    context.fillStyle = '#2c1c10';
    roundRect(228, 552, 24, 20, 4);
    context.fill();
    context.fillStyle = open ? '#3a2a1a' : PALETTE.brass;
    ellipse(240, 562, 6, 6);
    if (open) {
      context.fillStyle = '#0d0a08';
      context.fillRect(150, 524, 180, 18);
      context.fillStyle = '#c9a86a';
      context.fillRect(200, 528, 80, 10);
    }
  }

  function drawLantern(state) {
    const lit = state.flags.lit;
    const glow = state.glow;
    // The warm light, when it burns: a halo over the whole room and a beam through the fog.
    if (glow > 0.02) {
      const halo = context.createRadialGradient(880, 300, 40, 880, 300, 520);
      halo.addColorStop(0, `rgba(255, 179, 71, ${0.34 * glow})`);
      halo.addColorStop(1, 'rgba(255, 179, 71, 0)');
      context.fillStyle = halo;
      context.fillRect(0, 0, FIELD.width, FIELD.floorY);
      // The beam, turning slow and sure.
      const angle = state.time * 0.25;
      context.save();
      context.translate(880, 300);
      context.rotate(Math.sin(angle) * 0.5 - 0.35);
      const beam = context.createLinearGradient(0, 0, -700, 0);
      beam.addColorStop(0, `rgba(255, 214, 138, ${0.20 * glow})`);
      beam.addColorStop(1, 'rgba(255, 214, 138, 0)');
      context.fillStyle = beam;
      context.beginPath();
      context.moveTo(0, -26);
      context.lineTo(-700, -90);
      context.lineTo(-700, 90);
      context.lineTo(0, 26);
      context.closePath();
      context.fill();
      context.restore();
    }
    // The brass frame: base, posts, arched crown.
    context.fillStyle = PALETTE.brassDark;
    context.fillRect(800, 440, 160, 30);
    context.fillRect(820, 470, 120, 12);
    context.fillStyle = PALETTE.brass;
    context.fillRect(796, 170, 14, 272);
    context.fillRect(950, 170, 14, 272);
    context.beginPath();
    context.moveTo(796, 170);
    context.quadraticCurveTo(880, 96, 964, 170);
    context.lineTo(950, 170);
    context.quadraticCurveTo(880, 112, 810, 170);
    context.closePath();
    context.fill();
    // The glass: dark and cold, or gold and alive.
    const glass = context.createLinearGradient(810, 170, 950, 440);
    if (lit) {
      glass.addColorStop(0, '#ffe9a8');
      glass.addColorStop(0.5, PALETTE.warmCore);
      glass.addColorStop(1, PALETTE.warm);
    } else {
      glass.addColorStop(0, '#2c3442');
      glass.addColorStop(1, PALETTE.glass);
    }
    context.fillStyle = glass;
    context.fillRect(810, 170, 140, 272);
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(880, 170);
    context.lineTo(880, 442);
    context.moveTo(810, 306);
    context.lineTo(950, 306);
    context.stroke();
    if (lit) {
      context.fillStyle = '#fff3cf';
      ellipse(880, 306, 26, 40);
      context.fillStyle = 'rgba(255, 243, 207, 0.5)';
      ellipse(880, 306, 44, 62);
    } else {
      // The dry wick, waiting.
      context.fillStyle = '#1a1c22';
      context.fillRect(872, 400, 16, 42);
    }
    // A faint reflection, so the glass reads as glass.
    context.fillStyle = 'rgba(255,255,255,0.10)';
    context.beginPath();
    context.moveTo(826, 170);
    context.lineTo(852, 170);
    context.lineTo(830, 442);
    context.lineTo(810, 442);
    context.closePath();
    context.fill();
  }

  function drawTomas(state) {
    const x = 1055;
    const bob = Math.sin(state.time * 1.1) * 1.5;
    // Peacoat, beard, cap: an old keeper who reads by silhouette.
    context.fillStyle = PALETTE.peacoat;
    roundRect(x - 34, 420 + bob, 68, 150, 16);
    context.fill();
    context.fillStyle = '#22303f';
    context.fillRect(x - 34, 500 + bob, 68, 10);
    // Legs and boots.
    context.fillStyle = '#1c1c22';
    context.fillRect(x - 26, 566, 18, 34);
    context.fillRect(x + 8, 566, 18, 34);
    // Head and white beard.
    context.fillStyle = PALETTE.skin;
    ellipse(x, 396 + bob, 20, 22);
    context.fillStyle = PALETTE.beard;
    context.beginPath();
    context.moveTo(x - 18, 402 + bob);
    context.quadraticCurveTo(x, 446 + bob, x + 18, 402 + bob);
    context.quadraticCurveTo(x, 414 + bob, x - 18, 402 + bob);
    context.fill();
    // Cap.
    context.fillStyle = '#22303f';
    ellipse(x, 378 + bob, 21, 9);
    context.fillRect(x - 21, 372 + bob, 42, 8);
    // His cane, planted beside him.
    context.strokeStyle = '#6b4a2f';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(x + 44, 430 + bob);
    context.lineTo(x + 44, 596);
    context.stroke();
    context.beginPath();
    context.arc(x + 44, 428 + bob, 8, Math.PI, 0);
    context.stroke();
  }

  function drawMira(state) {
    const mira = state.mira;
    const bob = mira.walking ? Math.abs(Math.sin(mira.bob)) * 5 : Math.sin(state.time * 1.4) * 1.2;
    const x = mira.x;
    const feet = FIELD.floorY - bob;
    // Boots, stepping when she walks.
    context.fillStyle = '#2c2118';
    const step = mira.walking ? Math.sin(mira.bob) * 8 : 0;
    context.fillRect(x - 16 + step, feet - 12, 12, 12);
    context.fillRect(x + 4 - step, feet - 12, 12, 12);
    // The yellow raincoat, flaring at the hem.
    context.fillStyle = PALETTE.coat;
    context.beginPath();
    context.moveTo(x - 20, feet - 12);
    context.quadraticCurveTo(x - 24, feet - 74, x - 12, feet - 88);
    context.lineTo(x + 12, feet - 88);
    context.quadraticCurveTo(x + 24, feet - 74, x + 20, feet - 12);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.coatDark;
    context.fillRect(x - 2, feet - 88, 4, 76);
    // Hood and the shadow of her face inside it.
    context.fillStyle = PALETTE.coat;
    ellipse(x, feet - 98, 17, 18);
    context.fillStyle = '#3a2418';
    ellipse(x + mira.facing * 4, feet - 96, 10, 11);
    context.fillStyle = PALETTE.skin;
    ellipse(x + mira.facing * 5, feet - 95, 6, 7);
    // Her satchel, slung at her hip.
    context.fillStyle = '#6b4a2f';
    roundRect(x - 26, feet - 52, 14, 18, 3);
    context.fill();
  }

  // ---- hotspots, cursor, and the little sparkles that say "usable" ----

  function drawGlints(state) {
    const pulse = 0.55 + Math.sin(state.time * 2.4) * 0.35;
    const spots = [
      { x: 880, y: 150, on: true },
      { x: 240, y: 512, on: !state.flags.chestOpen },
      { x: 1055, y: 372, on: true },
      { x: 485, y: 452, on: true },
      { x: 180, y: 130, on: true },
    ];
    for (const s of spots) {
      if (!s.on) continue;
      context.fillStyle = `rgba(255, 233, 168, ${pulse})`;
      const r = 3 + pulse * 2;
      context.beginPath();
      context.moveTo(s.x, s.y - r * 2);
      context.lineTo(s.x + r * 0.6, s.y - r * 0.6);
      context.lineTo(s.x + r * 2, s.y);
      context.lineTo(s.x + r * 0.6, s.y + r * 0.6);
      context.lineTo(s.x, s.y + r * 2);
      context.lineTo(s.x - r * 0.6, s.y + r * 0.6);
      context.lineTo(s.x - r * 2, s.y);
      context.lineTo(s.x - r * 0.6, s.y - r * 0.6);
      context.closePath();
      context.fill();
    }
  }

  function drawHover(state, ui) {
    if (!ui.hover) return;
    const h = ui.hover;
    context.strokeStyle = 'rgba(255, 233, 168, 0.9)';
    context.lineWidth = 2;
    context.setLineDash([6, 5]);
    roundRect(h.rect.x - 6, h.rect.y - 6, h.rect.w + 12, h.rect.h + 12, 10);
    context.stroke();
    context.setLineDash([]);
    // The label, naming what answers back.
    const label = state.selected
      ? `Use ${ITEMS[state.selected].name} on ${h.label.toLowerCase()}`
      : h.label;
    context.font = `13px ${UI_FONT}`;
    const w = context.measureText(label).width + 20;
    const lx = Math.max(8, Math.min(ui.mouse.x - w / 2, FIELD.width - w - 8));
    const ly = Math.max(8, ui.mouse.y - 34);
    context.fillStyle = 'rgba(12, 10, 18, 0.92)';
    roundRect(lx, ly, w, 26, 6);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    roundRect(lx, ly, w, 26, 6);
    context.stroke();
    context.fillStyle = PALETTE.text;
    context.textAlign = 'center';
    context.fillText(label, lx + w / 2, ly + 18);
    context.textAlign = 'left';
  }

  // ---- the inventory strip ----

  function drawItemIcon(itemId, cx, cy, size) {
    const s = size;
    if (itemId === 'key') {
      context.strokeStyle = PALETTE.brass;
      context.lineWidth = 4;
      context.beginPath();
      context.arc(cx - s * 0.18, cy - s * 0.1, s * 0.2, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.moveTo(cx - s * 0.02, cy + s * 0.02);
      context.lineTo(cx + s * 0.4, cy + s * 0.32);
      context.stroke();
      context.beginPath();
      context.moveTo(cx + s * 0.28, cy + s * 0.2);
      context.lineTo(cx + s * 0.28, cy + s * 0.36);
      context.moveTo(cx + s * 0.38, cy + s * 0.3);
      context.lineTo(cx + s * 0.38, cy + s * 0.42);
      context.stroke();
    } else if (itemId === 'flask') {
      context.fillStyle = '#7a9a6a';
      roundRect(cx - s * 0.2, cy - s * 0.28, s * 0.4, s * 0.62, 6);
      context.fill();
      context.fillStyle = '#5a7a4a';
      context.fillRect(cx - s * 0.08, cy - s * 0.42, s * 0.16, s * 0.16);
      context.fillStyle = 'rgba(255,255,255,0.35)';
      context.fillRect(cx - s * 0.14, cy - s * 0.2, s * 0.06, s * 0.4);
    } else if (itemId === 'matches') {
      context.fillStyle = '#a83c2a';
      roundRect(cx - s * 0.3, cy - s * 0.2, s * 0.6, s * 0.4, 3);
      context.fill();
      context.fillStyle = '#e8dcc0';
      context.fillRect(cx - s * 0.3, cy - s * 0.2, s * 0.6, s * 0.1);
      context.strokeStyle = '#e8dcc0';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(cx - s * 0.2, cy - s * 0.32);
      context.lineTo(cx - s * 0.1, cy - s * 0.22);
      context.moveTo(cx, cy - s * 0.34);
      context.lineTo(cx + s * 0.12, cy - s * 0.22);
      context.stroke();
    }
  }

  function drawInventory(state, ui) {
    const top = FIELD.uiTop + 10;
    context.fillStyle = 'rgba(0,0,0,0.35)';
    context.fillRect(0, FIELD.uiTop, FIELD.width, FIELD.height - FIELD.uiTop);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, FIELD.uiTop, FIELD.width, 2);
    // The slots, left to right in the order Mira carries them.
    const slots = ['key', 'flask', 'matches'];
    slots.forEach((itemId, i) => {
      const x = 912 + i * 108;
      const y = top;
      const held = state.inventory.includes(itemId);
      const selected = state.selected === itemId;
      context.fillStyle = selected ? 'rgba(255, 179, 71, 0.25)' : 'rgba(255,255,255,0.06)';
      roundRect(x, y, 96, 60, 8);
      context.fill();
      context.strokeStyle = selected ? PALETTE.warm : 'rgba(255,255,255,0.25)';
      context.lineWidth = selected ? 2 : 1;
      roundRect(x, y, 96, 60, 8);
      context.stroke();
      if (held) {
        drawItemIcon(itemId, x + 26, y + 30, 34);
        text(ITEMS[itemId].name, x + 48, y + 26, 12, PALETTE.text, 'left', UI_FONT);
        const blurb = itemId === 'key' ? 'Chest key' : itemId === 'flask' ? 'Lamp oil' : 'Dry matches';
        text(blurb, x + 48, y + 44, 11, PALETTE.muted, 'left', UI_FONT);
      } else {
        text('—', x + 48, y + 36, 14, PALETTE.muted, 'left', UI_FONT);
      }
      if (ui.hoverItem === itemId) {
        context.strokeStyle = 'rgba(255, 233, 168, 0.9)';
        context.lineWidth = 2;
        roundRect(x - 2, y - 2, 100, 64, 9);
        context.stroke();
      }
    });
  }

  // ---- the dialogue box ----

  function drawDialogue(state) {
    const line = state.dialogue[state.dialogueIndex] ?? null;
    const top = FIELD.uiTop + 8;
    context.fillStyle = PALETTE.panel;
    roundRect(20, top, 872, 64, 10);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    roundRect(20, top, 872, 64, 10);
    context.stroke();
    if (line === null) {
      const hint = state.flags.lit
        ? 'The light burns. Click anywhere to play again.'
        : state.selected
          ? `${ITEMS[state.selected].name} in hand — click a hotspot to use it, or press Esc to put it away.`
          : 'Click a sparkling hotspot to walk over and look. Click an item, then a hotspot, to use it.';
      text(hint, 40, top + 38, 14, PALETTE.muted, 'left');
      return;
    }
    const shown = line.text.slice(0, Math.floor(state.dialogueShown));
    if (line.speaker !== '') {
      text(line.speaker, 40, top + 24, 13, PALETTE.warm, 'left', UI_FONT);
    }
    const lines = wrapText(context, shown, 832, 16);
    lines.forEach((l, i) => text(l, 40, top + 46 + i * 20, 16, PALETTE.text, 'left'));
    if (state.dialogueShown >= line.text.length) {
      text('▸ click to continue', 872, top + 52, 11, PALETTE.muted, 'right', UI_FONT);
    }
  }

  function drawMute(ui) {
    context.fillStyle = 'rgba(12, 10, 18, 0.7)';
    roundRect(MUTE_RECT.x, MUTE_RECT.y, MUTE_RECT.w, MUTE_RECT.h, 8);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    roundRect(MUTE_RECT.x, MUTE_RECT.y, MUTE_RECT.w, MUTE_RECT.h, 8);
    context.stroke();
    context.fillStyle = ui.soundOn ? PALETTE.text : PALETTE.muted;
    context.beginPath();
    context.moveTo(1240, 24);
    context.lineTo(1240, 36);
    context.lineTo(1246, 36);
    context.lineTo(1252, 42);
    context.lineTo(1252, 18);
    context.lineTo(1246, 24);
    context.closePath();
    context.fill();
    if (!ui.soundOn) {
      context.strokeStyle = '#e5534b';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(1256, 24);
      context.lineTo(1264, 36);
      context.moveTo(1264, 24);
      context.lineTo(1256, 36);
      context.stroke();
    }
  }

  // ---- the screens ----

  function drawTitle(state) {
    drawRoom(state);
    drawDesk(state);
    drawChest(state);
    drawLantern(state);
    drawTomas(state);
    drawMira(state);
    context.fillStyle = 'rgba(8, 8, 16, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.floorY);
    text('THE LAST LIGHT', 640, 250, 64, '#f2ead8', 'center');
    text('OF GULL ROCK', 640, 318, 64, PALETTE.warm, 'center');
    text('A point-and-click tale — one foggy night, one dark lantern, one apprentice.', 640, 360, 18, PALETTE.muted, 'center');
    const pulse = 0.6 + Math.sin(state.time * 2) * 0.4;
    context.fillStyle = `rgba(242, 234, 216, ${pulse})`;
    context.font = `16px ${UI_FONT}`;
    context.textAlign = 'center';
    context.fillText('Click anywhere to begin', 640, 430);
    context.textAlign = 'left';
  }

  function drawEnding(state) {
    drawRoom(state);
    drawDesk(state);
    drawChest(state);
    drawLantern(state);
    drawTomas(state);
    drawMira(state);
    context.fillStyle = 'rgba(8, 8, 16, 0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(290, 220, 700, 220, 14);
    context.fill();
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 2;
    roundRect(290, 220, 700, 220, 14);
    context.stroke();
    text('THE LIGHT BURNS', 640, 290, 40, PALETTE.warm, 'center');
    text('The Marenna turns for home. Somewhere out in the fog,', 640, 340, 18, PALETTE.text, 'center');
    text('a ship’s bell answers.', 640, 366, 18, PALETTE.text, 'center');
    const pulse = 0.6 + Math.sin(state.time * 2) * 0.4;
    context.fillStyle = `rgba(242, 234, 216, ${pulse})`;
    context.font = `15px ${UI_FONT}`;
    context.textAlign = 'center';
    context.fillText('Thank you for playing — click to keep the light', 640, 412);
    context.textAlign = 'left';
  }

  function draw(state, screen, ui) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, view.width, view.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      drawTitle(state);
    } else if (screen === SCREEN_OVER) {
      drawEnding(state);
    } else {
      drawRoom(state);
      drawDesk(state);
      drawChest(state);
      drawLantern(state);
      drawTomas(state);
      drawMira(state);
      drawGlints(state);
      drawHover(state, ui);
      drawDialogue(state);
      drawInventory(state, ui);
      drawMute(ui);
      if (screen === SCREEN_PAUSED) {
        context.fillStyle = 'rgba(8, 8, 16, 0.6)';
        context.fillRect(0, 0, FIELD.width, FIELD.height);
        text('PAUSED', 640, 350, 44, PALETTE.text, 'center');
        text('Press P or click to carry on.', 640, 392, 16, PALETTE.muted, 'center');
      }
    }
    context.setTransform(1, 0, 0, 1, 0, 0);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize, toLogical: logicalFromClient, view };
}
