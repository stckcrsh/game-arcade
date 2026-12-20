// ===== COINS, SHOP, AND CATCHING WILD MONSTERS =====
let coins = startCoins;
let bag = [0, 0, 0]; // how many of each shop item you have
let caught = []; // names of the kinds of monster you have caught
let groundCoins = [];
let wild = null; // the wild monster walking around this area
let wildWait = 0; // seconds until another wild monster comes
let meet = null; // what is happening while you try to catch one

function randomSpot() {
  return { x: 80 + Math.random() * 640, y: 170 + Math.random() * 240 };
}

function fillGroundCoins() {
  groundCoins = [];
  for (let i = 0; i < 6; i++) groundCoins.push(randomSpot());
}

function addWild() {
  const area = areas[areaNumber];
  const choices = area.wild;
  const spot = randomSpot();
  if (Math.abs(spot.x - player.x) < 170) return; // too close, so try again soon
  const monster = choices[Math.floor(Math.random() * choices.length)];
  const level = area.lowLevel + Math.floor(Math.random() * (area.highLevel - area.lowLevel + 1));
  wild = { monster, level, x: spot.x, y: spot.y, goal: randomSpot() };
}

function fillArea() {
  fillGroundCoins();
  wild = null;
  wildWait = 0;
}

function updateArea(seconds) {
  // Keep only the coins you are NOT touching. The others go in your pocket.
  const left = groundCoins.filter((coin) => Math.hypot(coin.x - player.x, coin.y - player.y) > 32);
  if (left.length < groundCoins.length) {
    coins += (groundCoins.length - left.length) * coinValue;
    groundCoins = left;
    if (left.length === 0) fillGroundCoins(); // so you can never run out
    finishStep("coin");
    saveGame();
  }

  if (!wild) {
    wildWait -= seconds;
    if (wildWait <= 0) addWild();
    return;
  }
  const far = Math.hypot(wild.goal.x - wild.x, wild.goal.y - wild.y);
  if (far < 10) {
    wild.goal = randomSpot();
  } else {
    wild.x += ((wild.goal.x - wild.x) / far) * wildSpeed * seconds;
    wild.y += ((wild.goal.y - wild.y) / far) * wildSpeed * seconds;
  }
  if (Math.hypot(wild.x - player.x, wild.y - player.y) < 45) startMeet();
}

// ===== SHOP =====
function buy(number) {
  const item = shopItems[number];
  if (!item) return;
  if (coins < item.price) {
    showMessage("You need more coins!");
    return;
  }
  coins -= item.price;
  bag[number] += 1;
  showMessage("You got a " + item.name + "!");
  if (item.catchChance) finishStep("buy");
  saveGame();
}

// ===== CATCHING =====
function startMeet() {
  // step is "pick", "throw", "caught" or "gone"
  meet = { monster: wild.monster, level: wild.level, step: "pick", time: 0, item: 0, bonus: 0, text: "A wild level " + wild.level + " " + wild.monster.name + "!" };
  screen = "meet";
  messageTime = 0;
  touchSpot = null;
}

function endMeet() {
  wild = null;
  wildWait = 3;
  meet = null;
  screen = "walk";
}

// 0 and 1 are bubbles, 2 is a cookie, 3 is leave.
function meetChoice(number) {
  if (meet.step !== "pick") return;
  if (number === 3) return endMeet();
  const item = shopItems[number];
  if (!item) return;
  if (bag[number] === 0) {
    meet.text = "No " + item.name + " left! Get one at the shop.";
    return;
  }
  if (item.catchBonus && meet.bonus > 0) {
    meet.text = "It's full! Throw a bubble now.";
    return;
  }
  bag[number] -= 1;
  if (item.catchBonus) {
    meet.bonus = item.catchBonus;
    meet.text = "Yum! Now it's easier to catch.";
  } else {
    meet.item = number;
    meet.step = "throw";
    meet.time = 1.5;
    meet.text = "Wobble... wobble...";
  }
  saveGame();
}

function updateMeet(seconds) {
  if (meet.step === "pick") return;
  meet.time -= seconds;
  if (meet.time > 0) return;
  if (meet.step !== "throw") return endMeet();

  // Math.random() picks a number from 0 to 1, like rolling a dice.
  const chance = shopItems[meet.item].catchChance + meet.bonus - meet.level * levelToughness;
  if (Math.random() < chance) {
    meet.step = "caught";
    meet.time = 2;
    coins += catchReward;
    if (!caught.includes(meet.monster.name)) caught.push(meet.monster.name);
    meet.text = "You caught " + meet.monster.name + "! +" + catchReward + " coins";
    finishStep("catch");
    saveGame();
  } else if (Math.random() < runAwayChance) {
    meet.step = "gone";
    meet.time = 1.7;
    meet.text = meet.monster.name + " ran away!";
  } else {
    meet.step = "pick";
    meet.text = "Pop! It got out. Try again!";
  }
}

// ===== DRAWING THEM =====
function drawItem(number, x, y, size) {
  if (number === 2) {
    circle(x, y, size, "#c98b4a");
    for (const [a, b] of [[-0.4, -0.3], [0.35, -0.4], [0, 0.15], [-0.4, 0.5], [0.5, 0.4]]) circle(x + a * size, y + b * size, size * 0.14, "#4a2c17");
    return;
  }
  circle(x, y, size, number === 1 ? "rgba(255,190,50,0.6)" : "rgba(110,205,255,0.6)");
  oval(x - size * 0.35, y - size * 0.4, size * 0.25, size * 0.16, "white");
}

function drawAreaThings() {
  for (const coin of groundCoins) {
    circle(coin.x, coin.y, 10, "#b97a10");
    circle(coin.x, coin.y, 7, "#ffd23f");
  }
  if (wild) {
    drawMonster(wild.monster, wild.x, wild.y, 0.8);
    words("Lv " + wild.level, wild.x, wild.y - 44, 17, "#222");
  }
}

function drawShop() {
  pen.fillStyle = "#5b3f63";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  words("Shop: you have " + coins + " coins", 400, 65, 32, "white");
  shopItems.forEach((item, i) => {
    const box = cardBox(i, shopItems.length);
    const middle = box.x + box.width / 2;
    drawCard(box, "#f5efe0");
    drawItem(i, middle, 190, i === 1 ? 52 : 38);
    words(item.name, middle, 290, 26, "#222");
    words(item.about, middle, 320, 18, "#222");
    words(item.price + " coins", middle, 355, 24, "#8a5a00");
    words("You have " + bag[i], middle, 388, 18, "#222");
  });
  words("Tap to buy, or press 1, 2 or 3. Shop button to leave.", 400, 455, 22, "white");
}

function drawMeet() {
  drawArea();
  oval(400, 255, 130, 24, "rgba(0,0,0,0.2)");
  if (meet.step !== "gone") drawMonster(meet.monster, 400, 195, 1.8);
  if (meet.step === "throw") {
    // The bubble flies for the first part, then wobbles around the monster.
    const flown = Math.min(1, (1.5 - meet.time) / 0.5);
    const wobble = flown === 1 ? Math.sin(meet.time * 18) * 8 : 0;
    drawItem(meet.item, 100 + 300 * flown + wobble, 320 - 125 * flown, 30 + 65 * flown);
  }
  if (meet.step === "caught") drawItem(meet.item, 400, 195, 95);
  pen.fillStyle = "#10181f";
  pen.fillRect(100, 14, 600, 50);
  words(meet.text, 400, 48, 25, "white");
  for (let i = 0; i < 4; i++) {
    const box = cardBox(i, 4);
    const middle = box.x + box.width / 2;
    drawCard(box, meet.step === "pick" ? "#f5efe0" : "#a9a69d");
    if (i < 3) drawItem(i, middle, 370, 25);
    else words("👋", middle, 385, 42, "#222");
    words(i < 3 ? shopItems[i].name : "Leave", middle, 428, 22, "#222");
    words(i < 3 ? "You have " + bag[i] : "Press 4", middle, 456, 17, "#222");
  }
}
