// Gobble Dash — the world: level, physics, the farmer, hazards, pickups.
// One clear job: advance the simulation one fixed step at a time and report
// what happened (hits, catches, zone changes, escapes) as event bits, so
// the renderer and the sound never have to know how the rules work.
import { FARMER, GATE_X, GRAVITY, GROUND_Y, PALETTE, PLAYER, STEP, WORLD_WIDTH, ZONES } from './config.js';
import { createRandom } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_CAUGHT = 2;
export const EVENT_OVER = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_ZONE = 16;
export const EVENT_PICKUP = 32;
export const EVENT_ALERT = 64;
export const EVENT_HIDE = 128;

export const FARMER_PATROL = 'patrol';
export const FARMER_SUSPECT = 'suspect';
export const FARMER_CHASE = 'chase';
export const FARMER_SEARCH = 'search';
export const FARMER_RETURN = 'return';
export const FARMER_WINDED = 'winded';

function zoneAt(x) {
  for (const zone of ZONES) {
    if (x >= zone.from && x < zone.to) return zone;
  }
  return ZONES[ZONES.length - 1];
}

function zoneIndexAt(x) {
  for (let i = 0; i < ZONES.length; i += 1) {
    if (x >= ZONES[i].from && x < ZONES[i].to) return i;
  }
  return ZONES.length - 1;
}

// The farm, built once per seed: fences to jump, mud to wade, haystacks to
// hide in, corn to grab, and in the kitchen an oven and knife traps.
function buildLevel(random) {
  const fences = [700, 1100, 1500].map((x) => ({ x, w: 46, h: 64 }));
  const crates = [2100, 2620, 3100].map((x) => ({ x, w: 56, h: 58 }));
  const counters = [
    { x: 3760, w: 110, top: 396 },
    { x: 4300, w: 130, top: 388 },
    { x: 4620, w: 130, top: 388 },
  ];
  const mud = [
    { x: 900, w: 120 },
    { x: 2400, w: 140 },
  ];
  const hides = [
    { x: 480, w: 90, kind: 'hay' },
    { x: 1290, w: 90, kind: 'hay' },
    { x: 2000, w: 90, kind: 'hay' },
    { x: 2830, w: 90, kind: 'hay' },
    { x: 3380, w: 90, kind: 'hay' },
    { x: 5200, w: 100, kind: 'bush' },
    { x: 5360, w: 100, kind: 'bush' },
  ];
  const oven = { x: 3900, w: 170, h: 88 };
  const knifeTraps = [4150, 4450, 4760, 4950].map((x) => ({ x, armed: false, timer: 0, knifeY: -100, state: 'idle' }));
  const pickups = [];
  for (let i = 0; i < 26; i += 1) {
    const x = 350 + i * 195 + random.range(-30, 30);
    pickups.push({ x, y: GROUND_Y - (random.chance(0.35) ? 120 : 46), kind: 'corn', taken: false });
  }
  pickups.push({ x: 1650, y: GROUND_Y - 46, kind: 'pie', taken: false });
  pickups.push({ x: 3500, y: GROUND_Y - 46, kind: 'pie', taken: false });
  pickups.push({ x: 4900, y: GROUND_Y - 46, kind: 'pie', taken: false });
  pickups.push({ x: 2900, y: GROUND_Y - 130, kind: 'feather', taken: false });
  pickups.push({ x: 5100, y: GROUND_Y - 130, kind: 'feather', taken: false });
  return { fences, crates, counters, mud, hides, oven, knifeTraps, pickups };
}

export function createWorld(seed) {
  const random = createRandom(seed);
  let level = buildLevel(random);
  const state = {
    time: 0,
    over: false,
    escaped: false,
    lives: 3,
    score: 0,
    pickupScore: 0,
    maxX: PLAYER.startX,
    zoneIndex: 0,
    banner: '',
    bannerTimer: 0,
    player: {
      x: PLAYER.startX,
      y: GROUND_Y,
      vx: 0,
      vy: 0,
      width: PLAYER.width,
      height: PLAYER.height,
      facing: 1,
      onGround: true,
      coyote: 0,
      jumpBuffer: 0,
      dashTime: 0,
      dashCooldown: 0,
      hidden: false,
      hideSpot: null,
      invuln: 0,
      stumble: 0,
      runPhase: 0,
      moving: false,
    },
    farmer: {
      x: 60,
      y: GROUND_Y,
      width: FARMER.width,
      height: FARMER.height,
      dir: -1,
      state: FARMER_PATROL,
      stateTimer: 0,
      home: 60,
      lastSeenX: 60,
      loseTimer: 0,
      walkPhase: 0,
      hurry: false,
    },
    cameraX: 0,
    danger: 0,
    particles: [],
  };

  function reset() {
    // Rebuild the level from the same seed, so pickups, traps and the
    // farmer all come back exactly as a fresh world: a restart must never
    // inherit a half-eaten farm.
    level = buildLevel(createRandom(seed));
    const fresh = createWorld(seed);
    for (const key of Object.keys(fresh.state)) state[key] = fresh.state[key];
    state.zoneIndex = 0;
    state.banner = 'THE FARMYARD';
    state.bannerTimer = 2.2;
  }

  function spawnParticles(x, y, kind, count) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x: x + random.range(-14, 14),
        y: y + random.range(-10, 10),
        vx: random.range(-90, 90),
        vy: random.range(-160, -20),
        life: random.range(0.3, 0.8),
        maxLife: 0.8,
        kind,
        size: random.range(3, 7),
      });
    }
  }

  function hurtPlayer(events, fromX) {
    if (state.player.invuln > 0 || state.over) return events;
    state.lives -= 1;
    state.player.invuln = 1.6;
    state.player.vy = -340;
    state.player.vx = fromX < state.player.x ? 300 : -300;
    state.player.y = Math.min(state.player.y, GROUND_Y);
    state.player.onGround = false;
    state.player.hidden = false;
    state.player.hideSpot = null;
    spawnParticles(state.player.x, state.player.y - 30, 'feather', 14);
    if (state.lives <= 0) {
      state.over = true;
      return events | EVENT_HIT | EVENT_CAUGHT | EVENT_OVER;
    }
    return events | EVENT_HIT | EVENT_CAUGHT;
  }

  function farmerSeesPlayer() {
    const p = state.player;
    const f = state.farmer;
    if (p.hidden) return false;
    // A three-second grace at the start: the farmer is still finishing
    // breakfast while Gus gets moving.
    if (state.time < 3) return false;
    const dx = p.x - f.x;
    const dy = p.y - f.y;
    if (Math.abs(dx) > FARMER.visionRange || Math.abs(dy) > 150) return false;
    // Bumping into him is always noticed; otherwise he must be facing you.
    if (Math.abs(dx) < FARMER.visionClose) return true;
    return (dx > 0) === (f.dir > 0);
  }

  function updateFarmer(dt, events) {
    const f = state.farmer;
    const p = state.player;
    const zoneBoost = 1 + zoneIndexAt(p.x) * 0.07;
    f.stateTimer += dt;
    f.walkPhase += dt * (f.state === FARMER_CHASE ? 11 : 6);

    const seen = farmerSeesPlayer();
    if (seen) {
      f.lastSeenX = p.x;
      f.loseTimer = 0;
    }

    if (f.state === FARMER_PATROL) {
      // Drift the patrol home so the farmer stays a threat behind the run.
      f.home = Math.max(120, Math.min(WORLD_WIDTH - 200, p.x - 420));
      const target = f.home + Math.sin(state.time * 0.35) * 240;
      const dir = target > f.x ? 1 : -1;
      f.dir = dir;
      f.x += dir * FARMER.patrolSpeed * zoneBoost * dt;
      const gap = p.x - f.x;
      if (gap > 780) {
        f.hurry = true;
        f.x += FARMER.hurrySpeed * dt;
      } else if (gap < 480) {
        f.hurry = false;
      }
      if (seen) {
        f.state = FARMER_SUSPECT;
        f.stateTimer = 0;
        events |= EVENT_ALERT;
      }
    } else if (f.state === FARMER_SUSPECT) {
      if (!seen) {
        f.state = FARMER_PATROL;
        f.stateTimer = 0;
      } else if (f.stateTimer > FARMER.suspectTime) {
        f.state = FARMER_CHASE;
        f.stateTimer = 0;
      }
    } else if (f.state === FARMER_CHASE) {
      const dir = p.x > f.x ? 1 : -1;
      f.dir = dir;
      f.x += dir * FARMER.chaseSpeed * zoneBoost * dt;
      // A long chase winds him: he stops to catch his breath, and Gus
      // gets a real chance to break away.
      if (f.stateTimer > FARMER.chaseStamina) {
        f.state = FARMER_WINDED;
        f.stateTimer = 0;
      }
      if (!seen) {
        f.loseTimer += dt;
        if (f.loseTimer > FARMER.loseSightTime) {
          f.state = FARMER_SEARCH;
          f.stateTimer = 0;
        }
      } else {
        f.loseTimer = 0;
      }
      if (Math.abs(p.x - f.x) < 40 && Math.abs(p.y - f.y) < 80 && !p.hidden) {
        events = hurtPlayer(events, f.x);
        if (!state.over) {
          f.state = FARMER_SEARCH;
          f.stateTimer = 0;
          f.lastSeenX = p.x;
        }
      }
    } else if (f.state === FARMER_WINDED) {
      // Bent over, hands on knees, puffing. Then back to searching.
      if (f.stateTimer > FARMER.windedTime) {
        f.state = FARMER_SEARCH;
        f.stateTimer = 0;
      }
      if (seen) {
        f.state = FARMER_SUSPECT;
        f.stateTimer = 0;
        events |= EVENT_ALERT;
      }
    } else if (f.state === FARMER_SEARCH) {
      const target = f.lastSeenX + Math.sin(f.stateTimer * 1.6) * 90;
      const dir = target > f.x ? 1 : -1;
      f.dir = dir;
      f.x += dir * FARMER.patrolSpeed * 1.4 * dt;
      if (seen) {
        f.state = FARMER_SUSPECT;
        f.stateTimer = 0;
        events |= EVENT_ALERT;
      } else if (f.stateTimer > FARMER.searchTime) {
        f.state = FARMER_RETURN;
        f.stateTimer = 0;
      }
    } else if (f.state === FARMER_RETURN) {
      f.home = Math.max(120, Math.min(WORLD_WIDTH - 200, p.x - 420));
      const dir = f.home > f.x ? 1 : -1;
      f.dir = dir;
      f.x += dir * FARMER.patrolSpeed * 1.6 * dt;
      if (Math.abs(f.x - f.home) < 40) {
        f.state = FARMER_PATROL;
        f.stateTimer = 0;
      }
      if (seen) {
        f.state = FARMER_SUSPECT;
        f.stateTimer = 0;
        events |= EVENT_ALERT;
      }
    }
    f.x = Math.max(40, Math.min(WORLD_WIDTH - 40, f.x));
    return events;
  }

  function step(dt, input) {
    if (state.over || state.escaped) return 0;
    let events = 0;
    state.time += dt;
    const p = state.player;

    if (state.bannerTimer > 0) state.bannerTimer -= dt;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.stumble > 0) p.stumble -= dt;

    // Hiding: only inside a haystack or a bush, only on the ground.
    const spot = level.hides.find((h) => p.x > h.x - 10 && p.x < h.x + h.w + 10);
    if (input.hide && spot && p.onGround && !p.hidden) {
      p.hidden = true;
      p.hideSpot = spot;
      p.x = spot.x + spot.w / 2;
      events |= EVENT_HIDE;
    }
    if (p.hidden) {
      if (!input.hide || input.left || input.right || input.jump) {
        p.hidden = false;
        p.hideSpot = null;
      } else {
        p.vx = 0;
        p.vy = 0;
      }
    }

    if (!p.hidden) {
      // Horizontal movement, with mud slowing the run and a stumble after
      // barging into a fence or a crate.
      let speed = PLAYER.walkSpeed;
      const inMud = level.mud.some((m) => p.x > m.x && p.x < m.x + m.w && p.onGround);
      if (inMud) speed *= 0.65;
      if (p.stumble > 0) speed *= 0.45;
      if (input.dash && p.dashCooldown <= 0 && p.dashTime <= 0) {
        p.dashTime = PLAYER.dashTime;
        p.dashCooldown = PLAYER.dashCooldown;
      }
      if (p.dashTime > 0) {
        p.dashTime -= dt;
        p.vx = p.facing * PLAYER.dashSpeed;
      } else if (input.left && !input.right) {
        p.vx = -speed;
        p.facing = -1;
      } else if (input.right && !input.left) {
        p.vx = speed;
        p.facing = 1;
      } else {
        p.vx = 0;
      }

      if (input.jump) p.jumpBuffer = PLAYER.jumpBuffer;
      else if (p.jumpBuffer > 0) p.jumpBuffer -= dt;
      if (p.onGround) p.coyote = PLAYER.coyoteTime;
      else if (p.coyote > 0) p.coyote -= dt;
      if (p.jumpBuffer > 0 && p.coyote > 0) {
        p.vy = -PLAYER.jumpSpeed;
        p.onGround = false;
        p.coyote = 0;
        p.jumpBuffer = 0;
      }

      p.vy += GRAVITY * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.x = Math.max(20, Math.min(WORLD_WIDTH - 20, p.x));

      // Ground and counter tops.
      p.onGround = false;
      if (p.y >= GROUND_Y) {
        p.y = GROUND_Y;
        p.vy = 0;
        p.onGround = true;
      }
      for (const c of level.counters) {
        if (p.vy >= 0 && p.x > c.x - 10 && p.x < c.x + c.w + 10 && p.y >= c.top && p.y - p.vy * dt <= c.top + 4) {
          p.y = c.top;
          p.vy = 0;
          p.onGround = true;
        }
      }

      // Fences and crates: land on top, or barge in and stumble.
      const blocks = [...level.fences, ...level.crates];
      for (const b of blocks) {
        const top = GROUND_Y - b.h;
        if (p.x + p.width / 2 > b.x && p.x - p.width / 2 < b.x + b.w) {
          if (p.vy >= 0 && p.y >= top && p.y - p.vy * dt <= top + 6) {
            p.y = top;
            p.vy = 0;
            p.onGround = true;
          } else if (p.y > top + 8 && p.onGround) {
            p.x = p.vx > 0 ? b.x - p.width / 2 : b.x + b.w + p.width / 2;
            if (p.stumble <= 0) {
              p.stumble = 0.55;
              spawnParticles(p.x, p.y - 20, 'dust', 6);
            }
          }
        }
      }

      p.moving = Math.abs(p.vx) > 10 && p.onGround;
      if (p.moving) p.runPhase += dt * 11;
      if (p.onGround && p.moving && random.next() < 0.02) {
        spawnParticles(p.x, GROUND_Y, 'dust', 1);
      }
    }

    // Pickups.
    for (const item of level.pickups) {
      if (item.taken) continue;
      if (Math.abs(p.x - item.x) < 34 && Math.abs(p.y - 26 - item.y) < 46) {
        item.taken = true;
        state.pickupScore += item.kind === 'corn' ? 10 : item.kind === 'pie' ? 25 : 50;
        spawnParticles(item.x, item.y, 'spark', 8);
        events |= EVENT_PICKUP;
      }
    }

    // The oven burns anyone who touches it.
    const oven = level.oven;
    if (!p.hidden && p.x + 18 > oven.x && p.x - 18 < oven.x + oven.w && p.y > GROUND_Y - oven.h - 6) {
      events = hurtPlayer(events, oven.x + oven.w / 2);
    }

    // Kitchen knife traps: a glint warns, then a knife drops where you stand.
    for (const trap of level.knifeTraps) {
      if (trap.state === 'idle' && Math.abs(p.x - trap.x) < 220 && p.x > 3600) {
        trap.state = 'warn';
        trap.timer = 0.35;
      } else if (trap.state === 'warn') {
        trap.timer -= dt;
        if (trap.timer <= 0) {
          trap.state = 'falling';
          trap.knifeY = 60;
        }
      } else if (trap.state === 'falling') {
        trap.knifeY += 900 * dt;
        if (trap.knifeY >= GROUND_Y - 46) {
          trap.knifeY = GROUND_Y - 46;
          trap.state = 'stuck';
          trap.timer = 2.2;
        }
        if (!p.hidden && Math.abs(p.x - trap.x) < 20 && p.y > trap.knifeY - 10) {
          events = hurtPlayer(events, trap.x);
          trap.state = 'stuck';
          trap.timer = 2.2;
        }
      } else if (trap.state === 'stuck') {
        trap.timer -= dt;
        if (trap.timer <= 0) {
          trap.state = 'idle';
          trap.knifeY = -100;
        }
      }
    }

    events = updateFarmer(dt, events);

    // Score, distance, zone banners, the gate.
    if (p.x > state.maxX) state.maxX = p.x;
    state.score = Math.floor(state.maxX / 10) + state.pickupScore;
    const zi = zoneIndexAt(p.x);
    if (zi !== state.zoneIndex) {
      state.zoneIndex = zi;
      state.banner = zoneAt(p.x).name;
      state.bannerTimer = 2.4;
      events |= EVENT_ZONE;
    }
    if (p.x >= GATE_X) {
      state.escaped = true;
      state.over = true;
      spawnParticles(p.x, p.y - 30, 'feather', 20);
      return events | EVENT_ESCAPED | EVENT_OVER;
    }

    // Camera follows the turkey, clamped to the world.
    const targetCam = Math.max(0, Math.min(WORLD_WIDTH - 960, p.x - 380));
    state.cameraX += (targetCam - state.cameraX) * Math.min(1, dt * 6);

    // Danger glow while the farmer chases.
    const want = state.farmer.state === FARMER_CHASE ? 1 : state.farmer.state === FARMER_SUSPECT ? 0.5 : 0;
    state.danger += (want - state.danger) * Math.min(1, dt * 4);

    // Particles fade.
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const part = state.particles[i];
      part.life -= dt;
      part.x += part.vx * dt;
      part.y += part.vy * dt;
      part.vy += 300 * dt;
      if (part.life <= 0) state.particles.splice(i, 1);
    }
    return events;
  }

  return {
    state,
    // A getter, not a snapshot: reset() rebuilds the level, and readers
    // must see the rebuilt one.
    get level() {
      return level;
    },
    step,
    reset,
    zoneAt,
    zoneIndexAt,
  };
}
