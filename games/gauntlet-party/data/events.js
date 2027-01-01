// ===== EVENTS: safe rooms with a surprise instead of a fight =====
// The doors for these are in roomKinds (data/rooms.js), with "event: true". The rules are in
// engine/events.js, and the numbers to play with are "events" in settings.js.
// Every place has its own look: "title" and "hello" are what you see when you walk in.
const events = {
  merchant: {
    crypt: { title: "Boo's Little Shop", hello: "Walk up to something to look at it!", cell: 0 },
    wilds: { title: "The Mushroom Market", hello: "Walk up to something to look at it!", cell: 1 },
  },
  shrine: {
    crypt: { title: "The Whispering Shrine", hello: "Safe, risky, or no thanks? Pick together!", cell: 6 },
    wilds: { title: "The Old Forest Shrine", hello: "Safe, risky, or no thanks? Pick together!", cell: 7 },
  },
  mystery: {
    crypt: { title: "The Forgotten Vault", hello: "Two chests, but you can open only one!" },
    wilds: { title: "The Hollow Tree Vault", hello: "Two chests, but you can open only one!" },
  },
};
const eventOrder = Object.keys(events);

// Things to pick in an event that aren't powers. "tag" is the big word on the sign, and "cost" is the bad part.
const picks = {
  noThanks: { name: "No Thanks", icon: "👋", color: "#cfc6e6", about: "Nothing changes. Off we go!", tag: "LEAVE" },
  safeChest: { name: "Safe Chest", icon: "🎁", color: "#8fe36b", about: "Treasure for everybody.", tag: "SAFE", cell: 0 },
  magicChest: { name: "Magic Chest", icon: "🔮", color: "#ffb13d", about: "Rare treasure or better!", cost: `${Math.round(tune.events.mimic * 10)} out of 10 are a Mimic. Beat it first!`, tag: "RISKY", cell: 2 },
};
const pickOrder = Object.keys(picks);

// Little helpers for the Mimic, and the extra monster from the Treasure Pact
const eventFoes = {
  crypt: { helper: "goblin", extra: "archer" },
  wilds: { helper: "sporeling", extra: "thornArcher" },
};
