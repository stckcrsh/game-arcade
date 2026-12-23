// ===== 20 MORE SHADOW POWERS =====
// Most powers here are built from a few shared pieces:
//   projectiles: things you throw (stars, orbs, shards)
//   zones:       things that stay in one spot for a while (black holes, traps, meteors)
//   timers:      things that last a few seconds on a ninja (shield, rage, frozen...)
// To make a new power, copy one that is close to your idea and change its numbers!

let projectiles = [];
let zones = [];

// Small helpers
function angleFromTo(a, b) { return Math.atan2(b.x - a.x, b.z - a.z); }
function distance(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }

function addProjectile(settings) {
  projectiles.push(Object.assign({ x: player.x, y: player.y + 1.5, z: player.z, life: 1.5 }, settings));
}

// Sparkles that float up, for healing and other glowy things.
function sparkles(x, y, z, color, count) {
  for (let i = 0; i < count; i++) {
    zones.push({ kind: "spark", x: x + (Math.random() - 0.5), y: y + Math.random(), z: z + (Math.random() - 0.5),
      color: color, timer: 0.8 });
  }
}

// ----- The 20 new powers -----
powerList.push(
  { name: "shuriken", icon: "✴️", title: "Shuriken Spread", cost: 20, price: 60,
    about: "Throw 3 shadow stars in a fan.",
    start: () => {
      for (const spread of [-0.25, 0, 0.25]) {
        addProjectile({ look: "star", angle: player.angle + spread, speed: 20, damage: 6, push: 0.5, color: "#c0c0d0", life: 0.9 });
      }
    } },
  { name: "wisp", icon: "🧿", title: "Homing Wisp", cost: 30, price: 90,
    about: "A slow orb that chases the enemy.",
    start: () => addProjectile({ look: "orb", angle: player.angle, speed: 7, damage: 12, push: 1, color: "#5ad1ff", homing: 3, life: 4 }) },
  { name: "ice", icon: "🧊", title: "Ice Shard", cost: 25, price: 90,
    about: "A fast shard that slows them down.",
    start: () => addProjectile({ look: "shard", angle: player.angle, speed: 18, damage: 8, push: 0.6, color: "#bfe9ff", effect: "slow", life: 1.2 }) },
  { name: "fire", icon: "🔥", title: "Fire Orb", cost: 25, price: 100,
    about: "Sets them on fire for a few seconds.",
    start: () => addProjectile({ look: "orb", angle: player.angle, speed: 13, damage: 8, push: 0.8, color: "#ff7a1a", effect: "burn", life: 1.5 }) },
  { name: "shockwave", icon: "💥", title: "Shockwave", cost: 35, price: 110,
    about: "A blast all around you that pushes hard.",
    start: () => {
      zones.push({ kind: "ring", x: player.x, z: player.z, timer: 0.4, size: 4, color: "#b36bff" });
      if (distance(player, enemy) < 4) hurt(enemy, 10, angleFromTo(player, enemy), 2.2);
    } },
  { name: "heal", icon: "💚", title: "Shadow Heal", cost: 50, price: 140,
    about: "Get back 30 health.",
    start: () => {
      player.health = Math.min(startHealth, player.health + 30);
      sparkles(player.x, player.y + 0.5, player.z, "#4dff9a", 12);
    } },
  { name: "shield", icon: "🛡️", title: "Shadow Shield", cost: 40, price: 130,
    about: "Nothing can hurt you for 3 seconds.",
    start: () => { player.shieldTimer = 3; } },
  { name: "speed", icon: "👟", title: "Speed Boost", cost: 25, price: 70,
    about: "Run super fast for 5 seconds.",
    start: () => { player.speedTimer = 5; } },
  { name: "giant", icon: "🗿", title: "Giant Mode", cost: 50, price: 170,
    about: "Grow huge! Stronger punches for 6 seconds.",
    start: () => { player.giantTimer = 6; } },
  { name: "rage", icon: "😡", title: "Rage", cost: 45, price: 150,
    about: "Your punches do double damage for 5 seconds.",
    start: () => { player.rageTimer = 5; } },
  { name: "pull", icon: "🪝", title: "Shadow Pull", cost: 25, price: 90,
    about: "Yank the enemy toward you.",
    start: () => {
      if (distance(player, enemy) > 12) return;
      zones.push({ kind: "line", timer: 0.3, color: "#6a2bbf" });
      hurt(enemy, 5, angleFromTo(enemy, player), 1.3);
    } },
  { name: "escape", icon: "🚪", title: "Shadow Escape", cost: 30, price: 100,
    about: "Teleport to the middle. Saves you from falling!",
    start: () => {
      zones.push({ kind: "puff", x: player.x, y: player.y, z: player.z, timer: 0.5 });
      const middle = nearestGroundMiddle(player.x, player.z);
      player.x = middle.x;
      player.z = middle.z;
      player.y = 0.5;
      player.vy = 0;
      player.pushX = 0;
      player.pushZ = 0;
      zones.push({ kind: "puff", x: player.x, y: player.y, z: player.z, timer: 0.5 });
    } },
  { name: "freeze", icon: "🥶", title: "Freeze Stare", cost: 45, price: 160,
    about: "Freeze the enemy in ice for 2 seconds.",
    start: () => { if (distance(player, enemy) < 10) enemy.stunTimer = 2; } },
  { name: "storm", icon: "⛈️", title: "Shadow Storm", cost: 55, price: 190,
    about: "Lightning chases the enemy. Keep moving to dodge!",
    start: () => zones.push({ kind: "storm", x: enemy.x, z: enemy.z, timer: 2.4, next: 0.4 }) },
  { name: "hole", icon: "🕳️", title: "Black Hole", cost: 60, price: 220,
    about: "Sucks the enemy in and hurts them.",
    start: () => zones.push({ kind: "hole", x: enemy.x, z: enemy.z, timer: 3 }) },
  { name: "trap", icon: "🪤", title: "Shadow Trap", cost: 30, price: 80,
    about: "Leave a trap where you stand. It traps them!",
    start: () => zones.push({ kind: "trap", x: player.x, z: player.z, timer: 12 }) },
  { name: "drain", icon: "🧛", title: "Life Drain", cost: 45, price: 160,
    about: "Steal 15 health from a close enemy.",
    start: () => {
      if (distance(player, enemy) > 7) return;
      zones.push({ kind: "line", timer: 0.4, color: "#ff3a6a" });
      hurt(enemy, 15, angleFromTo(player, enemy), 0.2);
      player.health = Math.min(startHealth, player.health + 15);
      sparkles(player.x, player.y + 0.5, player.z, "#ff3a6a", 8);
    } },
  { name: "meteor", icon: "☄️", title: "Meteor", cost: 50, price: 200,
    about: "A meteor falls where they stand. Big boom!",
    start: () => zones.push({ kind: "meteor", x: enemy.x, z: enemy.z, timer: 1.2 }) },
  { name: "tornado", icon: "🌪️", title: "Tornado Spin", cost: 45, price: 170,
    about: "Spin into them and hit again and again.",
    start: () => { player.spinTimer = 2; player.spinHit = 0; } },
  { name: "moonjump", icon: "🌕", title: "Moon Jump", cost: 35, price: 120,
    about: "Jump super high, then slam down with a blast.",
    start: () => {
      player.vy = jumpPower * 1.9;
      player.onGround = false;
      player.slamming = true;
    } },
);

// ----- How the timers change things -----
// Rage and Giant Mode make punches stronger. Used by checkPunch in game.js.
function punchBoost(fighter) {
  return (fighter.rageTimer > 0 ? 2 : 1) * (fighter.giantTimer > 0 ? 1.5 : 1);
}

// The enemy can't move when frozen, and moves slowly when slowed.
function enemyEffects(wants) {
  if (enemy.stunTimer > 0) {
    wants.moveX = 0;
    wants.moveZ = 0;
    wants.jump = false;
    wants.punch = false;
  }
  if (enemy.slowTimer > 0) wants.speed *= 0.4;
}

// Speed Boost makes you faster. Tornado Spin moves you toward the enemy by itself.
function morePowersChangeWants(wants) {
  if (player.speedTimer > 0) wants.speed *= 1.8;
  if (player.spinTimer > 0) {
    wants.moveX = enemy.x - player.x;
    wants.moveZ = enemy.z - player.z;
    wants.speed = 8;
    wants.punch = false;
  }
}

function countDownTimers(fighter, seconds) {
  for (const name of ["slowTimer", "stunTimer", "burnTimer", "shieldTimer", "speedTimer", "giantTimer", "rageTimer", "spinTimer"]) {
    fighter[name] -= seconds;
  }
  if (fighter.burnTimer > 0) {
    fighter.health = Math.max(0, fighter.health - 6 * seconds); // fire burns a little each second
    fighter.hurtTimer = 0.05;
  }
}

function updateMorePowers(seconds) {
  countDownTimers(player, seconds);
  countDownTimers(enemy, seconds);

  // Tornado Spin: hit them every so often while you're close.
  if (player.spinTimer > 0) {
    player.spinHit -= seconds;
    if (player.spinHit <= 0 && distance(player, enemy) < 1.6) {
      hurt(enemy, 5, angleFromTo(player, enemy), 0.6);
      player.spinHit = 0.3;
    }
  }

  // Moon Jump: when you land, BOOM!
  if (player.slamming && player.onGround) {
    player.slamming = false;
    zones.push({ kind: "ring", x: player.x, z: player.z, timer: 0.4, size: 3.5, color: "#f4efd2" });
    if (distance(player, enemy) < 3.5) hurt(enemy, 15, angleFromTo(player, enemy), 2);
  }

  updateProjectiles(seconds);
  updateZones(seconds);
}

function updateProjectiles(seconds) {
  for (const thing of projectiles) {
    // Homing things slowly turn toward the enemy.
    if (thing.homing) {
      let turn = angleFromTo(thing, enemy) - thing.angle;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn)); // the shortest way around
      thing.angle += keepBetween(turn, -thing.homing * seconds, thing.homing * seconds);
    }
    thing.x += Math.sin(thing.angle) * thing.speed * seconds;
    thing.z += Math.cos(thing.angle) * thing.speed * seconds;
    thing.life -= seconds;
    if (pillarAt(thing.x, thing.z)) thing.life = 0;

    if (distance(thing, enemy) < 1 && Math.abs(enemy.y + 1.2 - thing.y) < 1.3) {
      hurt(enemy, thing.damage, thing.angle, thing.push);
      if (thing.effect === "slow") enemy.slowTimer = 3;
      if (thing.effect === "burn") enemy.burnTimer = 4;
      thing.life = 0;
    }
  }
  projectiles = projectiles.filter((thing) => thing.life > 0);
}

function updateZones(seconds) {
  for (const zone of zones) {
    zone.timer -= seconds;

    if (zone.kind === "storm") {
      // The storm slowly follows the enemy, and strikes every 0.4 seconds.
      const toEnemy = angleFromTo(zone, enemy);
      zone.x += Math.sin(toEnemy) * 3 * seconds;
      zone.z += Math.cos(toEnemy) * 3 * seconds;
      zone.next -= seconds;
      if (zone.next <= 0) {
        zone.next = 0.4;
        zone.flash = 0.12;
        if (distance(zone, enemy) < 1.2) hurt(enemy, 6, toEnemy, 0.3);
      }
      zone.flash -= seconds;
    } else if (zone.kind === "hole") {
      // Pull the enemy toward the middle, and hurt them if they're right in it.
      const gap = distance(zone, enemy);
      if (gap < 7 && gap > 0.1) {
        enemy.x += (zone.x - enemy.x) / gap * 4 * seconds;
        enemy.z += (zone.z - enemy.z) / gap * 4 * seconds;
      }
      if (gap < 1.3) {
        enemy.health = Math.max(0, enemy.health - 10 * seconds);
        enemy.hurtTimer = 0.05;
      }
    } else if (zone.kind === "trap") {
      if (distance(zone, enemy) < 1 && enemy.onGround) {
        enemy.stunTimer = 2;
        hurt(enemy, 12, 0, 0);
        enemy.pushX = 0;
        enemy.pushZ = 0;
        zone.timer = 0; // the trap is used up
      }
    } else if (zone.kind === "meteor" && zone.timer > 0.4) {
      zone.x = enemy.x; // the target follows the enemy, then stops just before it lands
      zone.z = enemy.z;
    } else if (zone.kind === "meteor" && zone.timer <= 0) {
      zones.push({ kind: "ring", x: zone.x, z: zone.z, timer: 0.4, size: 2.5, color: "#ff7a1a" });
      if (distance(zone, enemy) < 2.5 && enemy.y < 2) hurt(enemy, 25, angleFromTo(zone, enemy), 1.5);
    } else if (zone.kind === "spark") {
      zone.y += seconds * 1.5;
    }
  }
  zones = zones.filter((zone) => zone.timer > 0);
}

// ----- Drawing -----
// Giant Mode makes you big. Tornado Spin spins you around.
function boostedLook(look) {
  if (player.giantTimer <= 0) return look;
  return Object.assign({}, look, { boost: 1.5 });
}

function playerForDrawing() {
  if (player.spinTimer <= 0) return player;
  return Object.assign({}, player, { angle: clock * 25 });
}

function drawMorePowers3D() {
  for (const thing of projectiles) {
    if (thing.look === "star") {
      save3D(); move3D(thing.x, thing.y, thing.z); turnY(clock * 25);
      shape3D("box", 0, 0, 0, 0.45, 0.04, 0.1, thing.color, 0.4);
      shape3D("box", 0, 0, 0, 0.1, 0.04, 0.45, thing.color, 0.4);
      restore3D();
    } else if (thing.look === "shard") {
      save3D(); move3D(thing.x, thing.y, thing.z); turnY(thing.angle); turnX(Math.PI / 2);
      shape3D("cone", 0, 0, 0, 0.12, 0.6, 0.12, thing.color, 0.6);
      restore3D();
    } else {
      shape3D("ball", thing.x, thing.y, thing.z, 0.2, 0.2, 0.2, "#ffffff", 1);
      shape3D("ball", thing.x, thing.y, thing.z, 0.4, 0.4, 0.4, thing.color, 1, 0.6);
    }
  }

  for (const zone of zones) drawZone(zone);

  // Timers that show on ninjas
  if (player.shieldTimer > 0) shape3D("ball", player.x, player.y + 1.2, player.z, 1.3, 1.4, 1.3, "#7fe7ff", 0.3, 0.25);
  if (player.rageTimer > 0) drawRing(player, "#ff3a2a");
  if (player.speedTimer > 0) drawRing(player, "#ffe14d");
  if (player.spinTimer > 0) {
    save3D(); move3D(player.x, player.y, player.z); turnY(clock * 15);
    shape3D("cone", 0, 3, 0, 1.3, -3, 1.3, "#8a7aa8", 0.2, 0.35);
    restore3D();
  }
  if (enemy.stunTimer > 0) shape3D("box", enemy.x, enemy.y + 1.2, enemy.z, 1.2, 2.6, 1.2, "#bfe9ff", 0.2, 0.45); // ice block
  if (enemy.slowTimer > 0) drawRing(enemy, "#5ad1ff");
  if (enemy.burnTimer > 0) {
    for (let i = 0; i < 4; i++) {
      const up = (clock * 2 + i / 4) % 1;
      shape3D("ball", enemy.x + Math.sin(i * 2) * 0.3, enemy.y + 0.8 + up * 1.6, enemy.z + Math.cos(i * 2) * 0.3,
        0.15 * (1 - up), 0.2 * (1 - up), 0.15 * (1 - up), "#ff7a1a", 1);
    }
  }
}

// A glowing ring around a ninja's feet.
function drawRing(fighter, color) {
  for (let i = 0; i < 8; i++) {
    const turn = clock * 4 + i / 8 * Math.PI * 2;
    shape3D("ball", fighter.x + Math.cos(turn) * 0.8, fighter.y + 0.15, fighter.z + Math.sin(turn) * 0.8,
      0.07, 0.07, 0.07, color, 1);
  }
}

function drawZone(zone) {
  if (zone.kind === "ring") {
    const grow = 1 - zone.timer / 0.4;
    shape3D("disc", zone.x, 0.12, zone.z, zone.size * grow, 1, zone.size * grow, zone.color, 1, 0.5 * (1 - grow) + 0.1);
  } else if (zone.kind === "puff") {
    const size = zone.timer * 2;
    shape3D("ball", zone.x, zone.y + 1, zone.z, size, size, size, "#1a0a2e", 0, 0.6);
  } else if (zone.kind === "line") {
    // A glowing line from you to the enemy.
    const gap = distance(player, enemy);
    save3D(); move3D(player.x, player.y + 1.4, player.z); turnY(angleFromTo(player, enemy));
    shape3D("box", 0, 0, gap / 2, 0.12, 0.12, gap, zone.color, 1, 0.8);
    restore3D();
  } else if (zone.kind === "storm") {
    shape3D("ball", zone.x, 7, zone.z, 2, 0.8, 2, "#2a2440", 0, 0.8); // a dark cloud
    shape3D("disc", zone.x, 0.12, zone.z, 1.2, 1, 1.2, "#8ad1ff", 0.6, 0.3);
    if (zone.flash > 0) shape3D("box", zone.x, 3.5, zone.z, 0.15, 7, 0.15, "#ffffff", 1);
  } else if (zone.kind === "hole") {
    shape3D("ball", zone.x, 1, zone.z, 0.8, 0.8, 0.8, "#000000");
    save3D(); move3D(zone.x, 1, zone.z); turnY(clock * 6);
    shape3D("disc", 0, 0, 0, 2, 1, 2, "#7a2bff", 1, 0.5);
    restore3D();
  } else if (zone.kind === "trap") {
    shape3D("disc", zone.x, 0.1, zone.z, 0.8, 1, 0.8, "#000000", 0, 0.8);
    for (let i = 0; i < 6; i++) {
      const turn = i / 6 * Math.PI * 2;
      shape3D("cone", zone.x + Math.cos(turn) * 0.5, 0.1, zone.z + Math.sin(turn) * 0.5, 0.06, 0.3, 0.06, "#b36bff", 0.6);
    }
  } else if (zone.kind === "meteor") {
    shape3D("disc", zone.x, 0.12, zone.z, 2, 1, 2, "#ff3a2a", 0.6, 0.35); // where it will land
    shape3D("ball", zone.x, 0.8 + zone.timer * 14, zone.z, 0.8, 0.8, 0.8, "#ff7a1a", 1);
  } else if (zone.kind === "spark") {
    shape3D("ball", zone.x, zone.y, zone.z, 0.08, 0.08, 0.08, zone.color, 1);
  }
}
