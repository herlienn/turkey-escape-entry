// Gobble Dash — tuning, palette and world layout.
// One clear job: every number the game balances on lives here, so tuning
// never means hunting through the simulation or the renderer.
export const VIEW = { width: 960, height: 540 };
export const STEP = 1 / 60;
export const GRAVITY = 1900;
export const GROUND_Y = 470;
export const WORLD_WIDTH = 5600;
export const GATE_X = 5520;
export const BEST_KEY = 'gobble-dash-best';

export const PLAYER = {
  width: 44,
  height: 52,
  walkSpeed: 245,
  dashSpeed: 430,
  dashTime: 0.28,
  dashCooldown: 1.2,
  jumpSpeed: 640,
  coyoteTime: 0.1,
  jumpBuffer: 0.12,
  startX: 120,
};

export const FARMER = {
  width: 46,
  height: 80,
  patrolSpeed: 72,
  chaseSpeed: 256,
  chaseStamina: 4.0,
  windedTime: 2.2,
  hurrySpeed: 305,
  visionRange: 430,
  visionClose: 45,
  suspectTime: 0.45,
  loseSightTime: 2.2,
  searchTime: 3.0,
};

export const ZONES = [
  { name: 'THE FARMYARD', from: 0, to: 1800, skyTop: '#f7b267', skyBottom: '#f4845f', hill: '#c97b4a', far: '#8a5a3b' },
  { name: 'THE ORCHARD', from: 1800, to: 3600, skyTop: '#f2a65a', skyBottom: '#e07a5f', hill: '#b06a42', far: '#7d4a33' },
  { name: 'THE KITCHEN', from: 3600, to: 5000, skyTop: '#e9c46a', skyBottom: '#d98e4a', hill: '#9c6644', far: '#6e4426' },
  { name: 'THE FOREST GATE', from: 5000, to: 5600, skyTop: '#f4a261', skyBottom: '#e76f51', hill: '#7d5a3c', far: '#4f3a26' },
];

export const PALETTE = {
  ground: '#7a4a21',
  groundTop: '#a9743f',
  grass: '#c98a3d',
  turkeyBody: '#8b5a2b',
  turkeyBelly: '#c98d4e',
  turkeyWing: '#6e4218',
  tailA: '#d95d39',
  tailB: '#f2a541',
  tailC: '#7a4a21',
  wattle: '#d62828',
  beak: '#f4a259',
  farmerShirt: '#c0392b',
  farmerOveralls: '#2e5fa3',
  farmerHat: '#e9c46a',
  farmerSkin: '#f0c297',
  hay: '#e9c46a',
  hayDark: '#c9a227',
  pumpkin: '#e76f1f',
  oven: '#3d3d3d',
  ovenGlow: '#ff7b00',
  knife: '#dfe6ee',
  hud: '#fff7e6',
  hudDark: '#4a2c14',
};
