// ===== SETTINGS: change these numbers and see what happens! =====
const christmas = false;  // 🎄 true = snow, Santa hats and candy canes!
const strongestShot = 11; // how fast the ball goes at full power
const hopPower = 6;       // how high a Hop shot jumps
const gravity = 18;       // smaller = floaty, like the moon
const grassDrag = 2;      // bigger = the ball stops sooner
const jellyBounce = 6;    // how hard jellies throw the ball
const noodleSpeed = 1.6;  // how fast the noodle spins
const chickenKick = 5;    // how high chickens kick the ball
const fanPower = 12;      // how hard fans blow
const slimeStick = 5;     // bigger = slime stops the ball faster
const mushroomSlow = 1.5; // touching a mushroom divides your speed by this
const trampolineBounce = 9; // how high trampolines throw the ball
const sockStink = 10;     // how hard a stinky sock pushes the ball away
const sockSmell = 1.5;    // how far away you can smell the sock
const friesZoom = 5;      // bigger = french fries make the ball zoom faster
const friendBonk = 1;     // how hard you knock a friend's ball (2 = super hard, 0 = off)
const shotsPerTurn = 1;   // shots you get before passing the phone
const mostShots = 10;     // after this many shots, the hole is over for you
const builderWide = 7;    // how many squares across the course builder has
const builderTall = 9;    // how many squares down
const chickenWalk = 1;    // how far chickens in the builder walk to each side
const fanReach = 4;       // how far fans in the builder blow
const tallestHill = 3;    // how many steps up the builder lets you go (9 at most)
const leaderboardSize = 10; // how many best scores the leaderboard keeps

// The icons players can pick. Add your own!
const icons = {
  "🦊": "Fox", "🐸": "Frog", "🐙": "Octopus", "🐤": "Chick", "🍕": "Pizza",
  "🤖": "Robot", "👽": "Alien", "🦖": "Dino", "🦄": "Unicorn", "🐼": "Panda",
  "🌮": "Taco", "👻": "Ghost", "🐢": "Turtle", "🍩": "Donut", "🚀": "Rocket",
  "🦈": "Shark", "🐝": "Bee", "🥑": "Avocado", "🧀": "Cheese", "🐵": "Monkey",
};

// What each player starts with. The color is the edge of their ball.
const allPlayers = [
  { face: "🦊", nickname: "", color: "#ff6b4a" },
  { face: "🐸", nickname: "", color: "#58d05e" },
  { face: "🐙", nickname: "", color: "#b47cff" },
  { face: "🐤", nickname: "", color: "#ffd83d" },
];

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this
const panel = document.getElementById("panel");
const shotButton = document.getElementById("shotButton");
// Dark words are hard to read on the dark Christmas sky, so make the hint white.
if (christmas) document.getElementById("hint").style.color = "white";

const tileWide = 88;   // size of one tile on the screen
const tileTall = 50;
const stepTall = 34;   // how tall one step up looks
const ballSize = 0.16; // measured in tiles
const fenceHeight = 0.5;
const water = -Infinity; // the "height" of a place with no ground
const longestPull = 170; // how far to drag for full power

let players = [];
let playerNumber = 0; // whose turn it is
let holeNumber = 0;
let course = holes; // the holes we are playing right now
let testing = false; // true while you test a hole from the builder
let practicing = false; // true while you play the practice holes (the tutorial)
let hole = holes[0];
let shotsThisTurn = 0;
let mode = "menu"; // menu, aim, rolling or waiting
let hopping = false;
let clock = 0;       // seconds since the game opened; moves the obstacles
let rollingTime = 0;
const camera = { x: 0, y: 0 };
const aim = { showing: false, angle: -0.5, power: 0.5 }; // angle is on the screen

const currentPlayer = () => players[playerNumber];

// If you don't type a nickname, you get your icon's name.
const nameOf = (player) => player.nickname.trim() || icons[player.face];

function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}

// ===== THE GROUND =====
function tileAt(column, row) {
  return (hole.map[row] || "")[column] || ".";
}

const uphill = { "^": [0, -1], "v": [0, 1], "<": [-1, 0], ">": [1, 0] };

// How high the bottom of a tile is. A ramp starts at the height of the tile below it.
// "steps" stops two ramps that point at each other from asking each other forever.
function lowHeight(column, row, steps = 0) {
  const tile = tileAt(column, row);
  if (!uphill[tile]) return tile === "." ? water : Number(tile);
  const [dx, dy] = uphill[tile];
  const below = tileAt(column - dx, row - dy);
  if (below === "." || steps > 20) return 0;
  return lowHeight(column - dx, row - dy, steps + 1) + (below === tile ? 1 : 0);
}

// The height inside one tile. acrossX and acrossY go from 0 to 1.
function heightInTile(column, row, acrossX, acrossY) {
  const low = lowHeight(column, row);
  switch (tileAt(column, row)) {
    case "^": return low + 1 - acrossY;
    case "v": return low + acrossY;
    case "<": return low + 1 - acrossX;
    case ">": return low + acrossX;
    default: return low;
  }
}

function groundHeight(x, y) {
  const column = Math.floor(x);
  const row = Math.floor(y);
  return heightInTile(column, row, x - column, y - row);
}

function rampUnder(ball) {
  return uphill[tileAt(Math.floor(ball.x), Math.floor(ball.y))];
}

// Things stand in the middle of their tile. Chickens walk and ducks swim side to side.
function thingSpot(thing) {
  const walks = thing.type === "chicken" || thing.type === "duck";
  const walked = walks ? Math.sin(clock * 1.2) * thing.walk : 0;
  const x = thing.x + 0.5 + walked;
  const y = thing.y + 0.5;
  const ground = groundHeight(x, y);
  // Fans and ducks can float on water.
  const floats = thing.type === "fan" || thing.type === "duck";
  if (floats && ground === water) return { x, y, z: 0 };
  return { x, y, z: ground };
}

// ===== BALL PHYSICS =====
// x and y are places on the map, z is height. vx, vy and vz are speeds.
function newBall() {
  const x = hole.start.x + 0.5;
  const y = hole.start.y + 0.5;
  return { x, y, z: groundHeight(x, y), vx: 0, vy: 0, vz: 0, flying: false };
}

// Is there a wall or fence in the way of the ball's front edge?
function isBlocked(ball, x, y) {
  const ahead = groundHeight(x, y);
  const here = groundHeight(ball.x, ball.y);
  if (ahead === water) {
    return hole.fence && here !== water && ball.z < here + fenceHeight;
  }
  return ahead > ball.z + 0.3;
}

// Turn around and lose a little speed.
function bounceOffWall(speed) {
  if (Math.abs(speed) > 1) playSound("wall");
  return speed * -0.75;
}

function moveAcross(ball, seconds) {
  const newX = ball.x + ball.vx * seconds;
  if (isBlocked(ball, newX + Math.sign(ball.vx) * ballSize, ball.y)) ball.vx = bounceOffWall(ball.vx);
  else ball.x = newX;

  const newY = ball.y + ball.vy * seconds;
  if (isBlocked(ball, ball.x, newY + Math.sign(ball.vy) * ballSize)) ball.vy = bounceOffWall(ball.vy);
  else ball.y = newY;
}

function moveUpAndDown(ball, oldGround, seconds) {
  const ground = groundHeight(ball.x, ball.y);
  if (!ball.flying) {
    const climb = ground - oldGround;
    const droppedOff = ground < ball.z - 0.12;
    // Going up a ramp gives the ball upward speed, so it can leap off the top.
    const leaped = ball.vz > 2 && climb < ball.vz * seconds * 0.5;
    if (droppedOff || leaped) {
      ball.flying = true;
      ball.vz = leaped ? ball.vz * 0.6 : 0;
    } else {
      ball.vz = climb / seconds;
      ball.z = ground;
    }
  }
  if (ball.flying) {
    ball.vz -= gravity * seconds;
    ball.z += ball.vz * seconds;
    if (ball.z <= ground) land(ball, ground);
  }
}

function land(ball, ground) {
  ball.z = ground;
  if (ball.vz < -2) {
    ball.vz *= -0.45; // bounce!
  } else {
    ball.vz = 0;
    ball.flying = false;
  }
}

function slowDownAndSlide(ball, seconds) {
  if (ball.flying) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  const newSpeed = Math.max(0, speed - (grassDrag + speed * 0.5) * seconds);
  if (speed > 0) {
    ball.vx *= newSpeed / speed;
    ball.vy *= newSpeed / speed;
  }
  const slope = rampUnder(ball);
  if (slope) {
    ball.vx -= slope[0] * 7 * seconds; // roll back downhill
    ball.vy -= slope[1] * 7 * seconds;
  }
}

// ===== GOOFY OBSTACLES =====
function hitThings(ball, seconds) {
  const myShot = ball === currentPlayer().ball; // false for a friend's ball that got knocked
  for (const thing of hole.things) {
    const spot = thingSpot(thing);
    if (Math.abs(ball.z - spot.z) > 0.8) continue; // flew right over it
    if (thing.type === "jelly") hitJelly(ball, thing, spot);
    if (thing.type === "noodle") hitNoodle(ball, spot);
    if (thing.type === "chicken") hitChicken(ball, spot);
    if (thing.type === "portal") hitPortal(ball, thing, spot);
    if (thing.type === "fan") blowFan(ball, thing, spot, seconds);
    if (thing.type === "slime") hitSlime(ball, thing, spot, seconds);
    if (thing.type === "mushroom") hitMushroom(ball, thing, spot);
    if (thing.type === "trampoline") hitTrampoline(ball, thing, spot);
    if (thing.type === "apple" && myShot) hitApple(ball, thing, spot);
    if (thing.type === "sock") hitSock(ball, thing, spot, seconds);
    if (thing.type === "pumpkin") hitPumpkin(ball, spot);
    if (thing.type === "duck") hitDuck(ball, spot);
    if (thing.type === "beartrap") hitBearTrap(ball, thing, spot, myShot);
    if (thing.type === "fries") hitFries(ball, thing, spot, seconds);
  }
}

// Rolling through a squishy mushroom divides your speed by mushroomSlow.
function hitMushroom(ball, mushroom, spot) {
  const touching = directionFrom(spot, ball).far < 0.3 + ballSize;
  // Only once each time you touch it. Otherwise it would slow you every tiny moment.
  if (touching && ball.onMushroom !== mushroom) {
    ball.vx /= mushroomSlow;
    ball.vy /= mushroomSlow;
    mushroom.squishUntil = clock + 0.4;
    showMessage("SQUISH!");
    playSound("squish");
  }
  if (touching) ball.onMushroom = mushroom;
  else if (ball.onMushroom === mushroom) ball.onMushroom = null;
}

// An apple a day keeps the doctor away! Roll over one to get 1 shot back.
let doctor = null; // where the scared doctor is, and when he showed up

function hitApple(ball, apple, spot) {
  const player = currentPlayer();
  if (player.applesEaten.includes(apple)) return; // you already ate this one
  if (directionFrom(spot, ball).far > 0.3 + ballSize) return;
  player.applesEaten.push(apple);
  player.shots[holeNumber] = Math.max(0, player.shots[holeNumber] - 1);
  showInfo();
  showMessage("CRUNCH! 1 shot back!");
  playSound("crunch");
  doctor = { x: spot.x, y: spot.y, z: spot.z, since: clock };
}

// A stinky sock. The ball runs away from the smell!
function hitSock(ball, sock, spot, seconds) {
  const away = directionFrom(spot, ball);
  if (away.far > sockSmell) {
    if (ball.smelling === sock) ball.smelling = null;
    return;
  }
  const push = sockStink * (1 - away.far / sockSmell) * seconds;
  ball.vx += away.x * push;
  ball.vy += away.y * push;
  if (ball.smelling !== sock) {
    showMessage("PEE-YOO!");
    playSound("stinky");
  }
  ball.smelling = sock;
}

// A big solid pumpkin. The ball bonks off it.
function hitPumpkin(ball, spot) {
  const away = directionFrom(spot, ball);
  if (away.far > 0.35 + ballSize) return;
  const speedOut = ball.vx * away.x + ball.vy * away.y;
  if (speedOut >= 0) return; // already leaving
  ball.vx -= away.x * speedOut * 1.8; // bounce back, a little slower
  ball.vy -= away.y * speedOut * 1.8;
  showMessage("BONK!");
  playSound("bonk");
}

// A duck swimming in the water. Fall on it and it flips you back to dry land!
function hitDuck(ball, spot) {
  if (directionFrom(spot, ball).far > 0.4 + ballSize || ball.vz > 0) return;
  const land = nearestLand(ball);
  if (!land) return;
  // Throw the ball up in an arc that comes down right on the land.
  const upSpeed = 6;
  const airTime = 2 * upSpeed / gravity;
  ball.vx = (land.x - ball.x) / airTime;
  ball.vy = (land.y - ball.y) / airTime;
  ball.vz = upSpeed;
  ball.z = spot.z + 0.1;
  ball.flying = true;
  showMessage("QUACK!");
  playSound("quack");
}

// The middle of the closest tile that isn't water.
function nearestLand(ball) {
  let best = null;
  hole.map.forEach((row, y) => [...row].forEach((tile, x) => {
    if (tile === ".") return;
    const far = Math.hypot(x + 0.5 - ball.x, y + 0.5 - ball.y);
    if (!best || far < best.far) best = { x: x + 0.5, y: y + 0.5, far };
  }));
  return best;
}

// SNAP! A bear trap grabs the ball and costs 1 shot.
// If a friend knocked you into it, that's not your fault, so it's free.
function hitBearTrap(ball, trap, spot, myShot) {
  const near = directionFrom(spot, ball).far < 0.25 + ballSize;
  if (ball.trappedBy === trap) {
    if (!near) ball.trappedBy = null; // you got out, so it can snap you again later
    return;
  }
  if (!near || ball.flying) return;
  ball.x = spot.x;
  ball.y = spot.y;
  ball.vx = ball.vy = 0;
  ball.trappedBy = trap;
  trap.snapUntil = clock + 0.5;
  if (myShot) currentPlayer().shots[holeNumber]++;
  showInfo();
  showMessage(myShot ? "SNAP! +1 shot" : "SNAP!");
  playSound("snap");
}

// Greasy french fries are slippery, so the ball zooms faster.
function hitFries(ball, fries, spot, seconds) {
  const inside = directionFrom(spot, ball).far < 0.45;
  if (inside && !ball.flying && Math.hypot(ball.vx, ball.vy) < 14) {
    const faster = Math.exp(friesZoom * seconds);
    ball.vx *= faster;
    ball.vy *= faster;
    if (ball.inFries !== fries) {
      showMessage("SLIPPY!");
      playSound("slippy");
    }
  }
  ball.inFries = inside ? fries : (ball.inFries === fries ? null : ball.inFries);
}

// Roll onto a trampoline and it throws the ball high into the air.
function hitTrampoline(ball, trampoline, spot) {
  const onIt = directionFrom(spot, ball).far < 0.4;
  const low = ball.z - spot.z < 0.15 && ball.vz <= 0.5;
  // A ball sitting still would bounce forever and the turn would never end, so it must be moving.
  const moving = Math.hypot(ball.vx, ball.vy) > 0.5;
  if (!onIt || !low || !moving) return;
  ball.vz = trampolineBounce;
  ball.flying = true;
  trampoline.bounceUntil = clock + 0.3;
  showMessage("WHEEE!");
  playSound("whee");
}

// A fan blows a stream of wind the way it points (^ v < > like ramps).
// The wind is strongest close to the fan and fades out at the end of its reach.
function blowFan(ball, fan, spot, seconds) {
  const [dx, dy] = uphill[fan.dir];
  const along = (ball.x - spot.x) * dx + (ball.y - spot.y) * dy; // how far down the stream
  const side = (ball.x - spot.x) * dy - (ball.y - spot.y) * dx;  // how far to the side of it
  if (along < 0 || along > fan.reach || Math.abs(side) > 0.5) return;
  const strength = fanPower * (1 - along / fan.reach);
  ball.vx += dx * strength * seconds;
  ball.vy += dy * strength * seconds;
}

// Slime is a sticky puddle that slows a rolling ball way down.
function hitSlime(ball, slime, spot, seconds) {
  const inside = directionFrom(spot, ball).far < 0.45;
  if (inside && !ball.flying) {
    const slow = Math.exp(-slimeStick * seconds);
    ball.vx *= slow;
    ball.vy *= slow;
    if (ball.inSlime !== slime) {
      showMessage("SPLORCH!");
      playSound("splorch");
    }
  }
  // Remember which slime, so the message shows once when you roll in, not every moment.
  if (inside) ball.inSlime = slime;
  else if (ball.inSlime === slime) ball.inSlime = null;
}

// Which way is the ball from this spot, and how far?
function directionFrom(spot, ball) {
  const far = Math.hypot(ball.x - spot.x, ball.y - spot.y) || 0.001;
  return { far, x: (ball.x - spot.x) / far, y: (ball.y - spot.y) / far };
}

function hitJelly(ball, thing, spot) {
  const away = directionFrom(spot, ball);
  if (away.far > 0.36 + ballSize) return;
  const speedOut = ball.vx * away.x + ball.vy * away.y;
  if (speedOut >= 0) return; // already leaving
  const push = Math.max(jellyBounce, -speedOut);
  ball.vx += away.x * (push - speedOut);
  ball.vy += away.y * (push - speedOut);
  thing.wobbleUntil = clock + 0.6;
  showMessage("BOING!");
  playSound("boing");
}

const noodleLength = 1.5;

function hitNoodle(ball, spot) {
  // Find the closest place on the noodle to the ball.
  const angle = clock * noodleSpeed;
  const armX = Math.cos(angle);
  const armY = Math.sin(angle);
  const along = (ball.x - spot.x) * armX + (ball.y - spot.y) * armY;
  const reach = keepBetween(along, -noodleLength, noodleLength);
  const away = directionFrom({ x: spot.x + armX * reach, y: spot.y + armY * reach }, ball);
  if (away.far > 0.1 + ballSize) return;
  // The noodle is moving too, so it can slap a slow ball.
  const noodleVx = -armY * reach * noodleSpeed;
  const noodleVy = armX * reach * noodleSpeed;
  const speedOut = (ball.vx - noodleVx) * away.x + (ball.vy - noodleVy) * away.y;
  if (speedOut >= 0) return;
  ball.vx -= away.x * speedOut * 1.9;
  ball.vy -= away.y * speedOut * 1.9;
  showMessage("SLAP!");
  playSound("slap");
}

function hitChicken(ball, spot) {
  const away = directionFrom(spot, ball);
  if (away.far > 0.3 + ballSize) return;
  ball.vx = away.x * 4;
  ball.vy = away.y * 4;
  ball.vz = chickenKick;
  ball.flying = true;
  showMessage("BAWK!");
  playSound("cluck");
}

// Portals with the same link letter are partners. Go in one, come out the other.
const portalSize = 0.3;
const partnerOf = (portal) => hole.things.find((other) =>
  other !== portal && other.type === "portal" && other.link === portal.link);

function hitPortal(ball, portal, spot) {
  const near = directionFrom(spot, ball).far < portalSize;
  // You just came out of this portal, so it waits until you roll off it.
  // Otherwise you'd zip back and forth forever!
  if (ball.cameOutOf === portal) {
    if (!near) ball.cameOutOf = null;
    return;
  }
  const partner = partnerOf(portal);
  if (!near || !partner) return;
  const exit = thingSpot(partner);
  ball.x = exit.x;
  ball.y = exit.y;
  ball.z = exit.z; // the ball keeps its speed, so it shoots out the same way it went in
  ball.cameOutOf = partner;
  showMessage("ZWOOP!");
  playSound("zwoop");
}

// ===== PLAYING A SHOT =====
// The screen is tilted, so turn a direction on the screen into one on the map.
function mapDirection(screenAngle) {
  const across = Math.cos(screenAngle) / (tileWide / 2);
  const down = Math.sin(screenAngle) / (tileTall / 2);
  const x = across + down;
  const y = down - across;
  const size = Math.hypot(x, y);
  return { x: x / size, y: y / size };
}

function hitBall() {
  const player = currentPlayer();
  const ball = player.ball;
  const direction = mapDirection(aim.angle);
  startMoving(player);
  ball.vx = direction.x * aim.power * strongestShot;
  ball.vy = direction.y * aim.power * strongestShot;
  ball.vz = 0;
  if (hopping) {
    ball.vx *= 0.6; // hops go high, but not as far
    ball.vy *= 0.6;
    ball.vz = hopPower;
    ball.flying = true;
  }
  player.shots[holeNumber]++;
  player.hasHit = true; // apples can bring shots back to 0, so remember this separately
  shotsThisTurn++;
  rollingTime = 0;
  playSound(hopping ? "hop" : "hit");
  aim.showing = false;
  mode = "rolling";
  showInfo();
}

function isInCup(ball) {
  const cupX = hole.cup.x + 0.5;
  const cupY = hole.cup.y + 0.5;
  const near = Math.hypot(ball.x - cupX, ball.y - cupY) < 0.3;
  const low = Math.abs(ball.z - groundHeight(cupX, cupY)) < 0.2;
  return near && low && Math.hypot(ball.vx, ball.vy) < 7; // too fast skips over!
}

// A ball starts to roll. Remember where it was, to come back here after a splash.
function startMoving(player) {
  if (player.moving) return;
  player.safeSpot = { ...player.ball };
  player.moving = true;
}

// Friends' balls that are out on the course (not in the cup, not still waiting to start).
const isOnCourse = (player) => player.hasHit && !player.done;

// One tiny step of time for every rolling ball. The shot ends when they all stop.
function rollBalls(seconds) {
  rollingTime += seconds;
  for (const player of players) {
    if (player.moving) rollBall(player, seconds);
  }
  knockBalls();
  if (!players.some((player) => player.moving)) endShot();
}

function rollBall(player, seconds) {
  const ball = player.ball;
  const myShot = player === currentPlayer();
  const oldGround = groundHeight(ball.x, ball.y);

  moveAcross(ball, seconds);
  moveUpAndDown(ball, oldGround, seconds);
  slowDownAndSlide(ball, seconds);
  hitThings(ball, seconds);

  const speed = Math.hypot(ball.vx, ball.vy);
  if (isInCup(ball)) {
    player.done = true;
    player.moving = false;
    if (testing && myShot) {
      myHole.beaten = true; // proof that your built hole can be done
      if (buildNumber !== null) storeBuild(); // remember the ✅ for a saved build
    }
    const holeInOne = myShot && player.shots[holeNumber] === 1;
    showMessage(holeInOne ? "HOLE IN ONE!" : myShot ? "PLOP! It's in!" : "KNOCKED IT IN!");
    playSound(holeInOne ? "winner" : "plop");
  } else if (ball.z < -4) {
    player.ball = { ...player.safeSpot };
    player.moving = false;
    // Only your own shot can cost you. Getting knocked in the water is free.
    if (myShot) player.shots[holeNumber]++;
    showMessage(myShot ? "SPLASH! +1 shot" : "SPLASH! Back you go!");
    playSound("splash");
  } else if (!ball.flying && !rampUnder(ball) && (speed < 0.03 || rollingTime > 15)) {
    ball.vx = ball.vy = ball.vz = 0;
    player.moving = false; // the time limit stops a ball that keeps getting slapped forever
  }
}

// ===== KNOCKING INTO FRIENDS =====
// Check every pair of balls to see if they bump.
function knockBalls() {
  if (friendBonk === 0) return;
  const out = players.filter(isOnCourse);
  for (let i = 0; i < out.length; i++) {
    for (let j = i + 1; j < out.length; j++) knockTwo(out[i], out[j]);
  }
}

function knockTwo(one, two) {
  const a = one.ball;
  const b = two.ball;
  const toB = directionFrom(a, b); // which way is ball b from ball a?
  if (toB.far > ballSize * 2 || Math.abs(a.z - b.z) > ballSize * 2) return;
  // How fast are they crashing together? 0 or less means they're already moving apart.
  const crash = (a.vx - b.vx) * toB.x + (a.vy - b.vy) * toB.y;
  if (crash <= 0.1) return;
  // The ball that rolled in gives its speed to the ball that got hit, like marbles.
  const oneIsFaster = Math.hypot(a.vx, a.vy) >= Math.hypot(b.vx, b.vy);
  const pushA = crash * (oneIsFaster ? 0.9 : friendBonk);
  const pushB = crash * (oneIsFaster ? friendBonk : 0.9);
  startMoving(one);
  startMoving(two);
  a.vx -= toB.x * pushA;
  a.vy -= toB.y * pushA;
  b.vx += toB.x * pushB;
  b.vy += toB.y * pushB;
  showMessage("KNOCK!");
  playSound("knock");
}

// ===== TAKING TURNS =====
function startGame(howMany) {
  players = allPlayers.slice(0, howMany);
  playerNumber = 0;
  for (const player of players) player.shots = [];
  newOnBoard = null; // a new game hasn't put anything on the leaderboard yet
  showPlayerPicker(0, "Let's golf!", () => startHole(0));
}

function startHole(number) {
  holeNumber = number;
  hole = course[number];
  for (const player of players) {
    player.ball = newBall();
    player.shots[number] = 0;
    player.done = false;
    player.applesEaten = []; // every player gets their own apples on each hole
    player.hasHit = false;
    player.moving = false;
  }
  // A different player goes first on each hole.
  playerNumber = number % players.length;
  const cupX = hole.cup.x + 0.5;
  const cupY = hole.cup.y + 0.5;
  // Begin by looking at the cup, then glide to the ball.
  Object.assign(camera, onMap(cupX, cupY, groundHeight(cupX, cupY)));
  if (hole.sign) return showSign();
  startTurn(players.length > 1);
}

// ===== PRACTICE (THE TUTORIAL) =====
// One player, the practice holes from holes.js, and no player screen first.
function startPractice() {
  course = practiceHoles;
  practicing = true;
  players = allPlayers.slice(0, 1);
  players[0].shots = [];
  startHole(0);
}

// A practice hole starts with a big sign that teaches one thing.
function showSign() {
  openPanel(`
    <div class="big">${hole.sign.icon}</div>
    <h1>${hole.name}</h1>
    <p>${hole.sign.words}</p>`,
    [["Got it!", () => startTurn(false)]]);
}

function startTurn(needsPass) {
  shotsThisTurn = 0;
  aim.showing = false;
  showInfo();
  if (!needsPass) {
    mode = "aim";
    panel.hidden = true;
    return;
  }
  const player = currentPlayer();
  openPanel(`
    <div class="big">${player.face}</div>
    <h1>Pass the phone to ${safeText(nameOf(player))}!</h1>
    <p>Hole ${holeNumber + 1}: ${hole.name}</p>`,
    [["I'm ready!", () => startTurn(false)]]);
}

function endShot() {
  const player = currentPlayer();
  if (player.shots[holeNumber] >= mostShots) player.done = true;
  mode = "waiting";
  showInfo();
  setTimeout(nextTurn, 1100); // time to see what happened
}

function nextTurn() {
  if (players.every((player) => player.done)) return showScores();
  if (!currentPlayer().done && shotsThisTurn < shotsPerTurn) {
    mode = "aim";
    return;
  }
  const before = playerNumber;
  do {
    playerNumber = (playerNumber + 1) % players.length;
  } while (currentPlayer().done);
  startTurn(playerNumber !== before);
}

// ===== WORDS AND BUTTONS =====
function openPanel(words, buttons) {
  mode = "menu";
  panel.innerHTML = words;
  for (const [label, whenPressed] of buttons) {
    const button = document.createElement("button");
    button.textContent = label;
    button.addEventListener("click", whenPressed);
    panel.append(button);
  }
  panel.hidden = false;
  panel.scrollTop = 0;
  panel.querySelector("button").focus();
}

// Typed names go inside the page, so make sure they can't act like HTML code.
function safeText(words) {
  const box = document.createElement("div");
  box.textContent = words;
  return box.innerHTML.replaceAll('"', "&quot;");
}

// The screen for changing icons and nicknames. "picking" is whose icon we're changing.
function showPlayerPicker(picking, doneLabel, whenDone) {
  const scrolled = panel.scrollTop; // stay in the same spot after tapping an icon
  const showAgain = (who) => showPlayerPicker(who, doneLabel, whenDone);
  const rows = players.map((player, i) => `
    <div class="playerRow ${i === picking ? "picked" : ""}" style="border-color: ${player.color}">
      <button class="icon" aria-label="Change icon for player ${i + 1}">${player.face}</button>
      <input maxlength="12" autocomplete="off" aria-label="Nickname for player ${i + 1}"
        placeholder="${icons[player.face]}" value="${safeText(player.nickname)}">
    </div>`).join("");
  const choices = Object.keys(icons).map((face) => {
    const taken = players.some((player, i) => i !== picking && player.face === face);
    const mine = players[picking].face === face;
    return `<button class="icon ${mine ? "picked" : ""}" aria-label="${icons[face]}"
      ${taken ? "disabled" : ""}>${face}</button>`;
  }).join("");

  openPanel(`
    <h1>Who's playing?</h1>
    <p>Type a silly nickname (not your real name).</p>
    <div>${rows}</div>
    <p>Pick an icon for <b id="pickingName">${safeText(nameOf(players[picking]))}</b>:</p>
    <div id="iconChoices">${choices}</div>`,
    [[doneLabel, whenDone]]);

  panel.querySelectorAll(".playerRow").forEach((row, i) => {
    row.querySelector("button").addEventListener("click", () => showAgain(i));
    row.querySelector("input").addEventListener("input", (event) => {
      players[i].nickname = event.target.value;
      if (i === picking) document.getElementById("pickingName").textContent = nameOf(players[i]);
    });
  });
  panel.querySelectorAll("#iconChoices button").forEach((button) => {
    button.addEventListener("click", () => {
      chooseIcon(players[picking], button.textContent);
      showAgain(picking);
    });
  });
  panel.querySelector("#iconChoices .picked").focus({ preventScroll: true });
  panel.scrollTop = scrolled;
}

function chooseIcon(player, face) {
  // Someone who isn't playing right now might have this icon. If so, trade with them.
  const owner = allPlayers.find((other) => other.face === face);
  if (owner) owner.face = player.face;
  player.face = face;
}

// One button for each number of players.
function howManyButtons() {
  return allPlayers.map((_, i) => [
    `${i + 1} ${allPlayers.slice(0, i + 1).map((player) => player.face).join("")}`,
    () => startGame(i + 1),
  ]);
}

function showMenu() {
  course = mainCourse(); // the holes from holes.js, plus your own builds you added
  testing = false;
  practicing = false;
  openPanel(`
    <div class="big">${christmas ? "🎄⛳🎅" : "⛳"}</div>
    <h1>Goofy Golf</h1>
    <p>${christmas ? "🎁 Merry Christmas! 🎁<br>" : ""}Pull back, let go, and dodge the silly stuff.<br>How many players?</p>`,
    [...howManyButtons(), ["🎓 Practice", startPractice], ["🛠️ Build a course", showBuilder], ["📂 My builds", showMyBuilds],
     ["🏆 Leaderboard", () => showLeaderboard()]]);
}

// ===== COURSE BUILDER =====
// The tools you can paint with. Add more later!
const tools = {
  grass: { emoji: "🟩", name: "Grass" },
  water: { emoji: "🌊", name: "Water" },
  higher: { emoji: "⬆️", name: "Higher" },
  lower:  { emoji: "⬇️", name: "Lower" },
  ramp:   { emoji: "🛝", name: "Ramp (tap again to turn it)" },
  start: { emoji: "🏌️", name: "Start" },
  cup:   { emoji: "⛳", name: "Cup" },
  jelly: { emoji: "🍮", name: "Jelly" },
  noodle:  { emoji: "🍝", name: "Noodle" },
  chicken: { emoji: "🐔", name: "Chicken" },
  portal:  { emoji: "🌀", name: "Portal (put down two to link them)" },
  fan:     { emoji: "💨", name: "Fan (tap again to turn it)" },
  slime:   { emoji: "🟢", name: "Slime" },
  mushroom:   { emoji: "🍄", name: "Mushroom" },
  trampoline: { emoji: "🤸", name: "Trampoline" },
  apple:      { emoji: "🍎", name: "Apple (gives 1 shot back)" },
  sock:       { emoji: "🧦", name: "Stinky sock" },
  pumpkin:    { emoji: "🎃", name: "Pumpkin" },
  duck:       { emoji: "🦆", name: "Duck (swims in water)" },
  beartrap:   { emoji: "🪤", name: "Bear trap" },
  fries:      { emoji: "🍟", name: "French fries" },
};
// The tools that put a goofy thing down.
const obstacles = ["jelly", "noodle", "chicken", "portal", "fan", "slime", "mushroom", "trampoline", "apple",
  "sock", "pumpkin", "duck", "beartrap", "fries"];
const portalDots = { A: "🟣", B: "🟠", C: "🔵", D: "🟡" }; // how each portal pair looks on the grid

// A new portal joins a portal that has no partner yet, or starts a new pair.
function pickPortalLink() {
  const howMany = (link) => myHole.things.filter((t) => t.type === "portal" && t.link === link).length;
  const links = Object.keys(portalDots);
  return links.find((link) => howMany(link) === 1) || links.find((link) => howMany(link) === 0);
}
let tool = "grass";
let myHole = null; // the hole you are building right now
let buildNumber = null; // which saved build myHole is, or null if it's not saved yet
const saveName = "goofyGolfBuilds"; // the name of our box in the browser's memory

// Saved builds live only in this browser, in localStorage. Nothing gets sent anywhere.
function loadBuilds() {
  try {
    const builds = JSON.parse(localStorage.getItem(saveName));
    return Array.isArray(builds) ? builds : [];
  } catch {
    return []; // the box was empty or broken, so start fresh
  }
}

// JSON turns the hole into text, so we can save it, and later turn it back.
const copyOf = (hole) => JSON.parse(JSON.stringify(hole));

// Puts myHole in the browser's memory. Gives back true if it worked.
function storeBuild() {
  const builds = loadBuilds();
  if (buildNumber === null) buildNumber = builds.length; // a new build goes at the end
  myHole.name = `Build ${buildNumber + 1}`;
  builds[buildNumber] = copyOf(myHole);
  try {
    localStorage.setItem(saveName, JSON.stringify(builds));
    return true;
  } catch {
    return false; // some browsers don't allow saving
  }
}

function saveBuild() {
  document.getElementById("builderTip").textContent = storeBuild()
    ? `💾 Saved as ${myHole.name}!`
    : "Oops, this browser won't let us save.";
}

function showMyBuilds() {
  const builds = loadBuilds();
  const words = builds.length
    ? "Tap a build to open it."
    : "No builds yet! Make one and press 💾 Save.";
  openPanel(`
    <div class="big">📂</div>
    <h1>My builds</h1>
    <p>${words}</p>`,
    [...builds.map((build, i) => [
      `Build ${i + 1} ${build.beaten ? "✅" : "❓"}${build.inCourse ? " ⛳ on my course" : ""}`,
      () => { myHole = copyOf(build); buildNumber = i; showBuilder(); },
    ]), ["Menu", showMenu]]);
}

// The course you play from the menu: the holes in holes.js, then your own builds
// that you added. Builds live only in this browser, so only you get them.
// A build must be beaten (✅) to count, so every hole on your course is possible.
function mainCourse() {
  return [...holes, ...loadBuilds().filter((build) => build.inCourse && build.beaten)];
}

function addToMyCourse() {
  const tip = document.getElementById("builderTip");
  if (!myHole.inCourse && !myHole.beaten) {
    tip.textContent = "Beat it first, to prove it's possible! Press Test it!";
    return;
  }
  myHole.inCourse = !myHole.inCourse;
  const saved = storeBuild(); // it has to be saved to go on your course
  showBuilder();
  document.getElementById("builderTip").textContent = !saved
    ? "Oops, this browser won't let us save."
    : myHole.inCourse
      ? `⛳ ${myHole.name} is now hole ${mainCourse().findIndex((h) => h.name === myHole.name) + 1} on your course!`
      : `${myHole.name} is off your course.`;
}

function newBuiltHole() {
  const middle = Math.floor(builderWide / 2);
  return {
    name: "My Hole",
    fence: true,
    map: Array.from({ length: builderTall }, () => "0".repeat(builderWide)),
    start: { x: middle, y: builderTall - 1 },
    cup: { x: middle, y: 0 },
    things: [],
  };
}

// Map rows are words like "00.00", so change one letter of the word.
function setTile(x, y, letter) {
  const row = myHole.map[y];
  myHole.map[y] = row.slice(0, x) + letter + row.slice(x + 1);
}

const isAt = (place, x, y) => place.x === x && place.y === y;
const thingAt = (x, y) => myHole.things.find((thing) => isAt(thing, x, y));

function removeThing(x, y) {
  myHole.things = myHole.things.filter((thing) => !isAt(thing, x, y));
}

function useTool(x, y) {
  const tip = document.getElementById("builderTip");
  tip.textContent = "";
  // The start and the cup need ground, and only one thing fits on a square.
  const covers = ["water", "start", "cup", ...obstacles];
  const blocks = (what) => isAt(myHole[what], x, y) && tool !== what && covers.includes(tool);
  if (blocks("start") || blocks("cup")) {
    tip.textContent = "The start or the cup is there. Move it first!";
    return;
  }
  myHole.beaten = false; // you changed it, so you have to prove it again
  const tile = myHole.map[y][x];
  const height = Number(tile) || 0; // ramps and water count as 0 here

  if (tool === "higher") setTile(x, y, tile === "." ? "0" : String(Math.min(tallestHill, height + 1)));
  if (tool === "lower" && tile !== ".") setTile(x, y, String(Math.max(0, height - 1)));
  if (tool === "ramp") setTile(x, y, rampTurns[tile] || "^");
  if (tool === "grass" || tool === "water") {
    removeThing(x, y);
    setTile(x, y, tool === "water" ? "." : "0");
  }
  if (covers.includes(tool) && tool !== "water") {
    const old = thingAt(x, y);
    removeThing(x, y);
    if (tool === "duck") setTile(x, y, "."); // ducks swim, so they need water
    else if (tile === ".") setTile(x, y, "0"); // other things can't stand on water
    if (tool === "start" || tool === "cup") myHole[tool] = { x, y }; // there's only one, so it moves
    // Tapping a fan with the fan tool turns it, like a ramp. Use Grass to take it away.
    if (tool === "fan" && old && old.type === "fan") {
      myHole.things.push({ ...old, dir: rampTurns[old.dir] });
    }
    // Tapping the same obstacle again takes it away.
    if (obstacles.includes(tool) && !(old && old.type === tool)) {
      const thing = { type: tool, x, y, walk: chickenWalk, dir: "^", reach: fanReach };
      if (tool === "portal") thing.link = pickPortalLink();
      if (tool === "portal" && !thing.link) {
        tip.textContent = "That's all the portals! Take one away first.";
      } else {
        myHole.things.push(thing);
      }
    }
  }
  paintTiles();
  // A portal with no partner does nothing, so give a hint.
  const lonely = myHole.things.find((t) => t.type === "portal" &&
    !myHole.things.some((o) => o !== t && o.type === "portal" && o.link === t.link));
  if (lonely && !tip.textContent) tip.textContent = `Put down one more portal to link it with ${portalDots[lonely.link]}!`;
}

// You have to get it in the cup yourself, so everyone knows it can be done.
function showProof() {
  let words = myHole.beaten
    ? "✅ You beat it! This hole is possible."
    : "❓ Not beaten yet. Get it in the cup to prove it's possible!";
  // A changed hole leaves your course until you beat it again.
  if (myHole.inCourse) words += myHole.beaten ? " ⛳ It's on your course." : " Beat it again to keep it on your course!";
  document.getElementById("proof").textContent = words;
}

const rampTurns = { "^": ">", ">": "v", "v": "<", "<": "^" }; // which way a ramp turns next
const rampArrows = { "^": "▲", ">": "▶", "v": "▼", "<": "◀" }; // the arrow points uphill
const hillColors = ["#7ddb6c", "#5cc04d", "#43a535", "#2f8a24"]; // taller is darker

// Make every square on the grid look like the map.
function paintTiles() {
  document.querySelectorAll("#builderGrid button").forEach((square) => {
    const x = Number(square.dataset.x);
    const y = Number(square.dataset.y);
    const tile = myHole.map[y][x];
    // Show the arrow for a ramp, or how tall a hill is.
    let label = rampArrows[tile] || (/[1-9]/.test(tile) ? tile : "");
    const thing = thingAt(x, y);
    if (thing) label = tools[thing.type].emoji;
    if (thing && thing.type === "portal") label = portalDots[thing.link];
    if (thing && thing.type === "fan") label = "💨" + rampArrows[thing.dir]; // the arrow shows where it blows
    if (isAt(myHole.start, x, y)) label = tools.start.emoji;
    if (isAt(myHole.cup, x, y)) label = tools.cup.emoji;
    square.textContent = label;
    square.style.fontSize = thing && thing.type === "fan" ? "0.85rem" : ""; // two symbols need to fit
    square.className = tile === "." ? "tile water" : "tile";
    const color = rampArrows[tile] ? "#d6ee72" : hillColors[Math.min(Number(tile), hillColors.length - 1)];
    square.style.background = tile === "." ? "" : color;
    square.style.color = rampArrows[tile] ? "#2b2350" : "white";
  });
  showProof();
}

function showBuilder() {
  if (!myHole) myHole = newBuiltHole();
  const toolButtons = Object.entries(tools).map(([key, info]) =>
    `<button class="icon ${key === tool ? "picked" : ""}" data-tool="${key}"
      aria-label="${info.name}">${info.emoji}</button>`).join("");
  // Use the hole's own size, so old builds still fit if the settings change.
  const tall = myHole.map.length;
  const wide = myHole.map[0].length;
  let squares = "";
  for (let y = 0; y < tall; y++) {
    for (let x = 0; x < wide; x++) {
      squares += `<button class="tile" data-x="${x}" data-y="${y}" aria-label="Square ${x}, ${y}"></button>`;
    }
  }
  openPanel(`
    <h1>🛠️ ${buildNumber === null ? "New build" : `Build ${buildNumber + 1}`}</h1>
    <p>Pick a tool, then tap squares. Tool: <b id="toolName">${tools[tool].name}</b></p>
    <div id="tools">${toolButtons}</div>
    <div id="builderGrid" style="grid-template-columns: repeat(${wide}, 38px)">${squares}</div>
    <p id="builderTip"></p>
    <p id="proof"></p>`,
    [["Test it!", playMyHole],
     ["💾 Save", saveBuild],
     [myHole.inCourse ? "❌ Take off my course" : "⛳ Add to my course", addToMyCourse],
     ["📂 My builds", showMyBuilds],
     ["New hole", () => { myHole = newBuiltHole(); buildNumber = null; showBuilder(); }],
     ["Menu", showMenu]]);

  panel.querySelectorAll("#tools button").forEach((button) => {
    button.addEventListener("click", () => {
      tool = button.dataset.tool;
      panel.querySelectorAll("#tools button").forEach((b) => b.classList.toggle("picked", b === button));
      document.getElementById("toolName").textContent = tools[tool].name;
    });
  });
  panel.querySelectorAll("#builderGrid button").forEach((square) => {
    square.addEventListener("click", () => useTool(Number(square.dataset.x), Number(square.dataset.y)));
  });
  paintTiles();
}

function playMyHole() {
  course = [myHole];
  testing = true;
  openPanel(`
    <div class="big">🛠️</div>
    <h1>Test your hole!</h1>
    <p>How many players?</p>`,
    howManyButtons());
}

const total = (player) => player.shots.reduce((sum, shots) => sum + shots, 0);

// ===== LEADERBOARD =====
// Best scores are kept only in this browser, like saved builds. Nothing is sent anywhere.
const boardName = "goofyGolfLeaderboard";
let newOnBoard = null; // the scores this game added, so we can show them as NEW

function loadLeaderboard() {
  try {
    const board = JSON.parse(localStorage.getItem(boardName));
    // If the course gets more holes, old scores aren't fair to compare, so hide them.
    return Array.isArray(board) ? board.filter((score) => score.holes === mainCourse().length) : [];
  } catch {
    return [];
  }
}

// Adds everyone's score, keeps the best ones, and gives back the ones that are new.
function addToLeaderboard() {
  const added = players.map((player) => ({
    face: player.face, name: nameOf(player), shots: total(player), holes: course.length,
  }));
  const board = [...loadLeaderboard(), ...added]
    .sort((a, b) => a.shots - b.shots) // fewest shots first
    .slice(0, leaderboardSize);
  try {
    localStorage.setItem(boardName, JSON.stringify(board));
  } catch {
    // This browser won't let us save. The game still works, just no leaderboard.
  }
  return added.filter((score) => board.includes(score));
}

function showLeaderboard(newScores = []) {
  const board = loadLeaderboard();
  const medals = ["🥇", "🥈", "🥉"];
  const rows = board.map((score, i) => {
    const isNew = newScores.some((s) => s.face === score.face && s.name === score.name && s.shots === score.shots);
    return `<tr><td>${medals[i] || i + 1}</td><td>${score.face} ${safeText(score.name)}</td>
      <td><b>${score.shots}</b></td><td>${isNew ? "NEW!" : ""}</td></tr>`;
  }).join("");
  openPanel(`
    <div class="big">🏆</div>
    <h1>Leaderboard</h1>
    <p>Best scores on this device for all ${mainCourse().length} holes. Fewest shots wins!</p>
    ${board.length ? `<table><tr><th>#</th><th>Player</th><th>Shots</th><th></th></tr>${rows}</table>`
      : "<p>No scores yet. Finish all the holes to get on the board!</p>"}`,
    [["Menu", showMenu]]);
}

function scoreTitle(lastHole, best, winners) {
  if (!lastHole) return "Scores";
  if (practicing) return "Practice done! You're ready!";
  if (players.length === 1) return `You finished in ${best} shots!`;
  if (winners.length > 1) return "It's a tie!";
  return `${safeText(nameOf(winners[0]))} wins!`;
}

function showScores() {
  const lastHole = holeNumber === course.length - 1;
  if (lastHole) playSound("winner");
  const best = Math.min(...players.map(total));
  const winners = players.filter((player) => total(player) === best);
  // Only the normal course goes on the leaderboard, and only once per game.
  if (lastHole && !testing && !practicing && newOnBoard === null) newOnBoard = addToLeaderboard();
  const heads = course.map((_, i) => `<th>${i + 1}</th>`).join("");
  const rows = players.map((player) => {
    const cells = course.map((_, i) => `<td>${player.shots[i] ?? "-"}</td>`).join("");
    return `<tr><td>${player.face} ${safeText(nameOf(player))}</td>${cells}<td><b>${total(player)}</b></td></tr>`;
  }).join("");
  openPanel(`
    <div class="big">${lastHole ? winners.map((w) => w.face).join("") : "⛳"}</div>
    <h1>${scoreTitle(lastHole, best, winners)}</h1>
    <table><tr><th>Hole</th>${heads}<th>All</th></tr>${rows}</table>
    <p>Fewest shots wins.</p>`,
    lastHole && practicing
      ? [["Play the real course", showMenu]]
      : lastHole
      ? (!testing
        ? [["Play again", showMenu], ["🏆 Leaderboard", () => showLeaderboard(newOnBoard)]]
        : [["Back to builder", showBuilder], ["Menu", showMenu]])
      : [["Next hole", () => startHole(holeNumber + 1)],
         ["Change players", () => showPlayerPicker(0, "Done", showScores)]]);
}

function showInfo() {
  const player = currentPlayer();
  document.getElementById("infoText").textContent =
    `${player.face} ${nameOf(player)} · Hole ${holeNumber + 1} · Shots: ${player.shots[holeNumber]}`;
}

let messageTimer;
function showMessage(words) {
  const box = document.getElementById("message");
  box.textContent = words;
  box.style.opacity = 1;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => { box.style.opacity = 0; }, 900);
}

// ===== CONTROLS =====
function switchShot() {
  hopping = !hopping;
  shotButton.textContent = hopping ? "Shot: Hop" : "Shot: Roll";
  shotButton.blur(); // so the space bar hits the ball, not this button
}
shotButton.addEventListener("click", switchShot);

let pull = null; // the finger that is aiming, and where it started

canvas.addEventListener("pointerdown", (event) => {
  if (mode !== "aim" || pull) return;
  pull = { finger: event.pointerId, x: event.clientX, y: event.clientY };
  aim.showing = false;
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove", (event) => {
  if (!pull || event.pointerId !== pull.finger) return;
  // Like a slingshot: the ball goes the opposite way from your finger.
  const x = pull.x - event.clientX;
  const y = pull.y - event.clientY;
  const distance = Math.hypot(x, y);
  aim.showing = distance > 15; // a tiny pull cancels the shot
  aim.angle = Math.atan2(y, x);
  aim.power = keepBetween(distance / longestPull, 0.05, 1);
});
canvas.addEventListener("pointerup", (event) => {
  if (!pull || event.pointerId !== pull.finger) return;
  pull = null;
  if (aim.showing && mode === "aim") hitBall();
});
canvas.addEventListener("pointercancel", () => {
  pull = null;
  aim.showing = false;
});

const keysDown = {};
window.addEventListener("keydown", (event) => {
  if (mode !== "aim") return;
  if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault();
  keysDown[event.key] = true;
  if (event.repeat) return;
  if (event.key.toLowerCase() === "h") switchShot();
  if (event.key.startsWith("Arrow")) aim.showing = true;
  if (event.key === " " && !pull) {
    if (aim.showing) hitBall();
    else aim.showing = true; // the first press just shows the aim
  }
});
window.addEventListener("keyup", (event) => { keysDown[event.key] = false; });
// If you click away from the game, let go of everything.
window.addEventListener("blur", () => {
  for (const key in keysDown) keysDown[key] = false;
});

function aimWithKeys(seconds) {
  if (keysDown.ArrowLeft) aim.angle -= 1.5 * seconds;
  if (keysDown.ArrowRight) aim.angle += 1.5 * seconds;
  if (keysDown.ArrowUp) aim.power = keepBetween(aim.power + 0.6 * seconds, 0.05, 1);
  if (keysDown.ArrowDown) aim.power = keepBetween(aim.power - 0.6 * seconds, 0.05, 1);
}

// ===== DRAW: show things =====
// This trick makes it look 3D: turn a place on the map into a place on the screen.
function onMap(x, y, z) {
  return {
    x: (x - y) * tileWide / 2,
    y: (x + y) * tileTall / 2 - z * stepTall,
  };
}

function shape(color, corners) {
  pen.fillStyle = color;
  pen.beginPath();
  for (const [x, y, z] of corners) {
    const spot = onMap(x, y, z);
    pen.lineTo(spot.x, spot.y);
  }
  pen.closePath();
  pen.fill();
}

function oval(color, x, y, wide, tall) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.ellipse(x, y, wide, tall, 0, 0, Math.PI * 2);
  pen.fill();
}

function line(color, width, from, to) {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.lineCap = "round";
  pen.beginPath();
  pen.moveTo(from.x, from.y);
  pen.lineTo(to.x, to.y);
  pen.stroke();
}

function drawTile(column, row) {
  const tile = tileAt(column, row);
  if (tile === ".") return;
  const corner = (dx, dy) => [column + dx, row + dy, heightInTile(column, row, dx, dy)];
  const back = corner(0, 0);
  const right = corner(1, 0);
  const front = corner(1, 1);
  const left = corner(0, 1);
  const deep = ([x, y]) => [x, y, -0.7];

  shape("#b9743f", [left, front, deep(front), deep(left)]);
  shape("#96582c", [front, right, deep(right), deep(front)]);
  const light = (column + row) % 2 === 0;
  // At Christmas the grass is covered in snow.
  const flatColor = christmas ? (light ? "#f4f9ff" : "#e1ecf8") : (light ? "#7ddb6c" : "#69ca5a");
  const rampColor = christmas ? (light ? "#cfe3f5" : "#bdd5ee") : (light ? "#d6ee72" : "#c3df58");
  shape(uphill[tile] ? rampColor : flatColor, [back, right, front, left]);
}

// Draw a fence on each tile edge that touches the water.
function drawFences(column, row, inFront) {
  if (!hole.fence || tileAt(column, row) === ".") return;
  // Each side is: which neighbor to check, then the two ends of the fence.
  const sides = inFront
    ? [[0, 1, [0, 1], [1, 1]], [1, 0, [1, 0], [1, 1]]]
    : [[0, -1, [0, 0], [1, 0]], [-1, 0, [0, 0], [0, 1]]];
  for (const [dx, dy, from, to] of sides) {
    if (tileAt(column + dx, row + dy) !== ".") continue;
    const end = ([x, y], up) => onMap(column + x, row + y, heightInTile(column, row, x, y) + up);
    line("#fff6d6", 4, end(from, 0), end(from, 0.35));
    line("#fff6d6", 4, end(to, 0), end(to, 0.35));
    line("#fff6d6", 5, end(from, 0.35), end(to, 0.35));
  }
}

function drawCup() {
  const x = hole.cup.x + 0.5;
  const y = hole.cup.y + 0.5;
  const spot = onMap(x, y, groundHeight(x, y));
  oval("#2b2350", spot.x, spot.y, 20, 11);
  line("white", 4, spot, { x: spot.x, y: spot.y - 80 });
  if (christmas) {
    // Red stripes turn the pole into a candy cane.
    for (let up = 6; up < 80; up += 14) {
      line("#e8364a", 4, { x: spot.x, y: spot.y - up }, { x: spot.x, y: spot.y - up - 6 });
    }
  }
  pen.fillStyle = christmas ? "#2fa84f" : "#e8476a";
  pen.beginPath();
  pen.moveTo(spot.x, spot.y - 82);
  pen.lineTo(spot.x + 34 + Math.sin(clock * 5) * 3, spot.y - 68);
  pen.lineTo(spot.x, spot.y - 54);
  pen.fill();
}

function drawEyes(x, y, size) {
  for (const side of [-1, 1]) {
    oval("white", x + side * size, y, size * 0.8, size);
    oval("#2b2350", x + side * size, y + size * 0.2, size * 0.4, size * 0.5);
  }
}

function drawJelly(thing, spot) {
  const wobble = thing.wobbleUntil > clock ? Math.sin(clock * 40) * 7 : Math.sin(clock * 3) * 1.5;
  oval("rgba(0,0,0,0.2)", spot.x, spot.y, 30, 16);
  oval("#ff77c8", spot.x, spot.y - 18, 28 + wobble, 26 - wobble);
  oval("rgba(255,255,255,0.5)", spot.x - 12, spot.y - 32, 6, 4);
  drawEyes(spot.x, spot.y - 20, 6);
}

function drawNoodle(place, spot) {
  const angle = clock * noodleSpeed;
  const tip = (side) => onMap(
    place.x + Math.cos(angle) * noodleLength * side,
    place.y + Math.sin(angle) * noodleLength * side,
    place.z + 0.25);
  line("#e0962a", 17, tip(-1), tip(1));
  line("#ffd166", 11, tip(-1), tip(1));
  oval("#e8476a", spot.x, spot.y - 14, 17, 17);
  drawEyes(spot.x, spot.y - 18, 5);
}

function drawChicken(spot) {
  oval("rgba(0,0,0,0.2)", spot.x, spot.y, 20, 10);
  pen.font = "44px sans-serif";
  pen.textAlign = "center";
  pen.fillStyle = "black";
  pen.fillText("🐔", spot.x, spot.y + 2 - Math.abs(Math.sin(clock * 9)) * 7);
}

function drawThing(thing) {
  const place = thingSpot(thing);
  const spot = onMap(place.x, place.y, place.z);
  if (thing.type === "jelly") drawJelly(thing, spot);
  if (thing.type === "noodle") drawNoodle(place, spot);
  if (thing.type === "chicken") drawChicken(spot);
  if (thing.type === "portal") drawPortal(thing, spot);
  if (thing.type === "fan") drawFan(thing, place, spot);
  if (thing.type === "slime") drawSlime(spot);
  if (thing.type === "mushroom") drawMushroom(thing, spot);
  if (thing.type === "trampoline") drawTrampoline(thing, spot);
  if (thing.type === "apple") drawApple(thing, spot);
  if (thing.type === "sock") drawSock(spot);
  if (thing.type === "pumpkin") drawEmoji("🎃", spot, 46, 0);
  if (thing.type === "duck") drawDuck(spot);
  if (thing.type === "beartrap") drawBearTrap(thing, spot);
  if (thing.type === "fries") drawEmoji("🍟", spot, 32, 0);
}

function drawMushroom(mushroom, spot) {
  const squish = mushroom.squishUntil > clock ? 6 : 0; // it squashes flat when you hit it
  oval("rgba(0,0,0,0.2)", spot.x, spot.y, 18, 9);
  pen.fillStyle = "#fff1d6";
  pen.fillRect(spot.x - 7, spot.y - 22 + squish, 14, 22 - squish); // the stem
  oval("#e8364a", spot.x, spot.y - 24 + squish, 22 + squish, 15 - squish / 2); // the cap
  oval("white", spot.x - 9, spot.y - 28 + squish, 4, 3);
  oval("white", spot.x + 7, spot.y - 30 + squish, 5, 3.5);
  oval("white", spot.x + 1, spot.y - 22 + squish, 3, 2.5);
}

// Draws an emoji standing on the ground, with a shadow.
function drawEmoji(emoji, spot, size, lift) {
  oval("rgba(0,0,0,0.2)", spot.x, spot.y, size * 0.45, size * 0.22);
  pen.font = `${size}px sans-serif`;
  pen.textAlign = "center";
  pen.fillStyle = "black";
  pen.fillText(emoji, spot.x, spot.y - lift);
}

function drawSock(spot) {
  drawEmoji("🧦", spot, 34, 2);
  // Wiggly green stink lines float up.
  for (let i = 0; i < 3; i++) {
    const rise = (clock * 0.7 + i / 3) % 1;
    const wiggle = Math.sin(clock * 6 + i * 2) * 5;
    oval(`rgba(120,200,60,${0.7 - rise * 0.7})`, spot.x - 12 + i * 12 + wiggle, spot.y - 40 - rise * 30, 4, 6);
  }
}

function drawDuck(spot) {
  oval("rgba(255,255,255,0.5)", spot.x, spot.y + 2, 24, 8); // ripples in the water
  pen.font = "36px sans-serif";
  pen.textAlign = "center";
  pen.fillStyle = "black";
  pen.fillText("🦆", spot.x, spot.y + 4 + Math.sin(clock * 4) * 2);
}

function drawBearTrap(trap, spot) {
  const shut = trap.snapUntil > clock;
  oval("#6b6680", spot.x, spot.y, 24, 12);
  oval("#9a94b3", spot.x, spot.y - 2, 18, 8);
  // Pointy teeth around the edge. They squeeze together when it snaps.
  pen.fillStyle = "#e9e6f2";
  for (let i = 0; i < 8; i++) {
    const angle = i / 8 * Math.PI * 2;
    const x = spot.x + Math.cos(angle) * (shut ? 6 : 17);
    const y = spot.y - 2 + Math.sin(angle) * (shut ? 3 : 8);
    pen.beginPath();
    pen.moveTo(x - 3, y);
    pen.lineTo(x + 3, y);
    pen.lineTo(x, y - 8);
    pen.fill();
  }
}

function drawApple(apple, spot) {
  // Each player only sees the apples they haven't eaten yet.
  const player = currentPlayer();
  if (player && player.applesEaten && player.applesEaten.includes(apple)) return;
  const bob = Math.sin(clock * 3) * 2;
  oval("rgba(0,0,0,0.2)", spot.x, spot.y, 14, 7);
  pen.font = "30px sans-serif";
  pen.textAlign = "center";
  pen.fillStyle = "black";
  pen.fillText("🍎", spot.x, spot.y - 4 + bob);
}

// The doctor pops up, gets scared of the apple, and runs off.
function drawDoctor() {
  if (!doctor) return;
  const time = clock - doctor.since;
  if (time > 2.5) {
    doctor = null;
    return;
  }
  const spot = onMap(doctor.x, doctor.y, doctor.z);
  const pop = Math.min(1, time * 5); // grows in quickly
  const run = Math.max(0, time - 1.2) * 500; // after a moment, run away fast!
  const hop = time > 1.2 ? Math.abs(Math.sin(time * 18)) * 10 : 0;
  const x = spot.x + 40 + run;
  const y = spot.y - 10 - hop;
  pen.font = `${Math.round(44 * pop)}px sans-serif`;
  pen.textAlign = "center";
  pen.fillStyle = "black";
  pen.fillText("🧑‍⚕️", x, y);
  // A speech bubble
  pen.fillStyle = "white";
  pen.beginPath();
  // Older iPads can't draw round corners, so they get a plain box.
  if (pen.roundRect) pen.roundRect(x - 85, y - 92, 170, 40, 14);
  else pen.rect(x - 85, y - 92, 170, 40);
  pen.fill();
  pen.font = "bold 15px sans-serif";
  pen.fillStyle = "#2b2350";
  pen.fillText(time < 1.2 ? "An APPLE?!" : "I'm outta here!", x, y - 66);
}

function drawTrampoline(trampoline, spot) {
  const dip = trampoline.bounceUntil > clock ? 5 : 0; // the mat sinks when it throws you
  for (const side of [-1, 1]) line("#2b2350", 4, { x: spot.x + side * 22, y: spot.y }, { x: spot.x + side * 22, y: spot.y - 12 });
  oval("#3a9ad9", spot.x, spot.y - 12, 29, 15);
  oval("#2b2350", spot.x, spot.y - 12 + dip, 23, 11);
}

// Little white puffs fly down the stream so you can see where the wind goes.
// They're drawn after everything else, so the tiles don't cover them.
function drawWind(fan) {
  const place = thingSpot(fan);
  const [dx, dy] = uphill[fan.dir];
  for (let i = 0; i < 5; i++) {
    const far = ((clock * 2.5 + i * fan.reach / 5) % fan.reach) + 0.3;
    const side = Math.sin(clock * 3 + i * 2) * 0.25;
    const puff = onMap(place.x + dx * far + dy * side, place.y + dy * far - dx * side, place.z + 0.3);
    oval("rgba(255,255,255,0.6)", puff.x, puff.y, 9 * (1 - far / (fan.reach + 0.5)) + 3, 4);
  }
}

function drawFan(fan, place, spot) {
  // The fan: a gray stand with three spinning blades.
  oval("rgba(0,0,0,0.2)", spot.x, spot.y, 20, 10);
  line("#6b6680", 7, spot, { x: spot.x, y: spot.y - 26 });
  oval("#9a94b3", spot.x, spot.y - 34, 19, 19);
  for (let i = 0; i < 3; i++) {
    const angle = clock * 12 + i * Math.PI * 2 / 3;
    line("white", 6, { x: spot.x, y: spot.y - 34 },
      { x: spot.x + Math.cos(angle) * 15, y: spot.y - 34 + Math.sin(angle) * 15 });
  }
  oval("#2b2350", spot.x, spot.y - 34, 4, 4);
}

function drawSlime(spot) {
  oval("#3fa83a", spot.x, spot.y, 36, 19);
  oval("#7cf05a", spot.x, spot.y - 2, 31, 15);
  // Bubbles that grow and pop.
  for (let i = 0; i < 3; i++) {
    const grow = (clock * 0.8 + i / 3) % 1;
    oval("rgba(255,255,255,0.6)", spot.x - 14 + i * 13, spot.y - 3 + (i % 2) * 5, grow * 5, grow * 4);
  }
}

// Each pair of portals has its own color, so you can tell which ones go together.
const portalColors = { A: "#b47cff", B: "#ff9f1c", C: "#3ab0ff", D: "#ffd83d" };

function drawPortal(portal, spot) {
  const color = portalColors[portal.link] || "white";
  oval(color, spot.x, spot.y, 27, 15);
  oval("#2b2350", spot.x, spot.y, 20, 11);
  // Three sparkles spin around inside, so it looks swirly.
  for (let i = 0; i < 3; i++) {
    const angle = clock * 4 + i * Math.PI * 2 / 3;
    oval(color, spot.x + Math.cos(angle) * 12, spot.y + Math.sin(angle) * 6, 4, 3);
  }
}

function drawBall(player) {
  const ball = player.ball;
  const ground = groundHeight(ball.x, ball.y);
  if (ground !== water) {
    const shadow = onMap(ball.x, ball.y, ground);
    oval("rgba(0,0,0,0.3)", shadow.x, shadow.y, 13, 7);
  }
  const spot = onMap(ball.x, ball.y, ball.z);
  oval("#2b2350", spot.x, spot.y - 13, 18, 18);
  oval(player.color, spot.x, spot.y - 13, 16.5, 16.5);
  oval("white", spot.x, spot.y - 13, 12.5, 12.5);
  pen.font = "19px sans-serif";
  pen.textAlign = "center";
  pen.fillStyle = "black";
  pen.fillText(player.face, spot.x, spot.y - 6);
  if (christmas) drawSantaHat(spot.x, spot.y - 29);
}

// A floppy red Santa hat that sits on top of the ball.
function drawSantaHat(x, y) {
  const flop = Math.sin(clock * 4) * 2; // it wiggles a little
  pen.fillStyle = "#e8364a";
  pen.beginPath();
  pen.moveTo(x - 14, y);
  pen.lineTo(x + 14, y);
  pen.lineTo(x + 18 + flop, y - 18);
  pen.fill();
  oval("white", x + 18 + flop, y - 18, 5, 5); // the fluffy ball on the tip
  oval("white", x, y, 16, 5);                 // the fluffy brim
}

// ===== SNOW =====
// Each snowflake has its own spot across the screen, speed and size.
const snowflakes = Array.from({ length: 70 }, () => ({
  across: Math.random(), start: Math.random(), speed: 0.04 + Math.random() * 0.06, size: 1.5 + Math.random() * 2.5,
}));

function drawSnow(wide, tall) {
  for (const flake of snowflakes) {
    // % (remainder) wraps a flake back to the top after it falls off the bottom.
    const y = ((flake.start + clock * flake.speed) % 1) * (tall + 20) - 10;
    const x = flake.across * wide + Math.sin(clock + flake.start * 10) * 15; // drifts side to side
    oval("rgba(255,255,255,0.85)", x, y, flake.size, flake.size);
  }
}

function drawAim() {
  const ball = currentPlayer().ball;
  const direction = mapDirection(aim.angle);
  for (let dot = 1; dot <= 8; dot++) {
    const far = dot * aim.power * 0.4 + 0.2;
    const spot = onMap(ball.x + direction.x * far, ball.y + direction.y * far, ball.z);
    oval("#2b2350", spot.x, spot.y - 6, 7, 7);
    // Green is a soft shot and red is a strong one.
    oval(`hsl(${120 - aim.power * 120}, 95%, 60%)`, spot.x, spot.y - 6, 5, 5);
  }
  const start = onMap(ball.x, ball.y, ball.z);
  pen.font = "bold 20px sans-serif";
  pen.textAlign = "center";
  pen.fillStyle = "#2b2350";
  pen.fillText(`${Math.round(aim.power * 100)}%`, start.x, start.y + 30);
}

// Which layer is this in? Nudge forward so the next tile doesn't cover its toes.
function layerOf({ x, y, z }) {
  const nextTileIsLow = groundHeight(x + ballSize, y + ballSize) <= z + 0.1;
  const nudge = nextTileIsLow ? ballSize : 0;
  return Math.floor(x + nudge) + Math.floor(y + nudge);
}

// Everything that moves or stands on the course, and which layer it belongs to.
function listItems() {
  const items = hole.things.map((thing) => {
    const spot = thingSpot(thing);
    // The noodle is long, so wait until all the tiles under it are drawn.
    const extra = thing.type === "noodle" ? 2 : 0;
    // Portals lie flat, so draw them before a ball that's sitting on top.
    const flat = ["portal", "slime", "trampoline", "beartrap"].includes(thing.type) ? -1 : 0;
    return { layer: layerOf(spot) + extra, depth: spot.x + spot.y + flat, draw: () => drawThing(thing) };
  });
  for (const player of players) {
    if (!isOnCourse(player) && (player.done || player !== currentPlayer())) continue;
    const ball = player.ball;
    items.push({ layer: layerOf(ball), depth: ball.x + ball.y, draw: () => drawBall(player) });
  }
  return items.sort((a, b) => a.depth - b.depth);
}

// Things closer to you must be drawn last, so we go from the back to the front.
function drawCourse() {
  const rows = hole.map.length;
  const columns = hole.map[0].length;
  const items = listItems();

  for (let layer = 0; layer <= rows + columns; layer++) {
    const eachTile = (doThis) => {
      for (let row = 0; row < rows; row++) {
        const column = layer - row;
        if (column >= 0 && column < columns) doThis(column, row);
      }
    };
    eachTile(drawTile);
    eachTile((column, row) => drawFences(column, row, false));
    if (layer === hole.cup.x + hole.cup.y) drawCup();
    items.filter((item) => item.layer === layer).forEach((item) => item.draw());
    eachTile((column, row) => drawFences(column, row, true));
  }
  hole.things.filter((thing) => thing.type === "fan").forEach(drawWind);
  drawDoctor();
}

// If the cup is off the screen, a little arrow at the edge shows where it is.
function drawCupArrow(wide, tall, zoom) {
  const cupX = hole.cup.x + 0.5;
  const cupY = hole.cup.y + 0.5;
  const cup = onMap(cupX, cupY, groundHeight(cupX, cupY));
  const x = wide / 2 + (cup.x - camera.x) * zoom;
  const y = tall / 2 + (cup.y - camera.y) * zoom;
  const edgeX = keepBetween(x, 30, wide - 30);
  const edgeY = keepBetween(y, 80, tall - 110);
  if (Math.hypot(x - edgeX, y - edgeY) < 25) return; // we can already see it
  pen.save();
  pen.translate(edgeX, edgeY);
  oval("white", 0, 0, 22, 22);
  pen.rotate(Math.atan2(y - edgeY, x - edgeX));
  pen.fillStyle = "#e8476a";
  pen.beginPath();
  pen.moveTo(15, 0);
  pen.lineTo(-8, -11);
  pen.lineTo(-8, 11);
  pen.fill();
  pen.restore();
}

function draw() {
  const sharp = window.devicePixelRatio || 1; // phones have extra tiny dots
  const wide = window.innerWidth;
  const tall = window.innerHeight;
  if (canvas.width !== Math.round(wide * sharp) || canvas.height !== Math.round(tall * sharp)) {
    canvas.width = Math.round(wide * sharp);
    canvas.height = Math.round(tall * sharp);
  }
  const zoom = keepBetween(Math.min(wide / 420, tall / 600), 0.6, 1.6);

  pen.setTransform(sharp, 0, 0, sharp, 0, 0);
  pen.fillStyle = christmas ? "#2f4f8f" : "#6fc8f0"; // a snowy night sky at Christmas
  pen.fillRect(0, 0, wide, tall);
  if (!panel.hidden) return; // a menu is covering the course

  pen.translate(wide / 2, tall / 2);
  pen.scale(zoom, zoom);
  pen.translate(-camera.x, -camera.y);
  drawCourse();
  if (aim.showing && mode === "aim") drawAim();

  pen.setTransform(sharp, 0, 0, sharp, 0, 0);
  if (christmas) drawSnow(wide, tall);
  drawCupArrow(wide, tall, zoom);
}

// ===== GAME LOOP: update and draw, over and over =====
const tinyStep = 1 / 120; // small steps stop a fast ball from jumping through walls
let leftoverTime = 0;

function moveCamera(seconds) {
  if (players.length === 0 || !panel.hidden) return;
  const ball = currentPlayer().ball;
  const target = onMap(ball.x, ball.y, Math.max(ball.z, 0));
  const glide = 1 - Math.exp(-3 * seconds);
  camera.x += (target.x - camera.x) * glide;
  camera.y += (target.y - camera.y) * glide;
}

function update(seconds) {
  leftoverTime += seconds;
  while (leftoverTime >= tinyStep) {
    leftoverTime -= tinyStep;
    clock += tinyStep;
    if (mode === "rolling") rollBalls(tinyStep);
  }
  if (mode === "aim") aimWithKeys(seconds);
  moveCamera(seconds);
  const firstShot = mode === "aim" && !aim.showing && !currentPlayer().hasHit;
  const aiming = mode === "aim" && !aim.showing;
  // Practice holes keep their tip showing the whole time you aim.
  const hint = aiming && hole.tip ? hole.tip : firstShot ? "Drag back like a slingshot, then let go!" : "";
  document.getElementById("hint").textContent = hint;
}

let lastTime = performance.now();
function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const seconds = keepBetween((now - lastTime) / 1000, 0, 0.05);
  lastTime = now;
  update(seconds);
  draw();
  requestAnimationFrame(gameLoop);
}
showMenu();
requestAnimationFrame(gameLoop);
