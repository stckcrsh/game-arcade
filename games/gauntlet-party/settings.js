// ===== SETTINGS: numbers worth playing with =====
// Change one, save, and refresh the page. Everybody in a room needs the same numbers,
// so raise gameVersion whenever you share a change.
const gameVersion = 21;

const tune = {
  ticksPerSecond: 30, // how many times a second the host works out the rules
  framesPerSecond: 15, // how many pictures of the game the host sends to friends

  hero: {
    radius: 20,
    speed: 215,
    hurtBreak: 0.45, // seconds after a hit when nothing else can hurt you
    levelHealth: 0.08, // each level adds this much more health
    levelDamage: 0.07, // ...and this much more damage
    laterLevels: 0.5, // levels after 10 add only this much of that, because talents make you stronger too
    mostShield: 0.25, // a shield is never bigger than this part of your health
    clearHeal: 0.3, // part of your health you get back when a room is finished
    mostSlow: 0.4, // sticky things never add up. The strongest one counts, and never more than this much
  },

  // How hard weapons hit. 1 is the full number from data/heroes.js, and 0.7 is 70% of it.
  // Shooting from far away is safer, so it hits softer. Special moves don't change.
  weapons: {
    near: 0.85, // swords, hammers, axes and everything else you swing
    far: 0.7, // bows, staffs, cards and everything else that shoots
  },

  revive: {
    seconds: 3, // how long a friend holds HELP
    health: 0.35, // how much health you get up with
    safe: 2, // seconds nothing can hurt you after getting up
    crawl: 0.25, // how fast you crawl, compared to walking
    reach: 85, // how close the helper must be
    easyReach: 120, // the same, with easy mode on
  },

  // Bigger parties meet more monsters, not much tougher ones.
  party: {
    monsters: [1, 1.5, 2, 2.5, 3], // for 1, 2, 3, 4 and 5 players
    health: [1, 1.1, 1.2, 1.3, 1.4],
    bossHealth: [0.75, 1.6, 2.5, 3.2, 3.9],
    hurt: [0.65, 0.9, 1, 1, 1], // alone, nobody can help you up, so monsters hit softer
    mostAtOnce: 16, // the rest wait their turn, so phones stay fast
    activeFoes: [4, 5, 6, 7, 9], // most monsters at once in the Crypt and the Wilds. Two minions count as one. Swarms and little helpers are extra
    minions: [1, 1, 2, 3, 4], // easy extra monsters in every wave, for 1 to 5 players. The room still pays the same
    boost: 2, // smaller heroes fight as if they were at most this many levels below the biggest
  },

  // Taking turns: how many attacks may come at the same time, for 1, 2, 3, 4 and 5 players.
  // Every attack in data/monsters.js says which kind of "danger" it is.
  danger: {
    small: [2, 2, 2, 3, 3], // little swings and arrows at ONE hero. All the other numbers are for the whole party
    big: [1, 1, 2, 2, 2], // smashes, sweeps and bombs
    shove: [1, 1, 2, 2, 2], // charges and bashes that push you away
    sticky: [1, 1, 1, 2, 2], // webs that slow you down
    cloud: [2, 2, 3, 3, 4], // attacks that leave a cloud behind
    onFloor: [3, 3, 4, 4, 5], // while this many clouds (or webs) lie around, nobody makes another one
    together: [2, 2, 3, 3, 4], // all of those kinds added up, without the small ones
    gap: 0.5, // seconds between two of them at the same hero, so you can dodge one after the other
    aimTurn: 3.5, // how fast a warning can follow you before it locks. Run circles around it!
    crowd: 45, // a monster would rather walk this much further than join a crowd around one hero
    boredAfter: 7, // seconds of chasing one hero until somebody else looks more fun...
    bored: 260, // ...if they're not more than this much further away
  },

  // How monsters protect themselves (engine/defenses.js). A monster's row in data/monsters.js can have its own numbers.
  defenses: {
    armor: { part: 0.6, resist: 0.5, rest: 0.9 }, // how big the armor is (a part of its health), how much softer hits are until it cracks, and seconds it rests after the crack
    shield: { arc: 1.1, lets: 0.2, push: 0.3 }, // how wide it is, and how much of a hit (and a push) from the front still gets through
    bubble: { part: 0.4, lasts: 7, rest: 5, push: 0.3 }, // how much it soaks up (a part of the friend's health), seconds until it pops by itself, and seconds until that friend can get a new one
    mostCrack: 2.5, // heavy hits never crack armor more than this many times faster
  },

  // How much XP each level needs: "first" to reach level 2, then "more" extra every time.
  // The first room pays 78, so everybody gets their special move right after it.
  levels: { first: 70, more: 200 },
  talents: {
    special: 2, // the level when you get your special move
    from: 3, // from this level on, every level gives one talent point...
    most: 18, // ...until you have this many
    after: 4, // talents that say "after your special" work for this many seconds
    mostFaster: 0.4, // gear and powers can make your special come back sooner, but never by more than this
  },
  loot: {
    chance: 0.042, // how often a monster drops something for each hero
    prize: { keep: { xp: 160, coins: 40, luck: 2.5, least: 1 }, wilds: { xp: 220, coins: 55, luck: 3, least: 1 }, ambush: { xp: 45, coins: 12, luck: 0.5, least: 0 } }, // for finishing
  },
  gearCalm: 2.5, // after gear freezes or stuns a monster, seconds before gear can do it again

  // Picking a door or a power by standing next to it
  choice: {
    seconds: 5, // how long it takes when the whole party stands together
    decay: 0.1, // how much an empty circle loses every second (1 is all of it)
    reach: 88, // how big the circles are
    wake: 1.2, // seconds to look around before the circles start to fill
    hold: 0.9, // seconds to cheer after one wins
    doors: 3, // how many doors to pick from: 2 or 3
  },

  // "Hold on!" rooms: stay up until the time runs out
  survival: {
    seconds: 45, // how long you have to hold on
    chance: 0.6, // how many of the Battle doors are "Hold on!" (1 is all of them, 0 is none)
    extras: [2, 2, 3, 4, 5], // after the last wave, extra monsters come while fewer than this are left, for 1 to 5 players
    every: 1.2, // seconds between those extra monsters
  },
  // "Light the stones!" rooms: stand in every circle to light it
  ritual: {
    chance: 0.5, // how many of the Blessing and Sanctuary doors are "Light the stones!"
    stones: 3, // how many stones: 2 or 3. A Sanctuary always has 2
    seconds: 6, // how long one stone takes when the whole party stands there
    decay: 0.04, // how much an empty circle loses every second (1 is all of it). Lit stones stay lit
    extras: [1, 2, 2, 3, 3], // after the last wave, extra monsters come while fewer than this are left, for 1 to 5 players
    every: 3, // seconds between those extra monsters
    look: 3, // seconds to look around before the power stones wake up, because you're already standing there
  },
  // "Guard the crystal!" rooms: beat the monsters before they break it
  crystal: {
    chance: 0.6, // how many of the Treasure doors are "Guard the crystal!"
    health: [40, 48, 55, 65, 75], // how much the crystal can take, for 1 to 5 players
    share: 0.65, // how many of the monsters go for the crystal (the rest go for you)
    lure: 4, // when you hit one, it chases you for this many seconds instead
    coins: 20, // bonus for everybody if you save it
  },

  // Safe rooms: the shop, the shrine and the mystery chest
  events: {
    chance: 0.07, // grows by this much with every set of doors, until a safe room shows up. 0 is never
    from: 2, // the earliest step of the adventure that can have one
    most: 2, // how many the party can visit in one adventure. The same one never comes twice
    leave: 3, // seconds to go through a door, once EVERYBODY is standing at one
    notice: 2, // seconds of "Off we go!" before you leave
    look: 3, // seconds to look around before the shrine and the chests wake up
    mimic: 0.4, // how many of the Magic Chests are a Mimic
    wobble: 1.6, // seconds the chest wobbles before it opens
    teeth: 1.8, // seconds to step back when it turns out to be a Mimic
    helpers: [1, 2, 3, 4, 5], // little monsters that help the Mimic, for 1 to 5 players
    tougher: [1, 1.5, 2, 2.4, 2.8], // bigger parties meet a tougher Mimic, because there's only one
    safe: { luck: 1.2, least: 0, coins: 0 }, // what the chests give. "least: 2" means at least Rare
    magic: { luck: 0, least: 2, coins: 15 },
  },
  // Contracts: a bonus goal you can pick on the World Map. This is what everybody gets for finishing one.
  contract: { coins: 25, luck: 1.5, least: 1 }, // "least: 1" means at least Uncommon
  // The shop. Everybody has their own things to buy, and pays with their own coins.
  shop: {
    items: 3, // pieces of gear for each hero: 2, 3 or 4. There's always one Healing Juice too
    luck: 1.5,
    price: 4, // how many times more it costs than what you'd get for selling it
    juice: 10, // what Healing Juice costs
    reach: 58, // how close you stand to look at something
  },

  // The town. The gate fills like the doors of a safe room, so "leave" and "notice" in events count here too.
  town: {
    gate: 1.5, // seconds at the gate until the map opens, once EVERYBODY is standing there
    notice: 4, // seconds friends get to finish up when the host presses "Go!" and somebody isn't at the gate
    back: 1.5, // seconds until a broken scarecrow comes back
    mend: 3, // a scarecrow nobody hits for this many seconds is like new again
    offers: 4, // things to buy in Boo's Shop. They are new after every adventure
    luck: 0.8, // more luck means fewer common things
    younger: 2, // the things in the shop are made for heroes up to this many levels below you
  },
  // The Blacksmith. Every upgrade works, every time. Nothing ever breaks.
  smith: {
    most: 5, // how many times one thing can be upgraded
    more: 0.1, // each upgrade adds this much of the thing's normal numbers (0.1 is a tenth)
    price: 14, // what the first upgrade of a Common thing costs...
    priceLevel: 6, // ...plus this much for each point of its power
    steeper: 0.5, // every upgrade costs this much more than the first one
    refund: 0.5, // sell it or take it apart, and you get this much of your upgrade coins back
  },

  away: { grace: 20 }, // seconds a hero waits for a phone that lost its connection
};

const topLevel = 20;
const topPower = 10; // the most power an item can have. It has nothing to do with your level
const tickSeconds = 1 / tune.ticksPerSecond;

// "warn" stretches every red warning: bigger than 1 gives you more time to step away.
// "extra" adds that many helpers to every wave, so harder also means trickier teams.
const difficulties = [
  { id: "cozy", name: "Explorer", icon: "🕯️", about: "More time to dodge", health: 1, damage: 0.7, reward: 1, itemLevel: 1, warn: 1.15, extra: 0 },
  { id: "brave", name: "Adventurer", icon: "🔥", about: "Good around level 4", health: 1.7, damage: 1.1, reward: 1.5, itemLevel: 4, warn: 1, extra: 0 },
  { id: "heroic", name: "Heroic", icon: "⭐", about: "Trickier teams, level 8", health: 2.8, damage: 1.7, reward: 2.1, itemLevel: 8, warn: 0.88, extra: 1 },
];

// Every player gets a color AND a shape, so nobody has to rely on color.
const slotColors = ["#ffd24a", "#5ecbff", "#ff8ac2", "#8fe36b", "#c79bff"];
const slotShapes = ["★", "●", "▲", "■", "◆"];
const mostPlayers = 5;

// ----- Levels -----
function xpForLevel(level) { let total = 0; for (let l = 1; l < level; l++) total += tune.levels.first + tune.levels.more * (l - 1); return total; }
function levelOf(xp) { let level = 1; while (level < topLevel && xp >= xpForLevel(level + 1)) level++; return level; }
