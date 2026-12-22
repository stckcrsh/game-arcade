// ===== TRAP DRAWINGS: how each trap looks in 3D =====
// Each drawing gets x and z, the trap's spot on the floor.
// shape3D(shape, x, y, z, width, height, depth, color, glow, seeThrough)
// glow 1 makes it shine. seeThrough 0.5 makes it half see-through.

// Draw a shape that is tipped over sideways by "lean" (a turn amount).
function tipped(shape, x, y, z, lean, sx, sy, sz, color, glow = 0, alpha = 1) {
  save3D();
  move3D(x, y, z);
  turnZ(lean);
  shape3D(shape, 0, 0, 0, sx, sy, sz, color, glow, alpha);
  restore3D();
}

function drawShadow(x, z, size) {
  shape3D("disc", x, 0.03, z, size, 1, size, "#000000", 0, 0.35);
}

// ----- Level 1 -----
function drawFire(x, z) {
  // Three glowing cones that flicker up and down.
  const flames = [[0, 0, "#ff5500"], [-0.4, 0.3, "#ff9900"], [0.35, 0.25, "#ffdd00"]];
  for (const [dx, dz, color] of flames) {
    const tall = 1.4 + Math.sin(clock * 9 + dx * 5) * 0.3;
    shape3D("cone", x + dx, 0, z + dz, 0.45, tall, 0.45, color, 1);
  }
  shape3D("box", x, 0.1, z, 1.4, 0.2, 0.3, "#5a3010"); // logs
  shape3D("box", x, 0.1, z, 0.3, 0.2, 1.4, "#5a3010");
}

function drawVolcano(x, z) {
  shape3D("cone", x, 0, z, 1.3, 2, 1.3, "#5a3a2a");
  shape3D("disc", x, 1.75, z, 0.45, 1, 0.45, "#ff3300", 1); // lava on top
  // A lava blob that pops up and falls back down.
  const pop = (clock * 1.5) % 1;
  shape3D("ball", x, 2 + pop * 1.5, z, 0.2, 0.2, 0.2, "#ff6600", 1);
}

function drawBomb(x, z) {
  const puff = 1 + Math.sin(clock * 6) * 0.05; // it breathes like it's about to go off
  shape3D("ball", x, 0.7, z, 0.7 * puff, 0.7 * puff, 0.7 * puff, "#222222");
  shape3D("box", x, 1.5, z, 0.1, 0.4, 0.1, "#c8a060"); // fuse
  shape3D("ball", x, 1.75, z, 0.15, 0.15, 0.15, "#ffee00", 1); // spark
}

function drawShark(x, z) {
  shape3D("disc", x, 0.02, z, 1.5, 1, 1.5, "#2277dd"); // a little pool
  // The shark swims in a circle.
  const angle = clock * 1.5;
  const sx = x + Math.cos(angle) * 0.7, sz = z + Math.sin(angle) * 0.7;
  shape3D("cone", sx, 0, sz, 0.35, 1.1, 0.2, "#778899"); // fin
}

// ----- Level 2 -----
function drawLightning(x, z) {
  // A dark cloud made of three balls.
  shape3D("ball", x - 0.5, 2.8, z, 0.6, 0.4, 0.5, "#444455");
  shape3D("ball", x + 0.1, 3.0, z, 0.7, 0.5, 0.6, "#444455");
  shape3D("ball", x + 0.6, 2.8, z, 0.5, 0.35, 0.5, "#444455");
  // The bolt flashes on and off. % 1 counts 0 to 1 over and over.
  if ((clock * 2) % 1 < 0.5) {
    tipped("box", x + 0.15, 2.1, z, 0.5, 0.15, 0.9, 0.15, "#ffff33", 1);
    tipped("box", x + 0.05, 1.3, z, -0.5, 0.15, 0.9, 0.15, "#ffff33", 1);
    tipped("box", x + 0.15, 0.5, z, 0.5, 0.15, 0.9, 0.15, "#ffff33", 1);
  }
}

function drawIce(x, z) {
  shape3D("box", x, 0.5, z, 1, 1, 1, "#aaeeff", 0.3, 0.75);
  shape3D("box", x + 0.5, 0.3, z + 0.4, 0.6, 0.6, 0.6, "#ccf6ff", 0.3, 0.75);
  shape3D("cone", x - 0.1, 1, z, 0.3, 0.7, 0.3, "#ddfaff", 0.3, 0.75); // icicle on top
}

function drawCactus(x, z) {
  shape3D("box", x, 1, z, 0.5, 2, 0.5, "#33aa44"); // trunk
  shape3D("box", x - 0.45, 0.9, z, 0.5, 0.25, 0.25, "#33aa44"); // left arm
  shape3D("box", x - 0.65, 1.2, z, 0.25, 0.6, 0.25, "#33aa44");
  shape3D("box", x + 0.45, 1.2, z, 0.5, 0.25, 0.25, "#33aa44"); // right arm
  shape3D("box", x + 0.65, 1.5, z, 0.25, 0.6, 0.25, "#33aa44");
  shape3D("ball", x, 2.05, z, 0.15, 0.15, 0.15, "#ff66aa"); // a flower on top
}

function drawAnvil(x, z) {
  // It floats, because to you it's light as a feather.
  const y = 1.2 + Math.sin(clock * 2) * 0.2;
  drawShadow(x, z, 0.8);
  shape3D("box", x, y, z, 0.8, 0.3, 0.6, "#555566"); // bottom
  shape3D("box", x, y + 0.35, z, 0.4, 0.4, 0.4, "#555566"); // middle
  shape3D("box", x, y + 0.7, z, 1.4, 0.35, 0.6, "#666677"); // top
  tipped("cone", x + 0.7, y + 0.7, z, -Math.PI / 2, 0.17, 0.6, 0.17, "#666677"); // horn
}

function drawTornado(x, z) {
  // An upside-down cone (tall is a minus number) that wobbles.
  const wobble = Math.sin(clock * 5) * 0.2;
  shape3D("cone", x + wobble, 2.6, z, 1.1, -2.6, 1.1, "#bbbbcc", 0, 0.6);
  for (let i = 0; i < 3; i++) {
    const swirl = clock * 8 + i * 2;
    shape3D("ball", x + wobble + Math.cos(swirl) * 0.6, 0.6 + i * 0.7, z + Math.sin(swirl) * 0.6,
      0.12, 0.12, 0.12, "#776655"); // bits flying around
  }
}

// ----- Level 3 -----
function drawPiano(x, z) {
  // A piano hanging on a rope, ready to fall.
  const y = 2.4 + Math.sin(clock * 1.5) * 0.15;
  drawShadow(x, z, 1);
  shape3D("box", x, y + 2, z, 0.05, 3.5, 0.05, "#c8a060"); // rope
  shape3D("box", x, y, z, 1.6, 0.6, 0.9, "#111111"); // body
  shape3D("box", x, y + 0.32, z + 0.3, 1.5, 0.08, 0.25, "#ffffff"); // white keys
  shape3D("box", x - 0.7, y - 0.5, z + 0.35, 0.1, 0.5, 0.1, "#111111"); // legs
  shape3D("box", x + 0.7, y - 0.5, z + 0.35, 0.1, 0.5, 0.1, "#111111");
  shape3D("box", x, y - 0.5, z - 0.35, 0.1, 0.5, 0.1, "#111111");
}

function drawLaser(x, z) {
  shape3D("box", x, 0.35, z, 0.6, 0.7, 0.6, "#777788"); // the laser box
  shape3D("ball", x + 0.3, 0.45, z, 0.15, 0.15, 0.15, "#ff0033", 1); // the lens
  // The beam pulses brighter and dimmer.
  const pulse = 0.5 + Math.sin(clock * 10) * 0.3;
  shape3D("box", x + 1.6, 0.45, z, 2.6, 0.08, 0.08, "#ff0033", 1, pulse);
}

function drawBanana(x, z) {
  shape3D("ball", x, 0.12, z, 0.45, 0.12, 0.25, "#ffdd00"); // the peel in the middle
  // Three floppy peel flaps leaning out.
  tipped("cone", x - 0.3, 0.1, z, 1.2, 0.15, 0.6, 0.15, "#ffdd00");
  tipped("cone", x + 0.3, 0.1, z, -1.2, 0.15, 0.6, 0.15, "#ffdd00");
  tipped("cone", x, 0.1, z + 0.2, 0.2, 0.15, 0.5, 0.15, "#eecc00");
  shape3D("ball", x - 0.45, 0.12, z, 0.07, 0.07, 0.07, "#553311"); // brown tip
}

function drawGhost(x, z) {
  const y = 1.2 + Math.sin(clock * 2.5) * 0.25;
  shape3D("ball", x, y, z, 0.65, 0.75, 0.65, "#ffffff", 0.4, 0.7);
  shape3D("cone", x, y, z, 0.65, -0.9, 0.65, "#ffffff", 0.4, 0.7); // wavy tail
  shape3D("ball", x - 0.22, y + 0.15, z + 0.55, 0.1, 0.15, 0.1, "#000000"); // eyes
  shape3D("ball", x + 0.22, y + 0.15, z + 0.55, 0.1, 0.15, 0.1, "#000000");
  shape3D("ball", x, y - 0.2, z + 0.58, 0.12, 0.12, 0.08, "#000000"); // "oooo" mouth
}

function drawMagnet(x, z) {
  // An upside-down U: two legs and a bar on top.
  shape3D("box", x - 0.4, 0.6, z, 0.3, 1, 0.3, "#dd2222");
  shape3D("box", x + 0.4, 0.6, z, 0.3, 1, 0.3, "#dd2222");
  shape3D("box", x, 1.2, z, 1.1, 0.3, 0.3, "#dd2222");
  shape3D("box", x - 0.4, 0.12, z, 0.32, 0.25, 0.32, "#dddddd"); // silver tips
  shape3D("box", x + 0.4, 0.12, z, 0.32, 0.25, 0.32, "#dddddd");
}

function drawRocket(x, z) {
  const y = 0.5 + Math.sin(clock * 3) * 0.1; // hovering, ready to blast
  shape3D("ball", x, y + 0.9, z, 0.4, 1, 0.4, "#eeeeee"); // body
  shape3D("cone", x, y + 1.6, z, 0.3, 0.6, 0.3, "#dd2222"); // nose
  shape3D("box", x - 0.4, y + 0.3, z, 0.3, 0.5, 0.08, "#dd2222"); // fins
  shape3D("box", x + 0.4, y + 0.3, z, 0.3, 0.5, 0.08, "#dd2222");
  shape3D("ball", x, y + 1.1, z + 0.36, 0.13, 0.13, 0.06, "#3399ff"); // window
  const flame = 0.5 + Math.sin(clock * 20) * 0.15;
  shape3D("cone", x, y, z, 0.25, -flame, 0.25, "#ff8800", 1); // fire coming out the bottom
}

// ----- Level 5 (the mix obby) -----
function drawSaw(x, z) {
  shape3D("box", x, 0.4, z, 0.15, 0.8, 0.15, "#555555"); // post
  shape3D("disc", x, 0.82, z, 0.6, 1, 0.6, "#cccccc");
  // Teeth around the edge, spinning.
  for (let i = 0; i < 8; i++) {
    save3D();
    move3D(x, 0.82, z);
    turnY(clock * 6 + (i * Math.PI) / 4);
    move3D(0.6, 0, 0);
    turnZ(-Math.PI / 2); // point the cone outward
    shape3D("cone", 0, 0, 0, 0.08, 0.2, 0.04, "#eeeeee");
    restore3D();
  }
}

function drawSpikeBall(x, z) {
  const y = 0.7 + Math.abs(Math.sin(clock * 3)) * 0.6; // bounces
  shape3D("ball", x, y, z, 0.4, 0.4, 0.4, "#444444");
  const spikes = [[0, 0], [Math.PI, 0], [Math.PI / 2, 0], [-Math.PI / 2, 0], [0, Math.PI / 2], [0, -Math.PI / 2]];
  for (const [side, forward] of spikes) {
    save3D();
    move3D(x, y, z);
    turnZ(side);
    turnX(forward);
    shape3D("cone", 0, 0.35, 0, 0.1, 0.3, 0.1, "#bbbbbb");
    restore3D();
  }
}

function drawAcid(x, z) {
  shape3D("disc", x, 0.03, z, 0.8, 1, 0.8, "#66ff33", 1); // puddle
  shape3D("ball", x, 0.45, z, 0.35, 0.4, 0.35, "#66ff33", 0.5, 0.6); // bottle
  shape3D("box", x, 0.95, z, 0.12, 0.3, 0.12, "#88aa88");
  const pop = (clock * 1.3) % 1;
  shape3D("ball", x + 0.4, pop * 0.6, z + 0.2, 0.08, 0.08, 0.08, "#aaff66", 1, 1 - pop); // bubble
}

function drawCannon(x, z) {
  tipped("box", x, 0.6, z, 0.7, 0.4, 1.1, 0.4, "#333333"); // barrel, tipped up
  shape3D("ball", x + 0.1, 0.3, z + 0.3, 0.3, 0.3, 0.08, "#7a4a22"); // wheels
  shape3D("ball", x + 0.1, 0.3, z - 0.3, 0.3, 0.3, 0.08, "#7a4a22");
  const puff = (clock * 0.8) % 1;
  shape3D("ball", x - 0.5 - puff, 1 + puff * 0.5, z, 0.2 + puff * 0.3, 0.2 + puff * 0.3, 0.2 + puff * 0.3,
    "#aaaaaa", 0, 0.6 * (1 - puff)); // smoke puff
}

function drawMeteor(x, z) {
  shape3D("disc", x, 0.03, z, 0.7, 1, 0.7, "#332211"); // crater
  const y = 2.2 + Math.sin(clock * 2) * 0.2;
  shape3D("ball", x, y, z, 0.45, 0.4, 0.45, "#aa6633");
  shape3D("ball", x + 0.15, y + 0.15, z + 0.3, 0.12, 0.1, 0.1, "#774422"); // bumps
  // Fire trailing behind it.
  shape3D("cone", x, y + 0.2, z, 0.35, 0.9 + Math.sin(clock * 15) * 0.2, 0.35, "#ff6600", 1);
}

function drawBlackHole(x, z) {
  shape3D("ball", x, 1, z, 0.45, 0.45, 0.45, "#000000");
  // A swirly purple ring that tips back and forth.
  save3D();
  move3D(x, 1, z);
  turnX(0.4 + Math.sin(clock) * 0.15);
  turnY(clock * 3);
  shape3D("disc", 0, 0, 0, 1, 1, 1, "#9933ff", 1, 0.55);
  shape3D("disc", 0, 0.01, 0, 0.7, 1, 0.7, "#ff66ff", 1, 0.5);
  restore3D();
}

function drawJellyfish(x, z) {
  const y = 1.3 + Math.sin(clock * 2) * 0.3;
  shape3D("ball", x, y, z, 0.5, 0.35, 0.5, "#ff88cc", 0.4, 0.7);
  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5;
    const wiggle = Math.sin(clock * 5 + i) * 0.1;
    shape3D("box", x + Math.cos(angle) * 0.3 + wiggle, y - 0.45, z + Math.sin(angle) * 0.3,
      0.05, 0.6, 0.05, "#ffaadd", 0.4, 0.7); // tentacles
  }
}

// ----- Goals: the one thing at the end of an obby that knocks you out -----
function drawFeather(x, z) {
  shape3D("disc", x, 0.03, z, 0.8, 1, 0.8, "#ffdd55", 1, 0.5); // golden spot
  save3D();
  move3D(x, 1.2 + Math.sin(clock * 2) * 0.2, z);
  turnY(clock * 1.5);
  turnZ(0.4);
  shape3D("ball", 0, 0, 0, 0.18, 0.6, 0.04, "#ffffff"); // the fluffy part
  shape3D("box", 0, -0.2, 0, 0.03, 1.1, 0.03, "#dddddd"); // the stem
  restore3D();
}

function drawSock(x, z) {
  shape3D("disc", x, 0.03, z, 0.8, 1, 0.8, "#ffdd55", 1, 0.5); // golden spot
  const y = 0.9 + Math.sin(clock * 2) * 0.15;
  shape3D("box", x, y + 0.3, z, 0.35, 0.8, 0.3, "#eeeeee"); // leg part
  shape3D("box", x, y + 0.55, z, 0.37, 0.1, 0.32, "#dd3333"); // red stripe
  shape3D("box", x, y - 0.1, z + 0.2, 0.35, 0.3, 0.6, "#eeeeee"); // foot part
  shape3D("box", x, y - 0.1, z + 0.48, 0.36, 0.25, 0.1, "#bba977"); // dirty toe. Gross.
  // Green stink clouds rising.
  for (let i = 0; i < 3; i++) {
    const rise = (clock * 0.7 + i / 3) % 1;
    shape3D("ball", x + Math.sin(i * 2 + clock) * 0.4, y + 0.6 + rise * 1.5, z,
      0.15 + rise * 0.15, 0.15 + rise * 0.15, 0.15 + rise * 0.15, "#88cc33", 0.5, 0.7 * (1 - rise));
  }
}

const goalDrawings = { feather: drawFeather, sock: drawSock };

function drawGoal(goal) {
  const spot = to3D(goal);
  goalDrawings[goal.kind](spot.x, spot.z);
}

// ----- Obby lava and platforms -----
function drawLavaAndPlatforms(level) {
  shape3D("box", 0, -1.7, 0, 30, 1, 22, "#ff4400", 1); // lava sea
  for (let i = 0; i < 8; i++) {
    const pop = (clock * 0.5 + i / 8) % 1;
    shape3D("ball", Math.sin(i * 7) * 9, -1.2 + pop * 0.4, Math.cos(i * 5) * 6,
      0.2, 0.2 * (1 - pop), 0.2, "#ffaa00", 1); // lava bubbles
  }
  for (const platform of level.platforms) {
    const spot = to3D(platformSpot(platform, clock));
    const w = platform.w / pixelsPerStep, d = platform.h / pixelsPerStep;
    shape3D("box", spot.x, -0.3, spot.z, w, 0.6, d, level.platformColor);
    shape3D("box", spot.x, -0.02, spot.z, w * 0.9, 0.05, d * 0.9, "#ffffff", 0, 0.15); // shiny top
  }
}

// Which drawing goes with which trap name.
const trapDrawings = {
  fire: drawFire, volcano: drawVolcano, bomb: drawBomb, shark: drawShark,
  lightning: drawLightning, ice: drawIce, cactus: drawCactus, anvil: drawAnvil, tornado: drawTornado,
  piano: drawPiano, laser: drawLaser, banana: drawBanana, ghost: drawGhost, magnet: drawMagnet, rocket: drawRocket,
  saw: drawSaw, spikeball: drawSpikeBall, acid: drawAcid, cannon: drawCannon, meteor: drawMeteor,
  blackhole: drawBlackHole, jellyfish: drawJellyfish,
};

function drawTraps(traps) {
  for (const trap of traps) {
    const spot = to3D(trap);
    const drawing = trapDrawings[trap.kind];
    if (drawing) drawing(spot.x, spot.z);
    // A new trap with no drawing yet shows up as a big ball in its color.
    else shape3D("ball", spot.x, 0.7, spot.z, 0.7, 0.7, 0.7, trap.color);
  }
}
