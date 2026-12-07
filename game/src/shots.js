// The screenshot scenes behind ?shot=start|play|use|end. Each one plays the real rules
// forward from a fresh world — real clicks, real walks, real dialogue — so the frame is what
// a short game really looks like, and the same seed always gives the same frame. The dialogue
// is typed out in full for the shot, so the line reads at a glance.
import { HOTSPOTS, STEP } from './config.js';

const MAX_STEPS = 60 * 30;

/** Advance the dialogue until nothing is showing (a click on a hotspot while a line is up
 * only answers the line, so the driver clears it first). */
function dismiss(world) {
  for (let i = 0; i < 10 && world.currentLine() !== null; i += 1) world.advanceDialogue();
}

/** Step the world until Mira has arrived wherever she was sent, or the cap runs out. */
function driveTo(world, x, y) {
  dismiss(world);
  world.clickScene(x, y);
  for (let i = 0; i < MAX_STEPS; i += 1) {
    world.step(STEP);
    if (!world.state.order.active) return;
  }
}

/** Finish typing the line now showing, so the screenshot shows the whole line. */
function finishLine(world) {
  const line = world.currentLine();
  if (line !== null) world.state.dialogueShown = line.text.length;
}

function centre(hotspotId) {
  const r = HOTSPOTS[hotspotId].rect;
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

/** Set `world` to the named scene and return the screen to draw over it. */
export function stageShot(name, world) {
  world.reset();
  world.start();
  finishLine(world);
  if (name === 'play') {
    // Mid-puzzle: Mira has walked to Old Tomas, and he is telling her where the matches are.
    const t = centre('tomas');
    driveTo(world, t.x, t.y);
    finishLine(world);
    return { screen: 'play' };
  }
  if (name === 'use') {
    // The turning point's first half: chest opened with the key, oil poured in the lantern.
    const c = centre('chest');
    world.state.selected = 'key';
    driveTo(world, c.x, c.y);
    world.advanceDialogue();
    finishLine(world);
    const l = centre('lantern');
    world.state.selected = 'flask';
    driveTo(world, l.x, l.y);
    finishLine(world);
    return { screen: 'play' };
  }
  if (name === 'end') {
    // The whole chain, played through: key, oil, match — the light burns and the room rests.
    const c = centre('chest');
    world.state.selected = 'key';
    driveTo(world, c.x, c.y);
    world.advanceDialogue();
    const l = centre('lantern');
    world.state.selected = 'flask';
    driveTo(world, l.x, l.y);
    world.advanceDialogue();
    world.state.selected = 'matches';
    driveTo(world, l.x, l.y);
    // Past the lighting line, past the ending line, into the ending panel: each advance
    // first finishes the line being typed, then moves on.
    world.advanceDialogue();
    finishLine(world);
    world.advanceDialogue();
    finishLine(world);
    world.advanceDialogue();
    for (let i = 0; i < 240; i += 1) world.step(STEP);
    return { screen: world.state.ended ? 'over' : 'play' };
  }
  // The start scene: the room at dusk, Mira waiting, the opening line on screen.
  return { screen: 'title' };
}
