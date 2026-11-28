// Gobble Dash — boot and the one loop.
// The game moves between five screens: title, play, paused, caught and
// escaped. Input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. Sound effects answer the
// world's events, and the best score is kept across visits.
//
// ?seed=N fixes the farm. ?shot=title|play|kitchen|end (with &seed=N)
// stages that scene instead of running the loop, paints it, and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { EVENT_ALERT, EVENT_CAUGHT, EVENT_ESCAPED, EVENT_HIDE, EVENT_HIT, EVENT_OVER, EVENT_PICKUP, EVENT_ZONE, createWorld } from './world.js';
import { BUTTONS, SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();

let screen = SCREEN_TITLE;
let best = readBest();
let paused = false;
let accumulator = 0;
let lastTime = performance.now();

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
    // Storage can be off: the best score then lasts this visit only.
  }
}

function setStatus(text) {
  status.textContent = text;
}

function startGame() {
  world.reset();
  screen = SCREEN_PLAY;
  audio.unlock();
  audio.gobble();
  setStatus('Gus is running! Outrun the farmer and reach the forest gate.');
}

function endGame(escaped) {
  screen = escaped ? SCREEN_ESCAPED : SCREEN_CAUGHT;
  if (world.state.score > best) {
    best = world.state.score;
    saveBest(best);
  }
  if (escaped) audio.win();
  else audio.caught();
  setStatus(escaped ? 'Gus escaped to the forest!' : 'Caught! The farmer got Gus.');
}

function handleEvents(events) {
  if (events & EVENT_PICKUP) audio.pickup();
  if (events & EVENT_ALERT) audio.alert();
  if (events & EVENT_HIDE) audio.hide();
  if (events & EVENT_ZONE) audio.gobble();
  if (events & EVENT_HIT) audio.hurt();
  if (events & EVENT_OVER) endGame(Boolean(events & EVENT_ESCAPED));
}

function inButton(x, y, button) {
  return Math.hypot(x - button.x, y - button.y) <= button.r;
}

function frame(now) {
  const inputState = input.read();
  if (inputState.mute) {
    const muted = audio.toggleMute();
    setStatus(muted ? 'Sound off.' : 'Sound on.');
  }

  if (shot) {
    // Staged screenshot mode: the frame is already painted below.
    return;
  }

  if (inputState.pause && screen !== SCREEN_TITLE) {
    if (screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      paused = true;
      setStatus('Paused.');
    } else if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      paused = false;
      setStatus('Gus is running!');
    }
  }

  if (screen === SCREEN_TITLE) {
    // The farm idles behind the title: the farmer patrols, Gus waits.
    const idle = { left: false, right: false, jump: false, dash: false, hide: false };
    world.step(STEP, idle);
    if (inputState.confirm || inputState.clicked) startGame();
  } else if (screen === SCREEN_PLAY && !paused) {
    const frameDt = Math.min(0.25, (now - lastTime) / 1000);
    accumulator += frameDt;
    while (accumulator >= STEP) {
      const stepInput = {
        left: inputState.left,
        right: inputState.right,
        hide: inputState.hide,
        jump: inputState.jump,
        dash: inputState.dash,
      };
      // Mouse buttons on the canvas: jump and hide.
      if (inputState.clicked) {
        if (inButton(inputState.clickX, inputState.clickY, BUTTONS.jump)) stepInput.jump = true;
        if (inButton(inputState.clickX, inputState.clickY, BUTTONS.hide)) stepInput.hide = true;
        if (inButton(inputState.clickX, inputState.clickY, BUTTONS.pause)) {
          screen = SCREEN_PAUSED;
          paused = true;
        }
      }
      const events = world.step(STEP, stepInput);
      handleEvents(events);
      accumulator -= STEP;
      if (screen !== SCREEN_PLAY) break;
    }
    if (inputState.restart) startGame();
  } else if (screen === SCREEN_PAUSED) {
    if (inputState.confirm || inputState.clicked) {
      screen = SCREEN_PLAY;
      paused = false;
    }
    if (inputState.restart) startGame();
  } else if (screen === SCREEN_CAUGHT || screen === SCREEN_ESCAPED) {
    if (inputState.restart || inputState.confirm || inputState.clicked) startGame();
  }

  lastTime = now;
  renderer.draw(world, screen, best);
  requestAnimationFrame(frame);
}

if (shot) {
  // One staged frame, painted twice so the canvas is settled, then the
  // flag a screenshot script waits for.
  const staged = stageShot(shot, world);
  screen = staged.screen;
  best = staged.best;
  renderer.draw(world, screen, best);
  renderer.draw(world, screen, best);
  window.__shotReady = true;
} else {
  renderer.draw(world, screen, best);
  requestAnimationFrame(frame);
}

// A small read-only handle for play-testing: the world, the screen and
// the best score, so a test can ask the game what happened.
window.__gobble = {
  world,
  screen: () => screen,
  best: () => best,
};
