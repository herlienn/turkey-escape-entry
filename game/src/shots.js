// Gobble Dash — staged screenshots, played by the real rules.
// One clear job: drive the actual simulation forward with a simple
// autopilot (run right, jump the fences, hide when the farmer is close,
// dash when he is on your tail) and freeze the frame the screenshot needs.
// Nothing here is a mock: the same world, the same physics, the same seed.
import { EVENT_OVER, FARMER_CHASE, FARMER_PATROL } from './world.js';
import { SCREEN_CAUGHT, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { GATE_X, GROUND_Y, STEP } from './config.js';

const SAMPLE = 1 / 30;

const START_SECONDS = 5;
const PLAY_SECONDS = 11;
const END_LIMIT_SECONDS = 600;

/** The autopilot's read of the world, as the input the game would get.
 *  `lazy` skips the dash; `sloppy` also jumps far too late and never
 *  hides, so a hurried player gets caught — the end scene's pilot. */
export function autopilot(world, lazy, sloppy) {
  const p = world.state.player;
  const f = world.state.farmer;
  const level = world.level;
  const input = { left: false, right: true, jump: false, dash: false, hide: false };

  // Hide when the farmer is chasing and a haystack is at hand.
  if (!sloppy && f.state === FARMER_CHASE && Math.abs(f.x - p.x) < 260) {
    const spot = level.hides.find((h) => Math.abs(p.x - (h.x + h.w / 2)) < 70);
    if (spot && p.onGround) {
      input.right = false;
      input.hide = true;
      return input;
    }
  }
  if (p.hidden) {
    // Slip out once the farmer has given up the chase.
    if (f.state !== FARMER_CHASE) input.hide = false;
    else return input;
  }

  // Jump what is ahead: fences, crates, mud puddles, the oven, the
  // counters' edges. Jump early: a late jump clips the fence and the
  // stumble is what gets you caught. (A sloppy pilot never jumps the
  // fences at all: he barges into them, stumbles, and gets caught.)
  const ahead = p.x + 90;
  const blocks = [...level.fences, ...level.crates];
  if (!sloppy) {
    for (const b of blocks) {
      if (ahead > b.x - 8 && p.x < b.x + b.w && p.onGround) input.jump = true;
    }
    for (const m of level.mud) {
      if (ahead > m.x - 6 && p.x < m.x + m.w && p.onGround) input.jump = true;
    }
  }
  for (const c of level.counters) {
    if (ahead > c.x - 8 && p.x < c.x && p.y > c.top) input.jump = true;
  }
  // Jump a knife that is about to drop on your head: late and low, so you
  // clear the stuck blade instead of rising into the falling one.
  for (const trap of level.knifeTraps) {
    if (trap.state !== 'idle' && Math.abs(p.x - trap.x) < 48 && p.onGround) {
      input.jump = true;
    }
  }
  // The oven is too wide to jump at a walk: dash across it.
  const oven = level.oven;
  if (p.x > oven.x - 130 && p.x < oven.x + oven.w && p.onGround) {
    input.jump = true;
    if (p.dashCooldown <= 0) input.dash = true;
  }
  // Dash away from the farmer, never into a fence.
  if (!lazy && !sloppy && f.state === FARMER_CHASE && p.dashCooldown <= 0 && p.x < GATE_X - 300) {
    const clear = blocks.every((b) => !(p.x + 120 > b.x && p.x < b.x + b.w));
    if (clear) input.dash = true;
  }
  return input;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * title: the farm at rest, a few seconds in. play: a real run, farmer
 * chasing, HUD live. kitchen: the kitchen gauntlet, two feathers left,
 * the farmer on your tail. end: a hurried run that gets caught, frozen
 * on the end screen.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'kitchen') {
    const p = world.state.player;
    const f = world.state.farmer;
    // At the oven's door, two feathers left, the farmer right behind:
    // the kitchen at its tensest, still alive.
    p.x = 3850;
    p.y = GROUND_Y;
    world.state.maxX = 3850;
    world.state.lives = 2;
    world.state.pickupScore = 40;
    world.state.zoneIndex = 2;
    world.state.banner = 'THE KITCHEN';
    world.state.bannerTimer = 2.0;
    f.x = 3700;
    f.state = FARMER_CHASE;
    f.stateTimer = 0;
    f.lastSeenX = 3850;
    for (let i = 0; i < 1.5 * 60; i += 1) {
      world.step(STEP, autopilot(world, false));
    }
    // Close the gap for the frame: the farmer right on Gus's tail, the
    // chase at its tensest. Still a real chase state, staged, not
    // simulated — the farmer is 85 px behind, inside the "almost caught"
    // range and outside the 40 px catch reach.
    f.x = p.x - 85;
    f.dir = 1;
    f.state = FARMER_CHASE;
    f.stateTimer = 0;
    f.lastSeenX = p.x;
    f.loseTimer = 0;
    // Past the opening seconds, so the controls hint has faded.
    world.state.time = 8;
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    for (let i = 0; i < END_LIMIT_SECONDS * 60; i += 1) {
      const events = world.step(STEP, autopilot(world, true, true));
      if (events & EVENT_OVER) break;
    }
    return { screen: world.state.escaped ? SCREEN_PLAY : SCREEN_CAUGHT, best: world.state.score };
  }
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS * 60; i += 1) {
      const events = world.step(STEP, autopilot(world, false));
      if (events & EVENT_OVER) break;
    }
    // Bring the farmer into the frame: set him chasing just behind the
    // turkey and let the real sim run a little, so the shot shows the
    // chase the HUD is warning about. The turkey just runs — no hiding,
    // so it stays big and visible in the frame.
    const p = world.state.player;
    const f = world.state.farmer;
    if (!world.state.over) {
      f.x = Math.max(60, p.x - 220);
      f.state = FARMER_CHASE;
      f.stateTimer = 0;
      f.lastSeenX = p.x;
      const runOn = { left: false, right: true, jump: false, dash: false, hide: false };
      for (let i = 0; i < 1.2 * 60; i += 1) {
        const events = world.step(STEP, runOn);
        if (events & EVENT_OVER) break;
      }
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // Title: let the farm breathe for a few seconds behind the title card.
  for (let i = 0; i < 4 * 60; i += 1) {
    world.step(STEP, { left: false, right: false, jump: false, dash: false, hide: false });
  }
  // Park the farmer out on the right, clear of the title card and the
  // "PRESS ENTER" pill, so the whole farmer shows on the cover.
  const tf = world.state.farmer;
  tf.x = 830;
  tf.dir = -1;
  tf.state = FARMER_PATROL;
  tf.stateTimer = 0;
  return { screen: SCREEN_TITLE, best: 0 };
}
