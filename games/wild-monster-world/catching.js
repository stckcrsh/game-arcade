// ===== COINS, SHOP, AND CATCHING WILD MONSTERS =====
let coins = startCoins;
let bag = [0, 0, 0]; // how many of each shop item you have
let caught = []; // names of the kinds of monster you have caught
let groundCoins = [];
let wild = null; // the wild monster walking around this area
let wildWait = 0; // seconds until another wild monster comes
let meet = null; // what is happening while you try to catch one

function randomSpot() {
  return { x: 80 + Math.random() * 640, y: 50 + Math.random() * 460 };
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
    wild.facing = Math.atan2(wild.goal.x - wild.x, wild.goal.y - wild.y);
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
  // step is "pick", "bash", "throw", "caught" or "gone"
  meet = { monster: wild.monster, level: wild.level, hp: 100, myHp: starter.hp, step: "pick", time: 0, item: 0, bonus: 0, text: "A wild level " + wild.level + " " + wild.monster.name + "!" };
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

// How likely is a bubble to work? Weak monsters and cookies make it easier.
function catchChance(number) {
  const weak = (1 - meet.hp / 100) * weakenBonus;
  const chance = shopItems[number].catchChance + meet.bonus + weak - meet.level * levelToughness;
  return keepBetween(chance, 0.05, 0.99);
}

function howHard(chance) {
  if (chance >= 0.7) return { word: "EASY", color: "#5fd068" };
  if (chance >= 0.4) return { word: "MEDIUM", color: "#ffd166" };
  return { word: "HARD", color: "#ff6b5e" };
}

// Your buddy bashes the wild monster to make it weaker.
function bash() {
  const damage = Math.round(quickMove.damage * levelPower(buddyLevel, meet.level));
  // It never goes below 1 HP, so it is always still there to catch.
  meet.hp = Math.max(1, meet.hp - damage);
  const back = Math.round((6 + Math.random() * 8) * levelPower(meet.level, buddyLevel));
  meet.myHp = Math.max(0, meet.myHp - back);
  meet.step = "bash";
  meet.time = 1.3;
  meet.text = starter.moves[0] + "! It lost " + damage + " HP and hit back for " + back + ".";
}

// 0 and 1 are bubbles, 2 is a cookie, 3 is bash, 4 is leave.
function meetChoice(number) {
  if (meet.step !== "pick") return;
  if (number === 4) return endMeet();
  if (number === 3) return bash();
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
  if (meet.step === "bash") {
    if (meet.myHp > 0) {
      meet.step = "pick";
      meet.text = meet.hp === 1 ? "It's super weak! Throw a bubble!" : "It's weaker now. Bash again, or throw!";
    } else {
      meet.step = "gone";
      meet.time = 2;
      meet.text = starter.name + " is too tired. You ran back!";
    }
    return;
  }
  if (meet.step !== "throw") return endMeet();

  // Math.random() picks a number from 0 to 1, like rolling a dice.
  const chance = catchChance(meet.item);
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
  startCloseCamera();
  const part = keepBetween((1.3 - meet.time) / 0.5, 0, 1);
  const jump = meet.step === "bash" ? Math.sin(part * Math.PI) : 0;
  const shake = meet.step === "bash" && part > 0.4 && part < 1 ? Math.sin(meet.time * 50) * 0.2 : 0;
  drawMonster3D(starter, -5 + jump * 4.5, 0.5, 1.1, 1.4, jump * 1.2);
  if (meet.step !== "gone" || meet.myHp === 0) drawMonster3D(meet.monster, 3 + shake, 0, -0.6, 1.5);
  const bubbleColor = meet.item === 1 ? "#ffbe32" : "#6ecdff";
  if (meet.step === "throw") {
    // The bubble flies for the first part, then wobbles around the monster.
    const flown = Math.min(1, (1.5 - meet.time) / 0.5);
    const wobble = flown === 1 ? Math.sin(meet.time * 18) * 0.25 : 0;
    const size = 0.5 + 2 * flown;
    const arc = Math.sin(flown * Math.PI) * 2;
    shape3D("ball", -4 + 7 * flown + wobble, 1.7 + arc, 8 - 8 * flown, size, size, size, bubbleColor, 0.5, 0.5);
  }
  if (meet.step === "caught") shape3D("ball", 3, 1.7, 0, 2.5, 2.5, 2.5, bubbleColor, 0.5, 0.5);
  finishFrame();

  drawTextBox(meet.text);
  drawHealth(starter.name, buddyLevel, meet.myHp, starter.hp, 85);
  drawHealth(meet.monster.name, meet.level, meet.hp, 100, 465);
  // The catch meter: how hard is it to catch with a plain Bubble?
  const chance = catchChance(0);
  const hard = howHard(chance);
  pen.fillStyle = "#10181f";
  pen.fillRect(465, 136, 250, 30);
  words("Catching it is " + hard.word, 590, 157, 18, hard.color);

  const labels = [...shopItems.map((item) => item.name), "Bash!", "Leave"];
  for (let i = 0; i < 5; i++) {
    const box = cardBox(i, 5);
    const middle = box.x + box.width / 2;
    drawCard(box, meet.step === "pick" ? "#f5efe0" : "#a9a69d");
    if (i < 3) drawItem(i, middle, 360, 18);
    else words(i === 3 ? "💥" : "👋", middle, 375, 32, "#222");
    words(labels[i], middle, 408, 19, "#222");
    if (i < 2) words(Math.round(catchChance(i) * 100) + "% catch", middle, 432, 16, "#222");
    if (i === 2) words("+" + Math.round(shopItems[2].catchBonus * 100) + "% catch", middle, 432, 16, "#222");
    if (i === 3) words("Weakens it", middle, 432, 16, "#222");
    words(i < 3 ? "You have " + bag[i] : "Press " + (i + 1), middle, 458, 15, "#555");
  }
}
