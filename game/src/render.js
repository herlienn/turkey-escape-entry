// Gobble Dash — everything the player sees, drawn with canvas vectors.
// One clear job: paint the world, the turkey, the farmer, the HUD and the
// screens, in the 960 by 540 logical frame the game scales to the window.
// No images, no fonts from anywhere else: every shape is code.
import { GATE_X, GROUND_Y, PALETTE, VIEW, ZONES } from './config.js';
import { FARMER_CHASE, FARMER_SEARCH, FARMER_SUSPECT, FARMER_WINDED } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

// On-screen buttons, in logical coordinates, for mouse players.
export const BUTTONS = {
  jump: { x: 838, y: 452, r: 42, label: 'JUMP' },
  hide: { x: 736, y: 470, r: 32, label: 'HIDE' },
  pause: { x: 924, y: 34, r: 20, label: 'II' },
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 'bold'} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, color, outline, align, weight) {
  ctx.font = `${weight || 'bold'} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = outline;
  ctx.lineJoin = 'round';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fitCanvas() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.min(1280, window.innerWidth);
    const h = Math.min(720, window.innerHeight);
    const cw = Math.floor(w * dpr);
    const ch = Math.floor(h * dpr);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    const ox = (canvas.width - VIEW.width * scale) / 2;
    const oy = (canvas.height - VIEW.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
  }

  function drawSky(zone, camX, time) {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, zone.skyTop);
    grad.addColorStop(1, zone.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Low autumn sun and drifting clouds.
    ctx.fillStyle = '#fff3c4';
    ellipse(ctx, 830 - camX * 0.02, 84, 34, 34);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 + time * 12) % 1200) - 120 - camX * 0.05;
      const cy = 60 + i * 26;
      ellipse(ctx, cx, cy, 44, 16);
      ellipse(ctx, cx + 30, cy + 6, 34, 13);
    }
    // Rolling hills, two parallax layers.
    ctx.fillStyle = zone.far;
    ctx.beginPath();
    ctx.moveTo(0, 420);
    for (let x = 0; x <= VIEW.width; x += 60) {
      ctx.lineTo(x, 400 + Math.sin((x + camX * 0.3) * 0.008) * 22);
    }
    ctx.lineTo(VIEW.width, VIEW.height);
    ctx.lineTo(0, VIEW.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = zone.hill;
    ctx.beginPath();
    ctx.moveTo(0, 440);
    for (let x = 0; x <= VIEW.width; x += 60) {
      ctx.lineTo(x, 428 + Math.sin((x + camX * 0.6) * 0.011 + 2) * 16);
    }
    ctx.lineTo(VIEW.width, VIEW.height);
    ctx.lineTo(0, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }

  function drawKitchenInterior(camX, time) {
    // Indoors at last: a warm plaster wall, a window on the yard, pans
    // hanging over the stove and a shelf of jars. No sky in here.
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, '#e8b06a');
    grad.addColorStop(1, '#c98a4a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Window with the yard outside.
    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(110, 66, 220, 180);
    ctx.fillStyle = '#f7b267';
    ctx.fillRect(122, 78, 196, 156);
    ctx.fillStyle = '#fff3c4';
    ellipse(ctx, 288, 106, 17, 17);
    ctx.fillStyle = '#8a5a3b';
    ctx.beginPath();
    ctx.moveTo(122, 234);
    ctx.quadraticCurveTo(190, 178, 258, 234);
    ctx.quadraticCurveTo(296, 198, 318, 234);
    ctx.lineTo(122, 234);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8d6e63';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(220, 78);
    ctx.lineTo(220, 234);
    ctx.moveTo(122, 156);
    ctx.lineTo(318, 156);
    ctx.stroke();
    // Hanging pans.
    for (let i = 0; i < 3; i += 1) {
      const px = 520 + i * 110;
      ctx.strokeStyle = '#5d4037';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, 44);
      ctx.stroke();
      ctx.fillStyle = '#3d3d3d';
      ellipse(ctx, px, 76, 26, 26);
      ctx.fillStyle = '#6d6d6d';
      ellipse(ctx, px, 76, 17, 17);
    }
    // Shelf with jars.
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(600, 252, 280, 10);
    const jarColors = ['#d95d39', '#7cb342', '#f2a541'];
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = jarColors[i];
      roundRect(ctx, 630 + i * 80, 212, 44, 40, 6);
      ctx.fill();
      ctx.fillStyle = '#4a2c14';
      ctx.fillRect(638 + i * 80, 206, 28, 8);
    }
    // A "GOBBLE" sampler on the wall, crooked, below the window and
    // clear of the zone banner.
    ctx.save();
    ctx.translate(200, 300);
    ctx.rotate(-0.03);
    ctx.fillStyle = '#f4ead5';
    ctx.fillRect(-52, -26, 104, 52);
    ctx.strokeStyle = '#7a4a21';
    ctx.lineWidth = 3;
    ctx.strokeRect(-52, -26, 104, 52);
    text(ctx, 'GOBBLE!', 0, 0, 17, '#a93226');
    ctx.restore();
  }

  function drawGround(camX, zoneIndex) {
    const kitchen = zoneIndex === 2;
    ctx.fillStyle = kitchen ? '#b08954' : PALETTE.ground;
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.fillStyle = kitchen ? '#c9a06b' : PALETTE.groundTop;
    ctx.fillRect(0, GROUND_Y, VIEW.width, 10);
    if (kitchen) {
      // Checkered kitchen tiles.
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      const off = -Math.floor(camX / 60) * 60;
      for (let x = off; x < VIEW.width; x += 60) {
        for (let y = GROUND_Y + 10; y < VIEW.height; y += 30) {
          if (((x / 60 + y / 30) | 0) % 2 === 0) ctx.fillRect(x, y, 60, 30);
        }
      }
    } else {
      ctx.fillStyle = PALETTE.grass;
      for (let x = -Math.floor(camX / 90) * 90; x < VIEW.width; x += 90) {
        ctx.fillRect(x + 20, GROUND_Y + 14, 26, 4);
        ctx.fillRect(x + 52, GROUND_Y + 30, 20, 4);
      }
    }
  }

  function drawBarn(camX) {
    const x = 40 - camX;
    if (x < -260 || x > VIEW.width + 40) return;
    ctx.fillStyle = '#a93226';
    ctx.fillRect(x, 300, 190, 170);
    ctx.fillStyle = '#7b241c';
    ctx.beginPath();
    ctx.moveTo(x - 12, 302);
    ctx.lineTo(x + 95, 232);
    ctx.lineTo(x + 202, 302);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4ead5';
    ctx.fillRect(x + 62, 380, 66, 90);
    ctx.strokeStyle = '#7b241c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 62, 380);
    ctx.lineTo(x + 128, 470);
    ctx.moveTo(x + 128, 380);
    ctx.lineTo(x + 62, 470);
    ctx.stroke();
    ctx.fillStyle = '#f4ead5';
    ellipse(ctx, x + 95, 330, 16, 16);
  }

  function drawTree(sx, baseY, size, autumn) {
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(sx - 5, baseY - 70 * size, 10, 70 * size);
    const colors = autumn ? ['#e76f1f', '#f2a541', '#d95d39'] : ['#5a7d3c', '#6b8e4e', '#4e6b31'];
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = colors[i % 3];
      ellipse(ctx, sx + (i - 1) * 22 * size, baseY - (86 + i * 18) * size, 30 * size, 24 * size);
    }
  }

  function drawHaystack(sx, baseY, w) {
    ctx.fillStyle = PALETTE.hayDark;
    ctx.beginPath();
    ctx.moveTo(sx, baseY);
    ctx.quadraticCurveTo(sx + w / 2, baseY - 92, sx + w, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.hay;
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(sx + 8 + i * (w / 5), baseY - 8);
      ctx.quadraticCurveTo(sx + 12 + i * (w / 5), baseY - 46, sx + 6 + i * (w / 5), baseY - 78);
      ctx.stroke();
    }
  }

  function drawPumpkin(sx, baseY, size) {
    ctx.fillStyle = PALETTE.pumpkin;
    ellipse(ctx, sx, baseY - 14 * size, 20 * size, 15 * size);
    ctx.fillStyle = '#c85a10';
    ctx.fillRect(sx - 2, baseY - 32 * size, 5, 8 * size);
    ctx.fillStyle = '#3d2812';
    ellipse(ctx, sx - 7 * size, baseY - 16 * size, 2, 3);
    ellipse(ctx, sx + 7 * size, baseY - 16 * size, 2, 3);
  }

  function drawOven(sx, baseY, time) {
    // The oven: a big steel box with a glowing door and a chimney.
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(sx, baseY - 132, 170, 132);
    ctx.fillStyle = '#4a4a4a';
    ctx.fillRect(sx + 8, baseY - 124, 154, 20);
    const flicker = 0.55 + Math.sin(time * 9) * 0.2 + Math.sin(time * 23) * 0.1;
    ctx.fillStyle = `rgba(255,123,0,${flicker.toFixed(2)})`;
    roundRect(ctx, sx + 22, baseY - 92, 126, 62, 8);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(sx + 22, baseY - 92, 126, 10);
    ctx.fillStyle = '#ffcf5c';
    ellipse(ctx, sx + 60, baseY - 58, 16, 8);
    ellipse(ctx, sx + 108, baseY - 58, 12, 6);
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(sx + 120, baseY - 168, 26, 40);
    ctx.fillStyle = '#ff7b00';
    ellipse(ctx, sx + 133, baseY - 170, 8, 5);
    text(ctx, 'HOT!', sx + 85, baseY - 142, 15, '#ffd166', 'center', 'black');
  }

  function drawKnifeTrap(trap, camX, time) {
    const sx = trap.x - camX;
    if (sx < -60 || sx > VIEW.width + 60) return;
    if (trap.state === 'warn') {
      const blink = Math.sin(time * 18) > 0 ? 1 : 0.25;
      ctx.fillStyle = `rgba(255,220,120,${blink})`;
      ctx.beginPath();
      ctx.moveTo(sx - 26, GROUND_Y);
      ctx.lineTo(sx, GROUND_Y - 46);
      ctx.lineTo(sx + 26, GROUND_Y);
      ctx.closePath();
      ctx.fill();
      text(ctx, '!', sx, GROUND_Y - 58, 26, '#ffdf6b', 'center', 'black');
    } else if (trap.state === 'falling' || trap.state === 'stuck') {
      const y = trap.knifeY;
      ctx.save();
      ctx.translate(sx, y);
      ctx.fillStyle = PALETTE.knife;
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(7, 6);
      ctx.lineTo(0, 20);
      ctx.lineTo(-7, 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(-4, -34, 8, 12);
      ctx.restore();
      if (trap.state === 'stuck') {
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx - 14, GROUND_Y);
        ctx.lineTo(sx + 14, GROUND_Y);
        ctx.stroke();
      }
    }
  }

  function drawPickup(item, camX, time) {
    const sx = item.x - camX;
    if (sx < -40 || sx > VIEW.width + 40) return;
    const bob = Math.sin(time * 3 + item.x * 0.05) * 4;
    const y = item.y + bob;
    if (item.kind === 'corn') {
      ctx.fillStyle = '#f7c948';
      ellipse(ctx, sx, y, 9, 15);
      ctx.fillStyle = '#d9a521';
      ctx.fillRect(sx - 6, y - 6, 12, 2);
      ctx.fillRect(sx - 6, y + 2, 12, 2);
      ctx.fillStyle = '#7cb342';
      ctx.beginPath();
      ctx.moveTo(sx - 8, y + 12);
      ctx.lineTo(sx - 16, y + 22);
      ctx.lineTo(sx - 2, y + 18);
      ctx.closePath();
      ctx.fill();
    } else if (item.kind === 'pie') {
      ctx.fillStyle = '#e07a2e';
      ctx.beginPath();
      ctx.moveTo(sx - 16, y + 10);
      ctx.lineTo(sx + 16, y + 10);
      ctx.lineTo(sx, y - 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f4ead5';
      ctx.fillRect(sx - 16, y + 8, 32, 5);
      ctx.fillStyle = '#8b2e1f';
      ellipse(ctx, sx, y - 2, 4, 4);
    } else {
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.moveTo(sx, y - 16);
      ctx.quadraticCurveTo(sx + 12, y, sx, y + 14);
      ctx.quadraticCurveTo(sx - 12, y, sx, y - 16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fff7ae';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, y - 10);
      ctx.lineTo(sx, y + 8);
      ctx.stroke();
    }
  }

  function drawTurkey(p, time) {
    const sx = p.x;
    const feetY = p.y;
    const blink = p.invuln > 0 && Math.floor(time * 12) % 2 === 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.35;
    if (p.dashTime > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 3;
      for (let i = 1; i <= 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(sx - p.facing * (18 + i * 14), feetY - 34);
        ctx.lineTo(sx - p.facing * (34 + i * 14), feetY - 34);
        ctx.stroke();
      }
    }
    if (p.hidden) {
      // Tucked inside the hay: only the head and the tail fan poke out.
      ctx.fillStyle = PALETTE.tailA;
      for (let i = -2; i <= 2; i += 1) {
        ctx.save();
        ctx.translate(sx, feetY - 26);
        ctx.rotate(i * 0.32);
        ctx.beginPath();
        ctx.ellipse(0, -16, 7, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = PALETTE.turkeyBody;
      ellipse(ctx, sx, feetY - 22, 13, 12);
      ctx.fillStyle = PALETTE.wattle;
      ellipse(ctx, sx + 8, feetY - 14, 3, 5);
      ctx.fillStyle = '#222';
      ellipse(ctx, sx + 6, feetY - 26, 2, 2);
      ctx.restore();
      return;
    }
    const bob = p.moving ? Math.sin(p.runPhase) * 3 : Math.sin(time * 2) * 1.5;
    const legSwing = p.moving ? Math.sin(p.runPhase) * 10 : 0;
    // Tail fan.
    const tailColors = [PALETTE.tailA, PALETTE.tailB, PALETTE.tailC, PALETTE.tailB, PALETTE.tailA];
    for (let i = -2; i <= 2; i += 1) {
      ctx.fillStyle = tailColors[i + 2];
      ctx.save();
      ctx.translate(sx - p.facing * 16, feetY - 30 + bob * 0.4);
      ctx.rotate(-p.facing * i * 0.34);
      ctx.beginPath();
      ctx.ellipse(-p.facing * 12, -8, 8, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Legs.
    ctx.strokeStyle = '#e8a13c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx - 6, feetY - 12);
    ctx.lineTo(sx - 6 + legSwing, feetY);
    ctx.moveTo(sx + 6, feetY - 12);
    ctx.lineTo(sx + 6 - legSwing, feetY);
    ctx.stroke();
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(ctx, sx, feetY - 26 + bob * 0.4, 22, 20);
    ctx.fillStyle = PALETTE.turkeyBelly;
    ellipse(ctx, sx + p.facing * 6, feetY - 20 + bob * 0.4, 12, 12);
    // Wing.
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.save();
    ctx.translate(sx - p.facing * 4, feetY - 28 + bob * 0.4);
    ctx.rotate(p.moving ? Math.sin(p.runPhase) * 0.4 : 0);
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 8, -0.4 * p.facing, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Head, beak, wattle, eye, bandana.
    const hx = sx + p.facing * 18;
    const hy = feetY - 48 + bob * 0.4;
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(ctx, hx, hy, 11, 11);
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(hx + p.facing * 8, hy - 2);
    ctx.lineTo(hx + p.facing * 20, hy + 2);
    ctx.lineTo(hx + p.facing * 8, hy + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ellipse(ctx, hx + p.facing * 10, hy + 9, 3.5, 6);
    ctx.fillStyle = '#222';
    ellipse(ctx, hx + p.facing * 4, hy - 3, 2.2, 2.2);
    ctx.fillStyle = '#d62828';
    ctx.fillRect(hx - 11, hy - 12, 22, 5);
    ctx.restore();
  }

  function drawFarmer(f, time) {
    const sx = f.x;
    const feetY = f.y;
    const swing = Math.sin(f.walkPhase) * 7;
    // Legs and boots.
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(sx - 6, feetY - 34);
    ctx.lineTo(sx - 6 + swing, feetY);
    ctx.moveTo(sx + 6, feetY - 34);
    ctx.lineTo(sx + 6 - swing, feetY);
    ctx.stroke();
    // Overalls.
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(sx - 14, feetY - 62, 28, 32);
    ctx.fillRect(sx - 14, feetY - 62, 8, 14);
    ctx.fillRect(sx + 6, feetY - 62, 8, 14);
    // Shirt.
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(sx - 15, feetY - 78, 30, 20);
    // Arms: one holds the net.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(sx + f.dir * 10, feetY - 72);
    ctx.lineTo(sx + f.dir * 26, feetY - 52 + Math.sin(time * 2) * 3);
    ctx.stroke();
    // The net, held out to catch a turkey.
    ctx.strokeStyle = '#8b5a2b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx + f.dir * 26, feetY - 52);
    ctx.lineTo(sx + f.dir * 44, feetY - 84);
    ctx.stroke();
    ctx.strokeStyle = '#cfd8dc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sx + f.dir * 50, feetY - 92, 12, 10, 0.5 * f.dir, 0, Math.PI * 2);
    ctx.stroke();
    // Head, beard, hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(ctx, sx, feetY - 86, 12, 12);
    ctx.fillStyle = '#e8e0d0';
    ellipse(ctx, sx + f.dir * 2, feetY - 76, 9, 6);
    ctx.fillStyle = '#222';
    ellipse(ctx, sx + f.dir * 5, feetY - 88, 2, 2);
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.moveTo(sx - 16, feetY - 94);
    ctx.lineTo(sx + 16, feetY - 94);
    ctx.lineTo(sx + 10, feetY - 106);
    ctx.lineTo(sx - 10, feetY - 106);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(sx - 20, feetY - 96, 40, 4);
    // Mood bubble.
    if (f.state === FARMER_CHASE) {
      outlinedText(ctx, '!', sx, feetY - 126, 30, '#ff5252', '#4a2c14');
    } else if (f.state === FARMER_SUSPECT || f.state === FARMER_SEARCH) {
      outlinedText(ctx, '?', sx, feetY - 126, 30, '#ffd166', '#4a2c14');
    } else if (f.state === FARMER_WINDED) {
      outlinedText(ctx, '...', sx, feetY - 126, 26, '#cfd8dc', '#4a2c14');
    }
  }

  function drawParticles(world) {
    for (const part of world.state.particles) {
      const sx = part.x - world.state.cameraX;
      const alpha = Math.max(0, part.life / part.maxLife);
      ctx.globalAlpha = alpha;
      if (part.kind === 'feather') ctx.fillStyle = '#f2a541';
      else if (part.kind === 'spark') ctx.fillStyle = '#ffe66d';
      else ctx.fillStyle = '#d9c1a3';
      ellipse(ctx, sx, part.y, part.size, part.size * 0.7);
    }
    ctx.globalAlpha = 1;
  }

  function drawProgress(world) {
    const w = 300;
    const x = (VIEW.width - w) / 2;
    const y = 14;
    ctx.fillStyle = 'rgba(74,44,20,0.75)';
    roundRect(ctx, x - 8, y - 6, w + 16, 26, 12);
    ctx.fill();
    ctx.fillStyle = '#5a3a1e';
    roundRect(ctx, x, y, w, 14, 7);
    ctx.fill();
    const progress = Math.min(1, world.state.maxX / GATE_X);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#f2a541');
    grad.addColorStop(1, '#7cb342');
    ctx.fillStyle = grad;
    if (progress > 0.01) {
      roundRect(ctx, x, y, Math.max(14, w * progress), 14, 7);
      ctx.fill();
    }
    // Turkey marker and farmer marker on the bar.
    const tx = x + w * progress;
    ctx.fillStyle = '#8b5a2b';
    ellipse(ctx, tx, y + 7, 7, 6);
    const fx = x + w * Math.min(1, world.state.farmer.x / GATE_X);
    ctx.fillStyle = '#2e5fa3';
    ellipse(ctx, fx, y + 7, 6, 6);
    text(ctx, 'FREEDOM', x + w + 10, y + 7, 11, PALETTE.hud, 'left');
  }

  function drawHUD(world, best) {
    ctx.fillStyle = 'rgba(74,44,20,0.72)';
    roundRect(ctx, 10, 8, 218, 62, 12);
    ctx.fill();
    text(ctx, `SCORE  ${world.state.score}`, 22, 26, 20, PALETTE.hud, 'left');
    text(ctx, `BEST  ${Math.max(best, world.state.score)}`, 22, 50, 14, '#ffd166', 'left');
    text(ctx, `DIST  ${Math.floor(world.state.maxX / 50)} m`, 150, 50, 14, PALETTE.hud, 'left');
    drawProgress(world);
    // Lives as feathers.
    for (let i = 0; i < 3; i += 1) {
      const lx = VIEW.width - 150 + i * 34;
      ctx.fillStyle = i < world.state.lives ? '#ffd700' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(lx, 18);
      ctx.quadraticCurveTo(lx + 11, 32, lx, 46);
      ctx.quadraticCurveTo(lx - 11, 32, lx, 18);
      ctx.closePath();
      ctx.fill();
    }
    // Zone name under the score panel: the top-right corner holds the low
    // autumn sun, and the name used to graze it.
    text(ctx, ZONES[world.state.zoneIndex].name, 22, 88, 13, PALETTE.hud, 'left');
    if (world.state.player.hidden) {
      ctx.fillStyle = 'rgba(124,179,66,0.9)';
      roundRect(ctx, VIEW.width / 2 - 52, 84, 104, 28, 14);
      ctx.fill();
      text(ctx, 'HIDDEN!', VIEW.width / 2, 98, 16, '#ffffff');
    }
    if (world.state.danger > 0.05) {
      const g = ctx.createRadialGradient(480, 270, 180, 480, 270, 520);
      g.addColorStop(0, 'rgba(214,40,40,0)');
      g.addColorStop(1, `rgba(214,40,40,${(0.35 * world.state.danger).toFixed(2)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      if (world.state.farmer.state === FARMER_CHASE) {
        outlinedText(ctx, 'RUN! THE FARMER IS ON YOU!', VIEW.width / 2, 122, 24, '#ff5252', '#4a2c14');
      }
    }
  }

  function drawButtons(screen) {
    if (screen !== SCREEN_PLAY) return;
    for (const key of ['jump', 'hide']) {
      const b = BUTTONS[key];
      ctx.fillStyle = 'rgba(74,44,20,0.55)';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,247,230,0.9)';
      ctx.lineWidth = 3;
      ctx.stroke();
      text(ctx, b.label, b.x, b.y, key === 'jump' ? 15 : 13, PALETTE.hud);
    }
    const pb = BUTTONS.pause;
    ctx.fillStyle = 'rgba(74,44,20,0.55)';
    ctx.beginPath();
    ctx.arc(pb.x, pb.y, pb.r, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, pb.label, pb.x, pb.y + 1, 14, PALETTE.hud);
  }

  function drawBanner(world) {
    if (world.state.bannerTimer <= 0 || !world.state.banner) return;
    const alpha = Math.min(1, world.state.bannerTimer);
    ctx.globalAlpha = alpha;
    outlinedText(ctx, world.state.banner, VIEW.width / 2, 200, 44, '#fff7e6', '#4a2c14');
    ctx.globalAlpha = 1;
  }

  function drawHint(time) {
    if (time > 7) return;
    ctx.globalAlpha = Math.max(0, 1 - (time - 5) / 2);
    ctx.fillStyle = 'rgba(74,44,20,0.7)';
    roundRect(ctx, VIEW.width / 2 - 260, VIEW.height - 44, 520, 30, 15);
    ctx.fill();
    text(ctx, 'ARROWS / WASD move  •  SPACE jump  •  SHIFT dash  •  DOWN hide in hay', VIEW.width / 2, VIEW.height - 29, 15, PALETTE.hud);
    ctx.globalAlpha = 1;
  }

  function drawTitle(world, best) {
    ctx.fillStyle = 'rgba(40,20,8,0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    outlinedText(ctx, 'GOBBLE DASH', VIEW.width / 2, 108, 72, '#ffd166', '#4a2c14');
    outlinedText(ctx, 'The Great Thanksgiving Escape', VIEW.width / 2, 158, 26, '#fff7e6', '#4a2c14');
    text(ctx, 'Gus the turkey is on the menu tonight — unless he reaches the forest.', VIEW.width / 2, 196, 17, '#fff7e6');
    text(ctx, 'Outrun the farmer. Dodge the oven. Mind the knives.', VIEW.width / 2, 220, 17, '#ffd166');
    // Big turkey portrait on the title, low enough to clear the taglines.
    const fake = { ...world.state.player, x: VIEW.width / 2, y: 352, facing: 1, moving: false, runPhase: 0, invuln: 0, dashTime: 0, hidden: false };
    drawTurkeyScaled(fake, 1.65);
    ctx.fillStyle = 'rgba(74,44,20,0.8)';
    roundRect(ctx, VIEW.width / 2 - 190, 396, 380, 44, 22);
    ctx.fill();
    const pulse = 0.7 + Math.sin(world.state.time * 4) * 0.3;
    ctx.globalAlpha = pulse;
    text(ctx, 'PRESS ENTER OR CLICK TO PLAY', VIEW.width / 2, 418, 19, '#fff7e6');
    ctx.globalAlpha = 1;
    text(ctx, 'Move: ARROWS / WASD   •   Jump: SPACE   •   Dash: SHIFT   •   Hide: DOWN in hay   •   Pause: P', VIEW.width / 2, 466, 14, '#fff7e6');
    if (best > 0) text(ctx, `BEST SCORE: ${best}`, VIEW.width / 2, 494, 16, '#ffd166');
  }

  function drawTurkeyScaled(p, scale) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(scale, scale);
    ctx.translate(-p.x, -p.y);
    drawTurkey(p, 0);
    ctx.restore();
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(40,20,8,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    outlinedText(ctx, 'PAUSED', VIEW.width / 2, 240, 56, '#fff7e6', '#4a2c14');
    text(ctx, 'Press P or click to keep running', VIEW.width / 2, 292, 17, '#fff7e6');
  }

  function drawEnd(world, best, escaped) {
    ctx.fillStyle = escaped ? 'rgba(30,60,25,0.55)' : 'rgba(60,15,10,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    if (escaped) {
      outlinedText(ctx, 'ESCAPED!', VIEW.width / 2, 120, 68, '#aeea00', '#1b3a1b');
      text(ctx, 'Gus made it to the forest. Thanksgiving is cancelled — for him.', VIEW.width / 2, 172, 18, '#fff7e6');
    } else {
      outlinedText(ctx, 'CAUGHT!', VIEW.width / 2, 120, 68, '#ff5252', '#4a2c14');
      text(ctx, 'The farmer got Gus. The oven was already warm…', VIEW.width / 2, 172, 18, '#fff7e6');
    }
    ctx.fillStyle = 'rgba(74,44,20,0.8)';
    roundRect(ctx, VIEW.width / 2 - 170, 208, 340, 108, 16);
    ctx.fill();
    text(ctx, `SCORE   ${world.state.score}`, VIEW.width / 2, 232, 22, PALETTE.hud);
    text(ctx, `DISTANCE   ${Math.floor(world.state.maxX / 50)} m`, VIEW.width / 2, 262, 18, PALETTE.hud);
    text(ctx, `BEST   ${Math.max(best, world.state.score)}`, VIEW.width / 2, 292, 18, '#ffd166');
    const pulse = 0.7 + Math.sin(world.state.time * 4) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = 'rgba(74,44,20,0.8)';
    roundRect(ctx, VIEW.width / 2 - 190, 340, 380, 34, 17);
    ctx.fill();
    text(ctx, 'PRESS R OR CLICK TO RUN AGAIN', VIEW.width / 2, 357, 19, '#fff7e6');
    ctx.globalAlpha = 1;
    if (escaped) text(ctx, 'Tip: the farmer gets faster the further you run. Hide, then dash.', VIEW.width / 2, 396, 14, '#fff7e6');
    else text(ctx, 'Tip: hide in a haystack when the farmer is close, then dash away.', VIEW.width / 2, 396, 14, '#fff7e6');
  }

  function draw(world, screen, best) {
    fitCanvas();
    const camX = world.state.cameraX;
    const zone = ZONES[world.state.zoneIndex];
    const time = world.state.time;
    if (world.state.zoneIndex === 2) {
      drawKitchenInterior(camX, time);
    } else {
      drawSky(zone, camX, time);
      drawBarn(camX);
      // Orchard trees and forest trees along the run.
      for (let x = 1900; x < 3600; x += 260) {
        const sx = x - camX;
        if (sx > -80 && sx < VIEW.width + 80) drawTree(sx, GROUND_Y + 6, 0.9, true);
      }
      for (let x = 5050; x < 5600; x += 170) {
        const sx = x - camX;
        if (sx > -80 && sx < VIEW.width + 80) drawTree(sx, GROUND_Y + 6, 1.1, false);
      }
    }
    drawGround(camX, world.state.zoneIndex);
    // The forest gate at the end of the world.
    const gateSx = GATE_X - camX;
    if (gateSx > -80 && gateSx < VIEW.width + 80) {
      ctx.fillStyle = '#5d4037';
      ctx.fillRect(gateSx - 8, GROUND_Y - 150, 16, 150);
      ctx.fillRect(gateSx + 92, GROUND_Y - 150, 16, 150);
      ctx.fillStyle = '#7cb342';
      ctx.beginPath();
      ctx.arc(gateSx + 50, GROUND_Y - 150, 58, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#fff7e6';
      text(ctx, 'FREEDOM', gateSx + 50, GROUND_Y - 168, 16, '#fff7e6');
    }
    // Level furniture.
    for (const h of world.level.hides) {
      const sx = h.x - camX;
      if (sx < -120 || sx > VIEW.width + 120) continue;
      if (h.kind === 'hay') drawHaystack(sx, GROUND_Y, h.w);
      else {
        ctx.fillStyle = '#4e6b31';
        ellipse(ctx, sx + h.w / 2, GROUND_Y - 26, h.w / 2, 30);
        ctx.fillStyle = '#5a7d3c';
        ellipse(ctx, sx + h.w / 2, GROUND_Y - 40, h.w / 3, 20);
      }
    }
    for (const f of world.level.fences) {
      const sx = f.x - camX;
      if (sx < -80 || sx > VIEW.width + 80) continue;
      ctx.fillStyle = '#8d6e63';
      ctx.fillRect(sx, GROUND_Y - f.h, 8, f.h);
      ctx.fillRect(sx + f.w - 8, GROUND_Y - f.h, 8, f.h);
      ctx.fillRect(sx, GROUND_Y - f.h + 8, f.w, 7);
      ctx.fillRect(sx, GROUND_Y - 34, f.w, 7);
    }
    for (const c of world.level.crates) {
      const sx = c.x - camX;
      if (sx < -80 || sx > VIEW.width + 80) continue;
      ctx.fillStyle = '#a9743f';
      ctx.fillRect(sx, GROUND_Y - c.h, c.w, c.h);
      ctx.strokeStyle = '#7a4a21';
      ctx.lineWidth = 3;
      ctx.strokeRect(sx + 2, GROUND_Y - c.h + 2, c.w - 4, c.h - 4);
      ctx.beginPath();
      ctx.moveTo(sx, GROUND_Y - c.h);
      ctx.lineTo(sx + c.w, GROUND_Y);
      ctx.moveTo(sx + c.w, GROUND_Y - c.h);
      ctx.lineTo(sx, GROUND_Y);
      ctx.stroke();
    }
    for (const c of world.level.counters) {
      const sx = c.x - camX;
      if (sx < -160 || sx > VIEW.width + 160) continue;
      ctx.fillStyle = '#8d6e63';
      ctx.fillRect(sx, c.top, c.w, GROUND_Y - c.top);
      ctx.fillStyle = '#d7ccc8';
      ctx.fillRect(sx - 6, c.top - 10, c.w + 12, 12);
    }
    for (const m of world.level.mud) {
      const sx = m.x - camX;
      if (sx < -160 || sx > VIEW.width + 160) continue;
      ctx.fillStyle = '#5d4037';
      ellipse(ctx, sx + m.w / 2, GROUND_Y + 2, m.w / 2, 9);
      ctx.fillStyle = '#6d4c41';
      ellipse(ctx, sx + m.w / 3, GROUND_Y + 2, 16, 4);
    }
    // Pumpkins in the orchard.
    for (let x = 1950; x < 3550; x += 320) {
      const sx = x - camX;
      if (sx > -60 && sx < VIEW.width + 60) drawPumpkin(sx, GROUND_Y, 1);
    }
    drawOven(world.level.oven.x - camX, GROUND_Y, time);
    for (const trap of world.level.knifeTraps) drawKnifeTrap(trap, camX, time);
    for (const item of world.level.pickups) {
      if (!item.taken) drawPickup(item, camX, time);
    }
    drawParticles(world);
    // Farmer, then the turkey on top. Both are drawn at screen coordinates
    // (world x minus the camera), so no extra transform is needed.
    const farmerSx = world.state.farmer.x - camX;
    if (farmerSx > -100 && farmerSx < VIEW.width + 100) {
      drawFarmer({ ...world.state.farmer, x: farmerSx }, time);
    }
    const playerSx = world.state.player.x - camX;
    if (playerSx > -100 && playerSx < VIEW.width + 100) {
      drawTurkey({ ...world.state.player, x: playerSx }, time);
    }
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawHUD(world, best);
      drawButtons(screen);
      drawBanner(world);
      if (screen === SCREEN_PLAY) drawHint(time);
    }
    if (screen === SCREEN_TITLE) drawTitle(world, best);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_CAUGHT) drawEnd(world, best, false);
    if (screen === SCREEN_ESCAPED) drawEnd(world, best, true);
  }

  return { draw, fitCanvas };
}
