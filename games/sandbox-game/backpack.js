// ===== BACKPACK: health, food, coins, your inventory, shopping and toy blasters =====
// The numbers to play with (startCoins, hungerSpeed and more) are at the top of game.js.

// Everything you can buy. Food fills your food bar. Blasters shoot foam or paint.
const itemTypes = {
  apple:    { name: "Apple",    icon: "🍎", price: 2, food: 15 },
  sandwich: { name: "Sandwich", icon: "🥪", price: 5, food: 35 },
  pizza:    { name: "Pizza",    icon: "🍕", price: 9, food: 60 },
  juice:    { name: "Juice",    icon: "🧃", price: 6, food: 10, health: 30 },
  // speed = how fast the shot flies, size = how big it is, wait = seconds between shots,
  // knock = how hard it knocks people over, weight = how hard it shoves balls.
  foam:  { name: "Foam Blaster",  icon: "🔫", price: 10, blaster: true, color: "#ff9f1c", tip: "#3a86ff", speed: 32, size: 0.1, wait: 0.2, knock: 4, weight: 0.3 },
  splat: { name: "Splat Blaster", icon: "🎨", price: 18, blaster: true, color: "#8338ec", tip: "#06d6a0", speed: 24, size: 0.16, wait: 0.3, knock: 0, weight: 0.3, paint: true },
  mega:  { name: "Mega Blaster",  icon: "💥", price: 30, blaster: true, color: "#e63946", tip: "#ffd23f", speed: 22, size: 0.35, wait: 0.8, knock: 10, weight: 3 },
  rocket: { name: "Rocket Blaster", icon: "🚀", price: 45, blaster: true, color: "#2a9d8f", tip: "#ffffff", speed: 26, size: 0.15, wait: 1.2, knock: 0, weight: 1, boom: true }, // a firework that goes BOOM
};
for (const key in itemTypes) itemTypes[key].key = key;
const shopItems = { food: ["apple", "sandwich", "pizza", "juice"], blaster: ["foam", "splat", "mega", "rocket"] };
const paintColors = ["#ff006e", "#3a86ff", "#ffbe0b", "#06d6a0", "#8338ec", "#fb5607"];

let health = 100, food = 100, coins = 0;
let inventory = [];   // one spot per backpack slot: null (empty) or { type, count }
let heldSlot = -1;    // which slot's blaster you are holding (-1 = none)
let shootWait = 0;    // blasters need a moment between shots
let faintTime = 0;    // counts down while you are fainted
let noteText = "", noteTime = 0, hurtFlash = 0;
const shots = [];     // foam darts and paint balls flying through the air
const splats = [];    // paint on the ground
const goldCoins = []; // coins to find around the city
const coinPopups = []; // "+5" numbers that float up when you earn coins

function setUpBackpack() {
  coins = startCoins;
  inventory = new Array(backpackSlots).fill(null);
  for (let n = 0; n < coinsInCity; n++) {
    const coin = { x: 0, z: 0, spin: 0 };
    placeCoin(coin);
    goldCoins.push(coin);
  }
}

// A short message in the middle of the screen.
function note(text) {
  noteText = text;
  noteTime = 2.5;
}

// A little tune, for buying, eating and picking up coins.
function beep(pitches, length, wave = "sine") {
  try {
    sound = sound || new AudioContext();
    const volume = sound.createGain();
    volume.gain.value = 0.08;
    volume.connect(sound.destination);
    pitches.forEach((pitch, n) => {
      const tone = sound.createOscillator();
      tone.type = wave;
      tone.frequency.value = pitch;
      tone.connect(volume);
      tone.start(sound.currentTime + n * length);
      tone.stop(sound.currentTime + (n + 1) * length);
    });
  } catch (error) { /* no sound on this computer: that's ok */ }
}

// Get coins for something, and show how many floating up from where it happened.
function earn(amount, x, y, z) {
  if (inSky()) amount *= skyMoney; // everything pays more in Sky City
  coins += amount;
  coinPopups.push({ x, y, z, amount, time: 0 });
  if (coinPopups.length > 30) coinPopups.shift();
}

function heldItem() {
  const slot = inventory[heldSlot];
  return slot ? itemTypes[slot.type] : null;
}

// ----- The inventory -----
function addToInventory(key) {
  const item = itemTypes[key];
  const same = inventory.findIndex((slot) => slot && slot.type === key);
  if (same >= 0) {
    if (item.blaster) { note("You already have a " + item.name + "!"); return false; }
    inventory[same].count++; // the same food piles up in one slot
    return true;
  }
  const empty = inventory.indexOf(null);
  if (empty < 0) { note("Your backpack is full! Eat something first."); return false; }
  inventory[empty] = { type: key, count: 1 };
  return true;
}

// Food gets eaten. A blaster gets held (or put away if you're already holding it).
function useSlot(n) {
  const slot = inventory[n];
  if (!slot || faintTime > 0) return;
  const item = itemTypes[slot.type];
  if (item.blaster) {
    heldSlot = heldSlot === n ? -1 : n;
    note(heldSlot === n ? "Holding the " + item.name + "! Hold F (or SHOOT) to fire." : "Blaster put away.");
    return;
  }
  if (food > 98 && !item.health) { note("You're too full to eat!"); return; }
  food = Math.min(100, food + item.food);
  health = Math.min(100, health + (item.health || 0));
  slot.count--;
  if (slot.count <= 0) inventory[n] = null;
  note("Yum! " + item.icon);
  beep([523, 659, 784], 0.07);
}

// ----- Shopping -----
// Stands in shops hold one thing for sale each. Is there one right next to you?
function standNearby() {
  const stall = stallNearby(); // the market stalls outside (in sky.js)
  if (stall) return stall;
  if (myCar || player.rag || player.y > roomHeight) return null;
  const room = roomAround(player.x, player.z);
  if (!room) return null;
  let best = null, bestDistance = 99;
  for (const thing of room.room.things) {
    if (thing.kind !== "stand" && thing.kind !== "carStand") continue;
    const distance = Math.hypot(thing.x - player.x, thing.z - player.z);
    if (distance < (thing.reach || 1.9) && distance < bestDistance) { best = thing; bestDistance = distance; } // you can buy a car from further away: cars are big!
  }
  return best;
}

function buyFrom(stand) {
  const item = itemTypes[stand.item];
  const price = priceOf(stand); // cheaper in Sky City
  const worker = stand.seller || roomAround(stand.x, stand.z).room.worker;
  if (coins < price) {
    note("You need " + price + " coins. Find gold coins around the city!");
    if (worker) say(worker, "Come back with more coins!");
    return;
  }
  if (item.car) {
    coins -= price;
    buyCar(stand.item, stand); // cars go on the street, not in your backpack
  } else {
    if (!addToInventory(stand.item)) return;
    coins -= price;
    note("You got a " + item.name + "! " + item.icon);
  }
  if (worker) say(worker, pickWith(Math.random, ["Thank you!", "Enjoy!", "Great choice!"]));
  beep([660, 880], 0.09);
}

// The E key and the CAR/BUY button: buy if you're at a stand, otherwise get in or out of a car.
function useActionButton() {
  const stand = standNearby();
  if (stand) buyFrom(stand);
  else useCarButton();
}

// ----- Health and food -----
function hurtPlayer(amount) {
  if (faintTime > 0) return;
  health = Math.max(0, health - amount);
  if (amount >= 3) hurtFlash = 0.5;
  if (health <= 0) {
    faintTime = 3;
    heldSlot = -1;
    note("You fainted! Waking up in the park...");
  }
}

// After fainting you wake up in the park where you started, feeling better.
function wakeUp() {
  if (myCar) getOutOfCar();
  const park = cells[startCell][startCell];
  player.rag = null;
  player.x = park.x;
  player.z = park.z - 1.5;
  player.y = 1;
  player.vx = player.vy = player.vz = 0;
  health = 100;
  food = Math.max(food, 60);
  clearWanted(); // a fresh start: the police forget about you
  note("You feel better! Eat food to stay healthy.");
}

function updateBackpack(seconds) {
  noteTime -= seconds;
  hurtFlash -= seconds;
  shootWait -= seconds;
  if (faintTime > 0) {
    faintTime -= seconds;
    if (faintTime <= 0) wakeUp();
  } else {
    food = Math.max(0, food - hungerSpeed * seconds);
    if (food <= 0) hurtPlayer(starveHurt * seconds);        // starving hurts
    else if (food > 50) health = Math.min(100, health + healSpeed * seconds); // a full tummy heals you
  }
  updateCoins(seconds);
  updateShots(seconds);
  for (const popup of coinPopups) popup.time += seconds;
  while (coinPopups.length > 0 && coinPopups[0].time > 1.5) coinPopups.shift();
  for (const splat of splats) splat.age += seconds;
  while (splats.length > 0 && splats[0].age > 60) splats.shift(); // old paint washes away
}

// ----- Gold coins -----
// Coins sit on the sidewalks. When you grab one, it pops up somewhere else.
function placeCoin(coin) {
  if (coin.sky) { placeSkyCoin(coin); return; } // a coin up in a sky city (in sky.js)
  const cell = cells[1 + Math.floor(Math.random() * (cityBlocks - 2))][1 + Math.floor(Math.random() * (cityBlocks - 2))];
  const along = (Math.random() * 2 - 1) * 9;
  const side = Math.random() < 0.5 ? -walkPath : walkPath;
  if (Math.random() < 0.5) { coin.x = cell.x + along; coin.z = cell.z + side; }
  else { coin.x = cell.x + side; coin.z = cell.z + along; }
  coin.spin = Math.random() * 6;
}

function updateCoins(seconds) {
  const you = myCar || player;
  const reach = myCar ? 2.5 : 1.3; // a car can scoop up coins from further away
  for (const coin of goldCoins) {
    coin.spin += seconds * 3;
    if (coin.wait > 0) continue; // a Coin Vault coin that hasn't come back yet
    if (Math.abs(coin.x - you.x) > reach || Math.abs(coin.z - you.z) > reach || Math.abs(player.y - (coin.y || 0)) > 3.5) continue;
    if (Math.hypot(coin.x - you.x, coin.z - you.z) > reach) continue;
    const value = coin.sky ? coinValue * skyMoney : coinValue; // Sky City coins are worth more
    coins += value;
    note("+" + value + " coins!");
    beep([988, 1319], 0.06, "square");
    placeCoin(coin);
  }
}

// ----- Toy blasters -----
function shoot() {
  const item = heldItem();
  if (!item || myCar || player.rag || faintTime > 0 || shootWait > 0) return;
  shootWait = item.wait;
  const turn = player.turn;
  const forwardX = Math.sin(turn), forwardZ = Math.cos(turn);
  if (shots.length > 40) shots.shift();
  shots.push({
    item, r: item.size, life: 5, angle: turn, dropping: false, landed: false,
    // It starts at your right hand, a little in front of you.
    x: player.x + forwardX * 0.9 - Math.cos(turn) * 0.36,
    y: player.y - player.r + 1.4,
    z: player.z + forwardZ * 0.9 + Math.sin(turn) * 0.36,
    vx: forwardX * item.speed + player.vx, vy: 1, vz: forwardZ * item.speed + player.vz,
    color: item.paint ? pickWith(Math.random, paintColors) : item.color,
  });
  beep([item.paint ? 220 : 440, item.paint ? 160 : 300], 0.04, "triangle");
}

function updateShots(seconds) {
  for (const shot of shots) {
    shot.life -= seconds;
    if (shot.landed) continue;
    shot.vy -= gravity * (shot.dropping ? 1 : 0.4) * seconds; // foam is light, so it falls slowly
    if (shot.item.boom) { // rockets fly straight and leave a trail of sparks
      shot.vy += gravity * 0.35 * seconds;
      addParticle({ x: shot.x, y: shot.y, z: shot.z, vx: wobble(1), vy: wobble(1), vz: wobble(1), drag: 2, size: 0.12, grow: 0.8, color: pickWith(Math.random, ["#ffd23f", "#ff9f1c", "#dddddd"]), glow: 1, alpha: 0.8, life: 0.4 });
    }
    shot.x += shot.vx * seconds;
    shot.y += shot.vy * seconds;
    shot.z += shot.vz * seconds;
    if (shot.y < shot.r) { shot.y = shot.r; land(shot, true); continue; }
    if (shot.dropping) continue; // falling after a hit: it doesn't hit anything else
    if (shotHitsPerson(shot) || shotHitsBall(shot)) { land(shot, false); continue; }
    touchTNT(shot); // yes, a foam dart can set off TNT!
    for (const solid of solidsNear(shot.x, shot.z)) {
      if (!solid.noCollide && touching(shot, solid)) { land(shot, false); break; }
    }
  }
  for (let n = shots.length - 1; n >= 0; n--) if (shots[n].life <= 0) shots.splice(n, 1);
}

// Paint goes splat. Foam drops to the ground and lies there for a bit.
function land(shot, onGround) {
  if (shot.item.boom) { // rockets explode when they hit anything
    shot.life = 0;
    explosion(shot.x, Math.max(shot.y, 0.5), shot.z, 0.6, "rocket");
    return;
  }
  if (shot.item.paint) {
    shot.life = 0;
    if (onGround) {
      splats.push({ x: shot.x, z: shot.z, color: shot.color, size: 0.4 + Math.random() * 0.4, age: 0, lift: splats.length % 20 });
      if (splats.length > 80) splats.shift();
    }
    for (let n = 0; n < 6; n++) {
      addParticle({ x: shot.x, y: shot.y, z: shot.z, vx: (Math.random() - 0.5) * 4, vy: 1 + Math.random() * 3, vz: (Math.random() - 0.5) * 4, gravity: 1, life: 0.6, size: 0.07, color: shot.color, alpha: 1 });
    }
  } else if (onGround) {
    shot.landed = true;
    shot.life = Math.min(shot.life, 3);
  } else {
    shot.dropping = true;
    shot.vx *= -0.15;
    shot.vz *= -0.15;
    shot.vy = 0;
  }
}

function shotHitsPerson(shot) {
  for (const list of [walkers, workers]) {
    for (const w of list) {
      if (w.rag) continue;
      const dx = shot.x - w.x, dz = shot.z - w.z;
      if (Math.abs(dx) > 1 || Math.abs(dz) > 1) continue;
      if (Math.hypot(dx, dz) > 0.4 * w.look.size + shot.r || shot.y > 2.2 * w.look.size + w.hopHeight) continue;
      hitPerson(w, shot, list === workers);
      return true;
    }
  }
  return false;
}

function hitPerson(w, shot, isWorker) {
  if (shot.item.paint) {
    w.look.shirt = shot.color; // a brand new shirt color!
    say(w, pickWith(Math.random, ["Hey! Paint!", "My shirt!", "Ooh, a new color!"]));
  } else if (isWorker) {
    say(w, "No blasting in the shop! Hee hee!"); // workers stay behind the counter
  } else {
    const speed = Math.hypot(shot.vx, shot.vz) || 1;
    const knock = shot.item.knock;
    startRagdoll(w, shot.vx / speed * knock, 3 + knock * 0.3, shot.vz / speed * knock);
  }
}

function shotHitsBall(shot) {
  for (const ball of balls) {
    const dx = ball.x - shot.x, dy = ball.y - shot.y, dz = ball.z - shot.z;
    if (Math.abs(dx) > 3 || Math.abs(dz) > 3) continue;
    if (Math.hypot(dx, dy, dz) > ball.r + shot.r) continue;
    // Light balls get shoved a lot, heavy balls only a little.
    const push = 0.6 * shot.item.weight / (shot.item.weight + ball.mass);
    ball.vx += shot.vx * push;
    ball.vz += shot.vz * push;
    ball.vy += Math.hypot(shot.vx, shot.vz) * push * 0.3;
    return true;
  }
  return false;
}

// ----- Drawing things in the world -----
function drawBackpackThings(eye, time) {
  for (const coin of goldCoins) {
    if (coin.wait > 0 || Math.hypot(coin.x - eye[0], coin.z - eye[2]) > detailDistance) continue;
    save3D();
    move3D(coin.x, (coin.y || 0) + 1 + Math.sin(time * 2 + coin.spin) * 0.1, coin.z);
    turnY(coin.spin);
    shape3D("ball", 0, 0, 0, 0.35, 0.35, 0.07, "#ffd23f", 0.6);
    shape3D("ball", 0, 0, 0, 0.24, 0.24, 0.09, "#f4b400", 0.6); // the middle of the coin
    restore3D();
  }
  for (const splat of splats) {
    const fade = Math.min(1, (60 - splat.age) / 10);
    shape3D("disc", splat.x, 0.13 + splat.lift * 0.002, splat.z, splat.size, 1, splat.size, splat.color, 0.2, fade);
  }
  for (const shot of shots) drawShot(shot);
}

function drawShot(shot) {
  if (shot.item.paint) {
    shape3D("ball", shot.x, shot.y, shot.z, shot.r, shot.r, shot.r, shot.color, 0.3);
    return;
  }
  save3D();
  move3D(shot.x, shot.y, shot.z);
  turnY(shot.landed || shot.dropping ? shot.angle : Math.atan2(shot.vx, shot.vz));
  if (shot.item.boom) { // a little rocket: body, white nose, fins
    shape3D("box", 0, 0, 0, 0.14, 0.14, 0.45, shot.color);
    shape3D("cone", 0, 0, 0.3, 0.08, 0.15, 0.08, "#ffffff");
    shape3D("box", 0, 0, -0.2, 0.3, 0.03, 0.12, "#e63946");
    shape3D("box", 0, 0, -0.2, 0.03, 0.3, 0.12, "#e63946");
    shape3D("ball", 0, 0, -0.27, 0.07, 0.07, 0.07, "#ffd23f", 1); // flame
  } else   if (shot.item.key === "mega") { // a giant foam ball with a stripe
    shape3D("ball", 0, 0, 0, shot.r, shot.r, shot.r, shot.color);
    shape3D("ball", 0, 0, 0, shot.r * 1.02, shot.r * 0.3, shot.r * 1.02, shot.item.tip);
  } else { // a foam dart with a soft tip
    shape3D("box", 0, 0, 0, 0.09, 0.09, 0.32, shot.color);
    shape3D("ball", 0, 0, 0.17, 0.065, 0.065, 0.065, shot.item.tip);
  }
  restore3D();
}

// Models of the things for sale, about the size of your hand. Blasters point forward (+z).
function drawItemModel(key) {
  const item = itemTypes[key];
  if (item.blaster) { drawBlasterModel(key); return; }
  if (key === "apple") {
    shape3D("ball", 0, 0, 0, 0.17, 0.16, 0.17, "#e63946");
    shape3D("box", 0, 0.18, 0, 0.025, 0.08, 0.025, "#6b4528");          // stem
    shape3D("ball", 0.05, 0.19, 0, 0.06, 0.02, 0.035, "#3e9b4a");        // leaf
  } else if (key === "sandwich") {
    shape3D("box", 0, -0.07, 0, 0.36, 0.07, 0.28, "#e0b46a");            // bread
    shape3D("box", 0, -0.02, 0, 0.39, 0.03, 0.31, "#6bbf59");            // lettuce
    shape3D("box", 0, 0.01, 0, 0.37, 0.03, 0.29, "#ffd166");             // cheese
    shape3D("box", 0, 0.04, 0, 0.34, 0.03, 0.26, "#e63946");             // tomato
    shape3D("box", 0, 0.09, 0, 0.36, 0.07, 0.28, "#e0b46a");             // bread on top
  } else if (key === "pizza") {
    turnX(-0.6); // tip it up so you can see the toppings
    shape3D("disc", 0, 0, 0, 0.26, 1, 0.26, "#d9a05b");                  // crust
    shape3D("disc", 0, 0.02, 0, 0.22, 1, 0.22, "#ffd166");               // cheese
    for (const [px, pz] of [[0.1, 0], [-0.08, 0.08], [-0.05, -0.1], [0.06, 0.12], [0.04, -0.06]]) {
      shape3D("disc", px, 0.035, pz, 0.04, 1, 0.04, "#c1121f");          // pepperoni
    }
  } else if (key === "juice") {
    shape3D("box", 0, 0, 0, 0.18, 0.3, 0.12, "#06d6a0");
    shape3D("box", 0, 0, 0.065, 0.12, 0.12, 0.01, "#ff9f1c");            // label with an orange on it
    shape3D("box", 0.04, 0.2, 0, 0.02, 0.14, 0.02, "#ffffff");           // straw
  } else if (key === "sleigh") { // a toy sleigh with its reindeer
    move3D(0, -0.2, -0.3);
    stretch3D(0.08, 0.08, 0.08);
    drawSleighModel(performance.now() / 1000, false, true);
  } else if (key === "heli") { // a toy helicopter to show what you can buy
    move3D(0, -0.2, 0);
    stretch3D(0.11, 0.11, 0.11);
    drawHeli({ color: "#3a86ff", flying: true });
  }
}

function drawBlasterModel(key) {
  const item = itemTypes[key];
  if (key === "rocket") { // a tube on your shoulder, with a rocket peeking out
    shape3D("box", 0, 0.05, 0.05, 0.18, 0.18, 0.7, item.color);
    shape3D("box", 0, 0.05, 0.41, 0.21, 0.21, 0.04, "#ffd23f");
    shape3D("cone", 0, 0.05, 0.47, 0.07, 0.12, 0.07, "#ffffff");
    shape3D("box", 0, -0.16, -0.05, 0.09, 0.2, 0.11, "#333333");
    shape3D("box", 0.1, 0.15, 0.1, 0.03, 0.08, 0.1, "#333333"); // sight
  } else   if (key === "mega") {
    shape3D("box", 0, 0, 0, 0.2, 0.22, 0.55, item.color);
    shape3D("ball", 0, 0.05, 0.05, 0.17, 0.17, 0.17, item.tip);            // the ball drum
    shape3D("box", 0, 0.02, 0.38, 0.15, 0.15, 0.25, item.tip);             // fat barrel
    shape3D("box", 0, -0.18, -0.15, 0.1, 0.22, 0.12, "#333333");           // handle
  } else {
    shape3D("box", 0, 0, 0, 0.12, 0.16, 0.42, item.color);
    shape3D("box", 0, 0.02, 0.3, 0.07, 0.07, 0.22, "#eeeeee");             // barrel
    shape3D("box", 0, 0.02, 0.42, 0.09, 0.09, 0.04, item.tip);             // bright tip, so it looks like a toy
    shape3D("box", 0, -0.16, -0.12, 0.09, 0.2, 0.11, "#333333");           // handle
    if (item.paint) shape3D("ball", 0, 0.15, -0.02, 0.1, 0.1, 0.1, item.tip, 0.3); // paint tank
    else shape3D("box", 0, 0.1, 0.12, 0.03, 0.05, 0.03, "#333333");        // sight
  }
}

// A stand in a shop: a little table with the thing for sale spinning on top.
function drawStand(stand, time, close) {
  const { x, z } = stand;
  shape3D("box", x, 0.45, z, 0.8, 0.9, 0.8, "#ffffff", 0.2);
  shape3D("box", x, 0.92, z, 0.9, 0.06, 0.9, stand.topColor, 0.2);
  shape3D("disc", x, 0.96, z, 0.3, 1, 0.3, "#f4f1ea", 0.4);                 // a little plate
  if (!close) return;
  save3D();
  move3D(x, 1.25 + Math.sin(time * 2 + x) * 0.05, z);
  turnY(time * 1.5 + x);
  stretch3D(1.3, 1.3, 1.3);
  drawItemModel(stand.item);
  restore3D();
}

// ----- The bars and the inventory at the bottom of the screen -----
function backpackLayout() {
  // On phones, leave room on the right for the round buttons.
  const width = canvas.width < 760 ? canvas.width - 150 : canvas.width;
  const gap = 6;
  const slot = Math.max(26, Math.min(54, Math.floor((width - 20) / backpackSlots) - gap));
  const total = backpackSlots * (slot + gap) - gap;
  const left = Math.max(8, (width - total) / 2);
  const slotsY = canvas.height - slot - 10;
  return { slot, gap, total, left, slotsY, barsY: slotsY - 30 };
}

function slotAt(x, y) {
  const l = backpackLayout();
  if (y < l.slotsY || y > l.slotsY + l.slot) return -1;
  const n = Math.floor((x - l.left) / (l.slot + l.gap));
  return n >= 0 && n < backpackSlots && x - l.left - n * (l.slot + l.gap) <= l.slot ? n : -1;
}

function drawBar(x, y, width, amount, color, label) {
  pen.fillStyle = "rgba(0,0,0,0.5)";
  pen.beginPath();
  pen.roundRect(x, y, width, 20, 8);
  pen.fill();
  pen.fillStyle = color;
  pen.beginPath();
  pen.roundRect(x + 2, y + 2, Math.max(0, (width - 4) * amount / 100), 16, 6);
  pen.fill();
  pen.fillStyle = "white";
  pen.font = "bold 13px system-ui";
  pen.fillText(label + " " + Math.ceil(amount), x + 8, y + 15);
}

function drawBackpackHud(time) {
  const l = backpackLayout();
  const half = (l.total - 8) / 2;
  // Bars blink when they are low.
  const lowBlink = Math.sin(time * 8) > 0;
  drawBar(l.left, l.barsY, half, health, health < 25 && lowBlink ? "#ff8a8a" : "#e63946", "❤️ Health");
  drawBar(l.left + half + 8, l.barsY, half, food, food < 25 && lowBlink ? "#ffe07a" : "#f4a261", "🍗 Food");

  pen.font = "bold 16px system-ui";
  pen.strokeStyle = "rgba(0,0,0,0.6)";
  pen.lineWidth = 4;
  pen.fillStyle = "#ffd23f";
  pen.strokeText("🪙 " + coins + " coins", l.left, l.barsY - 8);
  pen.fillText("🪙 " + coins + " coins", l.left, l.barsY - 8);

  for (let n = 0; n < backpackSlots; n++) {
    const x = l.left + n * (l.slot + l.gap), y = l.slotsY;
    const slot = inventory[n];
    pen.fillStyle = n === heldSlot ? "rgba(255,210,63,0.75)" : "rgba(0,0,0,0.45)";
    pen.beginPath();
    pen.roundRect(x, y, l.slot, l.slot, 8);
    pen.fill();
    pen.strokeStyle = n === heldSlot ? "#ffd23f" : "rgba(255,255,255,0.5)";
    pen.lineWidth = 2;
    pen.stroke();
    pen.fillStyle = "rgba(255,255,255,0.7)";
    pen.font = "bold 11px system-ui";
    pen.fillText(n + 1, x + 4, y + 12); // the number key for this slot
    if (!slot) continue;
    pen.textAlign = "center";
    pen.font = Math.floor(l.slot * 0.55) + "px system-ui";
    pen.fillText(itemTypes[slot.type].icon, x + l.slot / 2, y + l.slot * 0.72);
    if (slot.count > 1) {
      pen.font = "bold 13px system-ui";
      pen.fillStyle = "white";
      pen.fillText("x" + slot.count, x + l.slot - 12, y + l.slot - 4);
    }
    pen.textAlign = "left";
  }

  if (noteTime > 0) {
    pen.textAlign = "center";
    pen.font = "bold 20px system-ui";
    pen.strokeText(noteText, canvas.width / 2, l.barsY - 40);
    pen.fillStyle = "white";
    pen.fillText(noteText, canvas.width / 2, l.barsY - 40);
    pen.textAlign = "left";
  }
  // Coins you earned float up from the spot. More coins = bigger numbers!
  pen.textAlign = "center";
  pen.strokeStyle = "rgba(0,0,0,0.6)";
  pen.lineWidth = 4;
  for (const popup of coinPopups) {
    const spot = toScreen(popup.x, popup.y + popup.time * 1.5, popup.z);
    if (!spot) continue;
    pen.globalAlpha = Math.max(0, 1 - popup.time / 1.5);
    pen.font = "bold " + (18 + Math.min(popup.amount, 20)) + "px system-ui";
    pen.strokeText("+" + popup.amount + " 🪙", spot.x, spot.y);
    pen.fillStyle = "#ffd23f";
    pen.fillText("+" + popup.amount + " 🪙", spot.x, spot.y);
  }
  pen.globalAlpha = 1;
  pen.textAlign = "left";
  if (hurtFlash > 0) { // the screen flashes red when you get hurt
    pen.fillStyle = "rgba(255,0,0," + (hurtFlash * 0.5) + ")";
    pen.fillRect(0, 0, canvas.width, canvas.height);
  }
  if (faintTime > 0) { // everything goes dark while you're fainted
    pen.fillStyle = "rgba(0,0,0," + Math.min(0.8, (3 - faintTime) * 0.6) + ")";
    pen.fillRect(0, 0, canvas.width, canvas.height);
  }
  drawPriceTags();
}

// Inside a shop, a price tag floats over each stand.
function drawPriceTags() {
  const room = myCar || player.y > roomHeight ? null : roomAround(player.x, player.z);
  let stands = room ? room.room.things : [];
  if (!myCar) { // and the market stalls close by, outside or in Sky City
    stands = stands.concat(skyStands.filter((s) => Math.abs(player.y - s.floor) < 4 && Math.hypot(s.x - player.x, s.z - player.z) < 7));
  }
  pen.textAlign = "center";
  pen.font = "bold 13px system-ui";
  for (const thing of stands) {
    if (thing.kind !== "stand" && thing.kind !== "carStand") continue;
    const spot = toScreen(thing.x, (thing.floor || 0) + (thing.tagY || 1.75), thing.z);
    if (!spot) continue;
    const item = itemTypes[thing.item];
    const words = item.icon + " " + item.name + ": " + priceOf(thing) + " coins";
    const width = pen.measureText(words).width + 12;
    pen.fillStyle = "#fff6c2";
    pen.beginPath();
    pen.roundRect(spot.x - width / 2, spot.y - 18, width, 22, 6);
    pen.fill();
    pen.fillStyle = "#333";
    pen.fillText(words, spot.x, spot.y - 3);
  }
  pen.textAlign = "left";
}
