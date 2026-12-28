// ===== HOLD MOVES: what happens when you hold ACTION and let go =====
// These are not stronger punches. Each one does something different: shove, block, sneak, trap...
// A weapon picks one by its id (charged: "shadowStep"), so two weapons can have the same hit
// but a different hold move. The numbers mean the same as in weapons.js, plus:
//
//   hold      seconds you must hold ACTION, counted from when you press it
//   walk      how fast you can move while holding (1 = normal, 0 = feet planted)
//   guard     protects your front while you hold. 0.65 means 65% gets through.
//   alwaysCosts  true = the cooldown is used up even if you let go early
//   cooldown  separate from your hit, DASH and POWER
addCharged({
  id: "shove", name: "Big Shove", icon: "✋", about: "Grab someone close and shove them where you point.",
  hold: 0.55, walk: 0.7, windup: 0.12, active: 0.06, recover: 0.3, cooldown: 3, pace: 0.6,
  aim: { shape: "cone", reach: 0.9, angle: 0.6 }, useWithin: 0.9,
  effects: [{ do: "bonk", wobble: 8, push: 1.8, way: "forward" }],
});

addCharged({
  id: "faultLine", name: "Fault Line", icon: "💥", about: "A crack in the ground clears a path. Jumping over it works!",
  hold: 0.75, walk: 0.55, windup: 0.18, active: 0.05, recover: 0.35, cooldown: 4, pace: 0.5,
  aim: { shape: "none" }, useWithin: 2.2,
  effects: [{ do: "shoot", look: "quake", reach: 2.5, speed: 900, size: 22, through: true, height: 20, effects: [{ do: "bonk", wobble: 18, push: 1.4 }] }],
});

addCharged({
  id: "shadowStep", name: "Shadow Step", icon: "👣", about: "Pop up behind someone. It doesn't hit them. That's up to you!",
  hold: 0.55, walk: 0.7, windup: 0.18, active: 0.05, recover: 0.2, cooldown: 4, pace: 0.6,
  aim: { shape: "target", reach: 2.5, angle: 0.5 }, useWithin: 2.4,
  effects: [{ do: "step", gap: 18 }],
});

addCharged({
  id: "brace", name: "Brace", icon: "🧱", about: "Plant your feet and block from the front, then shove.",
  hold: 0.65, walk: 0, windup: 0.1, active: 0.07, recover: 0.27, cooldown: 4, pace: 0.6,
  guard: { wobble: 0.65, push: 0.55, angle: 1.1 }, alwaysCosts: true,
  aim: { shape: "cone", reach: 1.1, angle: 0.8 }, useWithin: 1.1,
  effects: [{ do: "bonk", wobble: 12, push: 1.6, way: "forward" }],
});

addCharged({
  id: "windRune", name: "Wind Rune", icon: "🌀", about: "Leave a trap that blows the next person away.",
  hold: 0.7, walk: 0.6, windup: 0.15, active: 0.05, recover: 0.25, cooldown: 5, pace: 0.6,
  aim: { shape: "none" }, useWithin: 1.8,
  // trap: goes off once, then it's gone. arm: seconds before it can go off.
  effects: [{ do: "zone", look: "rune", ahead: 1.1, reach: 0.6, seconds: 6, trap: true, arm: 0.35, effects: [{ do: "bonk", wobble: 14, push: 1.3, way: "forward" }] }],
});

addCharged({
  id: "grappleTo", name: "Zip Line", icon: "🪝", about: "Pull yourself to a person or a barrel. Risky!",
  hold: 0.65, walk: 0.6, windup: 0.18, active: 0.05, recover: 0.25, cooldown: 4, pace: 0.6,
  aim: { shape: "target", reach: 2.8, angle: 0.5, heavy: true }, useWithin: 2.6,
  effects: [{ do: "reel", speed: 800, gap: 14 }],
});
