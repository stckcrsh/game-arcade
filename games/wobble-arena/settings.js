// ===== SETTINGS: change these numbers and see what happens! =====
// Everybody in a room must have the same numbers, so if you change any,
// also change gameVersion. Then old and new copies won't mix by accident.
const gameVersion = "3";

// Distances are in "steps" (the arena is 1200 steps wide). Times are in seconds.
const movement = {
  radius: 26, // how big a fighter is
  speed: 265, // steps in one second
  speedUp: 2400, // how fast you reach full speed
  dashSpeed: 760,
  dashSeconds: 0.17,
  dodgeSeconds: 0.25, // hits miss you for this long after a dash starts
  dashCooldown: 1.6,
  slide: 4, // how fast knockback fades away (bigger = less sliding)
  airSlide: 1.1, // the same, while flying through the air
  gravity: 1500,
  topKnockSpeed: 1500, // nobody ever flies faster than this
  wallBounce: 0.5, // crates and barrels bounce off walls...
  bodyBounce: 0.1, // ...but fighters slide along them, so a wall is not a trap
};

// Wobble is NOT health. Nobody ever runs out of anything, and it never knocks you over.
// It means bad footing: the more you wobble, the farther a hit sends you. Then it fades.
const combat = {
  recoverDelay: 0.9, // wobble starts to fade this long after a hit
  recoverPerSecond: 20,
  wobbleBoost: 1.5, // how much farther a full-wobble fighter flies
  hit: { wobble: 18, push: 460, lift: 0 }, // a punch. Weapons are measured against this.
  ram: { wobble: 45, push: 760, lift: 330, topple: true }, // topple: can really knock you over
  slamSpeed: 640, // hitting a wall this fast makes a big THUD (just for show)
  hitReach: 50, // how far past your body a hit goes
  hitAngle: 0.85, // half of the hit arc (in radians; 3.14 is a half turn)
  aimTurn: 5, // how fast you can turn while winding up (radians a second)
  aimPart: 0.5, // you can turn for this much of the wind-up. Then your aim is locked.
  missRecover: 0.24, // hit nothing? You're slow for this much longer, so people can punish it
  strongPush: 440, // a push this big makes you stumble and stops the move you were starting
  interruptRecover: 0.15, // how long you're slow after your move gets stopped
  interruptWait: 0.2, // ...and until you can hit again. It's short, so whoever got hit gets the next chance
  wallRecoil: 0.5, // if a wall stops them from flying back, this much of the push goes to you
  dropPush: 600, dropWobble: 40, // a push this big, on someone this wobbly, knocks the treasure loose
  flinchSeconds: 0.1,
  stumbleSeconds: 0.2,
  stunBreak: 0.6, // after a stun, no new stun for this long
  toppleWobble: 60, // only big "topple" moves knock you over, and only if you wobble this much
  knockdownSeconds: 0.6,
  toppleGuard: 4, // after falling over, you can't be knocked over again for this long
  wobbleAfterKnockdown: 25,
  safeAfterKnockdown: 0.8, // hits do less while you find your feet
  respawnSeconds: 1.5,
  safeAfterRespawn: 1.0,
};

// Tap ACTION for a normal hit. Hold it, then let go, for your weapon's other move.
// The moves are in gear/charged.js.
const chargeRules = {
  on: true, // false = tapping only, to compare. The host can also change it in the lobby.
  tapSeconds: 0.18, // hold longer than this and you start charging
  letGoGrace: 0.06, // forgives letting go a tiny bit late or early, because the internet is wobbly
  longestHold: 2, // hold longer than this and it fizzles
  turn: 6, // how fast you can aim while charging (radians a second)
  cancelRecover: 0.18, cancelWait: 0.4, // let go too early: slow for a bit, then wait to try again
  interruptWait: 1, // somebody bonked it out of you: wait this long to try again
};

const aimHelp = {
  hitRange: 120, hitAngle: 0.5, // turns you a little toward someone almost in front of you
  throwRange: 430, throwAngle: 0.38,
};

// Things you can carry. "objective" things belong to a game mode and are never thrown hard.
// heavy things are good to grapple toward.
const itemKinds = {
  crate: { radius: 20, throwSpeed: 760, lift: 190, wobble: 22, push: 400, walk: 0.95, dash: 1, respawn: 4 },
  barrel: { heavy: true, radius: 23, throwSpeed: 600, lift: 210, wobble: 35, push: 640, walk: 0.72, dash: 0.7, respawn: 5 },
  orb: { radius: 18, throwSpeed: 330, lift: 200, objective: true, walk: 0.76, dash: 0.8, respawn: 0.8, holdOff: 0.5, loserHoldOff: 1.3 },
  supply: { radius: 18, throwSpeed: 330, lift: 200, objective: true, walk: 0.82, dash: 0.8, respawn: 0, holdOff: 0.5, loserHoldOff: 1.3 },
};
itemKinds.gear = { radius: 18, respawn: 0 }; // a weapon or relic on the ground
const grabReach = 46; // how close you must be to pick something up

const goblinBody = { radius: 22, speed: 92 };

// Weapons and relics. Their own numbers are in gear/weapons.js and gear/relics.js.
const gearRules = {
  looseSeconds: 20, // gear you swapped away disappears after this
  pickupDelay: 0.6, // nobody can grab swapped gear for this long
  mostOnGround: 14,
  mostShots: 24, mostZones: 8, // limits, so phones stay fast
  longestBoost: 2, // no slow-down can ever last longer than this
  // The least and most that gear can change each thing (1 = normal).
  limits: { speed: [0.6, 1.35], push: [0.4, 1.5], dashWait: [0.6, 1.5], powerWait: [0.5, 1.5], fade: [0.5, 2], grab: [1, 1.5], throw: [1, 1.4] },
};

// Rules for each game mode.
// gear: which weapons and relics can show up. A bigger number shows up more often, and
// leaving one out means never. respawn is how many seconds until a taken spot fills again.
const orbRush = { matchSeconds: 120, winScore: 30, suddenSeconds: 20, pointsPerSecond: 1,
  holderWobble: 1.5, // the orb makes you tippy: hits wobble you 1.5 times as much
  gear: {
    weapons: { hammer: 1, daggers: 1, shield: 1, staff: 1, gauntlet: 1 },
    relics: { boots: 1, anchor: 1, crystal: 1, ring: 1, frost: 1, magnet: 1, belt: 1 }, // no goblins here, so no charm
    respawn: 16,
    powerWithTreasure: false, // no powers while you hold the orb
  },
};
const goblinRush = {
  matchSeconds: 180, winScore: 5, suddenSeconds: 45,
  firstGoblin: 1, spawnEvery: 12, mostGoblins: 2,
  claimRange: 115, claimSeconds: 1.5,
  dazedSeconds: 2.2, // how long a goblin sits after it drops its sack
  looseSackSeconds: 14, // a sack nobody wants goes away after this
  gear: {
    weapons: { hammer: 1, daggers: 1, shield: 1, staff: 1, gauntlet: 1 },
    relics: { boots: 1, anchor: 1, crystal: 1, ring: 1, frost: 1, charm: 1, magnet: 1, belt: 1 },
    respawn: 18,
    powerWithTreasure: true,
  },
};

const robotSkill = {
  thinkSeconds: 0.2, hitChance: 0.55, dashChance: 0.12, throwChance: 0.35, powerChance: 0.35, gearRange: 330,
  chargeChance: 0.2, // how often a robot holds ACTION instead of tapping
  dodgeChance: 0.35, // how often it sees your swing coming
  stepBackChance: 0.6, // how often it makes room after swinging
};

const online = {
  mostPlayers: 4,
  ticksPerSecond: 60,
  inputsPerSecond: 25,
  snapshotsPerSecond: 20,
  smoothing: 0.1, // friends are drawn this far in the past, so they move smoothly
  inputDeadline: 0.5, // a player who goes quiet stops walking after this
  warnAfter: 1.2, // no news from the host for this long shows a warning
  giveUpAfter: 15,
  startAckSeconds: 6,
  findRoomSeconds: 20,
  mostInputsPerSecond: 90, // more than this is ignored
};

const countdownSeconds = 3;

// Looks travel between players as numbers. Nobody's typed name is ever sent.
const fighterNames = ["Noodle", "Bonk", "Pickle", "Waffle", "Turnip", "Zippy", "Biscuit", "Wobbles", "Gizmo", "Pogo",
  "Mango", "Tater", "Sprout", "Nugget", "Fizz", "Bongo", "Pepper", "Muffin", "Ziggy", "Dumpling"];
const fighterColors = [
  { name: "red", body: "#ff5d5d", dark: "#b8323f" },
  { name: "blue", body: "#4fa8ff", dark: "#2767b5" },
  { name: "yellow", body: "#ffd23f", dark: "#c08a12" },
  { name: "green", body: "#58d68d", dark: "#2a8f57" },
  { name: "purple", body: "#b784ff", dark: "#7343c4" },
  { name: "orange", body: "#ff9a3d", dark: "#bd5f12" },
  { name: "pink", body: "#ff8ad1", dark: "#c04a92" },
  { name: "white", body: "#f1f4ff", dark: "#9aa3c4" },
];
const fighterHats = ["ears", "horns", "antenna", "mohawk", "cap", "crown", "leaf", "bun"];
const teamColors = [
  { name: "Sun Team", mark: "▲", color: "#ffb02e" },
  { name: "Moon Team", mark: "●", color: "#7cc7ff" },
];
