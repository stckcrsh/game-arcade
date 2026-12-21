// ===== BATTLERS: explorers who want to battle you =====
// There is one for each area, in the same order as the areas list.
const battlers = [
  { name: "Twiggy", shirt: "#8f5fc2", hat: "#f2a541", monster: wildMonsters.hopstump, level: 8 },
  { name: "Captain Flip", shirt: "#f5f5f5", hat: "#27496d", monster: wildMonsters.sandwitch, level: 18 },
  { name: "Granny Blaze", shirt: "#c9304f", hat: "#dcdcdc", monster: wildMonsters.embermoth, level: 28 },
  { name: "Coach Chilly", shirt: "#4fb8ff", hat: "#ffffff", monster: wildMonsters.sundaemon, level: 38 },
  { name: "Breezy Bea", shirt: "#ffd166", hat: "#b46bff", monster: wildMonsters.puffwhale, level: 50 },
];
const battlerSpot = { x: 560, y: 200 };

let battle = null; // what is happening in the battle
let justAsked = false; // stops a battler asking again until you walk away

function checkBattler() {
  const far = Math.hypot(battlerSpot.x - player.x, battlerSpot.y - player.y);
  if (far > 100) justAsked = false;
  if (far > 55 || justAsked) return;
  justAsked = true;
  touchSpot = null;
  messageTime = 0;
  screen = "ask";
}

// 0 is yes and 1 is no.
function answerBattler(number) {
  if (number === 0) startBattle();
  if (number === 1) {
    screen = "walk";
    showMessage("OK! Come back when you're ready.");
  }
}

function startBattle() {
  const battler = battlers[areaNumber];
  // step is "pick", "mine", "theirs", "won" or "lost"
  battle = { battler, step: "pick", time: 0, myHp: leader.hp, theirHp: 100, rests: restTimes, hurt: "", text: "Pick a move!" };
  screen = "battle";
}

// A higher level hits harder, but never less than 0.6 or more than 1.6 times.
function levelPower(attackLevel, defendLevel) {
  return keepBetween(1 + (attackLevel - defendLevel) * 0.02, 0.6, 1.6);
}

// 0 is the quick move, 1 is the big move, 2 is rest.
function battleMove(number) {
  if (battle.step !== "pick" || number < 0 || number > 2) return;
  battle.hurt = "";
  battle.attacking = number !== 2; // resting does not jump forward
  if (number === 2) {
    if (battle.rests === 0) {
      battle.text = "No rests left! Pick another move.";
      return;
    }
    battle.rests -= 1;
    battle.myHp = Math.min(leader.hp, battle.myHp + restHeal);
    battle.text = leader.name + " rested and feels better!";
  } else {
    const move = number === 0 ? quickMove : bigMove;
    if (Math.random() < move.hitChance) {
      const damage = Math.round(move.damage * levelPower(leader.level, battle.battler.level));
      battle.theirHp = Math.max(0, battle.theirHp - damage);
      battle.hurt = "them";
      battle.text = leader.moves[number] + "! It took " + damage + " HP!";
    } else {
      battle.text = leader.moves[number] + " missed!";
    }
  }
  battle.step = "mine";
  battle.time = 1.3;
}

function theirMove() {
  const strength = 10 + Math.random() * 10;
  const damage = Math.round(strength * levelPower(battle.battler.level, leader.level));
  battle.myHp = Math.max(0, battle.myHp - damage);
  battle.hurt = "me";
  battle.text = battle.battler.monster.name + " hit back! It took " + damage + " HP!";
  battle.step = "theirs";
  battle.time = 1.3;
}

// Battles take turns: you, then them, then back to you.
function updateBattle(seconds) {
  if (battle.step === "pick") return;
  battle.time -= seconds;
  if (battle.time > 0) return;
  battle.hurt = "";
  if (battle.step === "mine") {
    if (battle.theirHp === 0) winBattle();
    else theirMove();
  } else if (battle.step === "theirs") {
    if (battle.myHp === 0) {
      battle.step = "lost";
      battle.time = 2.5;
      battle.text = "So close! Train more and try again.";
    } else {
      battle.step = "pick";
      battle.text = "Your turn! Pick a move.";
    }
  } else {
    battle = null;
    screen = "walk";
    finishStep("battle");
  }
}

function winBattle() {
  // Only the leader who fought gets stronger.
  myMonsters[team[0]].level = Math.min(highestLevel, leader.level + winLevels);
  updateLeader();
  coins += winCoins;
  battle.step = "won";
  battle.time = 2.5;
  battle.text = "You won! " + leader.name + " is Lv " + leader.level + " now! +" + winCoins + " coins";
  saveGame();
}

// ===== DRAWING THEM =====

function drawTextBox(text) {
  pen.fillStyle = "#10181f";
  pen.fillRect(60, 14, 680, 50);
  words(text, 400, 48, 25, "white");
}

function drawAsk() {
  const battler = battlers[areaNumber];
  startCloseCamera();
  drawBattler3D(-3, 0, 0.3, 1.5);
  drawMonster3D(battler.monster, 2.6, 0, -0.3, 1.4);
  finishFrame();
  drawTextBox(battler.name + ": Are you ready to battle?");
  drawCard({ x: 200, y: 296, width: 400, height: 28 }, "#f5efe0");
  words(battler.monster.name + " Lv " + battler.level + "  (yours is Lv " + leader.level + ")", 400, 317, 21, "#222");
  ["Yes!", "Not yet"].forEach((answer, i) => {
    const box = cardBox(i, 2);
    drawCard(box, i === 0 ? "#9be28a" : "#f5efe0");
    words(answer, box.x + box.width / 2, 412, 38, "#222");
    words(i === 0 ? "Press Y" : "Press N", box.x + box.width / 2, 450, 18, "#222");
  });
}

function drawHealth(name, level, hp, most, x) {
  pen.fillStyle = "#10181f";
  pen.fillRect(x, 74, 250, 58);
  words(name + "  Lv " + level, x + 125, 96, 18, "white");
  pen.fillStyle = "#55606b";
  pen.fillRect(x + 12, 106, 226, 18);
  pen.fillStyle = hp > most * 0.3 ? "#5fd068" : "#ff6b5e";
  pen.fillRect(x + 12, 106, 226 * (hp / most), 18);
  words(hp + " HP", x + 125, 121, 15, "white");
}

function drawBattle() {
  const theirs = battle.battler;
  const shake = Math.sin(battle.time * 50) * 0.25;
  // The attacker jumps forward at the start of its turn.
  const part = keepBetween((1.3 - battle.time) / 0.5, 0, 1);
  const jump = Math.sin(part * Math.PI);
  const myJump = battle.step === "mine" && battle.attacking ? jump : 0;
  const theirJump = battle.step === "theirs" ? jump : 0;
  startCloseCamera();
  if (battle.step !== "lost") {
    drawMonster3D(leader, -5 + myJump * 5 + (battle.hurt === "me" ? shake : 0), 0, 1.1, 1.5, myJump * 1.2);
  }
  if (battle.step !== "won") {
    drawMonster3D(theirs.monster, 5 - theirJump * 5 + (battle.hurt === "them" ? shake : 0), 0, -1.1, 1.5, theirJump * 1.2);
  }
  finishFrame();
  drawTextBox(battle.text);
  drawHealth(leader.name, leader.level, battle.myHp, leader.hp, 85);
  drawHealth(theirs.monster.name, theirs.level, battle.theirHp, 100, 465);

  const names = [...leader.moves, "Rest"];
  const abouts = ["Always hits", "Strong, but can miss", battle.rests + " left, +" + restHeal + " HP"];
  names.forEach((name, i) => {
    const box = cardBox(i, 3);
    const middle = box.x + box.width / 2;
    drawCard(box, battle.step === "pick" ? "#f5efe0" : "#a9a69d");
    words(name, middle, 395, 27, "#222");
    words(abouts[i], middle, 428, 18, "#222");
    words("Press " + (i + 1), middle, 458, 16, "#555");
  });
}
