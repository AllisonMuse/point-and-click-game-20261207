// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is there.
// The game moves between four screens: title, play, paused and the ending. A click on the
// scene walks Mira there and acts on arrival; a click on an item picks it up, and a click on
// a hotspot with it in hand uses it there.
//
// ?seed=N fixes the fog and the waves. ?shot=start|play|use|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.
import { DONE_KEY, STEP } from './config.js';
import { createWorld, EVENT_END, EVENT_GAIN, EVENT_LIT } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld();
const renderer = createRenderer(canvas);
const sound = createSound();

function readDone() {
  try {
    return window.localStorage.getItem(DONE_KEY) === '1';
  } catch {
    return false;
  }
}

function saveDone() {
  try {
    window.localStorage.setItem(DONE_KEY, '1');
  } catch {
    // Storage can be off (private windows): the ending then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, {
      hover: null,
      hoverItem: null,
      mouse: { x: 0, y: 0 },
      soundOn: true,
    });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => renderer.toLogical(x, y));
  // A handle for playtesting in the browser console; the game never reads it.
  window.__world = world;
  let screen = SCREEN_TITLE;
  let done = readDone();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function begin() {
    world.reset();
    world.start();
    screen = SCREEN_PLAY;
    announce('Playing. Click a sparkling hotspot to walk over and look.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    done = true;
    saveDone();
    announce('The light burns. The Marenna turns for home.');
  }

  function handleEvents(events) {
    if (events & EVENT_LIT) sound.horn();
    else if (events & EVENT_GAIN) sound.chime();
    if (events & EVENT_END) endGame();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      sound.toggle();
      return;
    }
    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_CONFIRM) {
        sound.unlock();
        begin();
      }
      return;
    }
    if (screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) begin();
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
    if (screen === SCREEN_PAUSED) return;
    if (actions & ACTION_CONFIRM) {
      if (world.state.dialogue.length > 0) world.advanceDialogue();
      return;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    const clickedItem = input.takeClickedItem();
    if (clickedItem !== null && screen === SCREEN_PLAY) {
      sound.unlock();
      sound.click();
      world.clickItem(clickedItem);
    }
    const click = input.takeClick();
    if (click !== null) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        // A click anywhere begins (or restarts) the game; the click itself is spent.
        sound.unlock();
        begin();
      } else if (screen === SCREEN_PLAY) {
        sound.unlock();
        sound.click();
        handleEvents(world.clickScene(click.x, click.y));
      }
    }
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        handleEvents(world.step(STEP));
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, {
      hover: screen === SCREEN_PLAY ? input.hover() : null,
      hoverItem: screen === SCREEN_PLAY ? input.hoverItem() : null,
      mouse: input.mouse(),
      soundOn: sound.isOn(),
    });
  }

  // Leaving the tab pauses a running game rather than letting the fog drift unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('The Last Light of Gull Rock. Click anywhere to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
