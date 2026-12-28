// ===== COMPUTER RIDERS: they race you down the mountain =====
// skill 1 means as fast as you can go without boosts. Lower is slower.
const rivalPeople = [
  { name: "Frosty Fox", skill: 0.9,
    look: { board: "#2ec4b6", jacket: "#ff9f1c", pants: "#3d3d3d", hat: "#ffffff",
            scarf: "#e71d36", hair: "#d35400", skin: "#f1c27d", number: 2 } },
  { name: "Blizzard Bea", skill: 0.95,
    look: { board: "#9b5de5", jacket: "#00bbf9", pants: "#f15bb5", hat: "#fee440",
            scarf: "#9b5de5", hair: "#222222", skin: "#c68642", number: 3 } },
  { name: "Captain Chill", skill: 1.0,
    look: { board: "#222222", jacket: "#2e9e4f", pants: "#14213d", hat: "#e71d36",
            scarf: "#ffffff", hair: "#f4d35e", skin: "#ffdbac", number: 4 } },
];
const startSpots = [0.25, 0.75, 0.38]; // where they start across the mountain (0 is left, 1 is right)

function makeRivals() {
  const list = [];
  const count = Math.min(rivalCount, rivalPeople.length);
  for (let i = 0; i < count; i++) {
    const person = rivalPeople[i];
    const rival = makeRider(person.look, canvas.width * startSpots[i]);
    rival.name = person.name;
    rival.skill = person.skill * rivalSkill;
    rival.lane = rival.x;               // the part of the mountain they like best
    rival.wiggle = Math.random() * 6;   // so they don't all swerve at the same moment
    list.push(rival);
  }
  return list;
}

// The computer rider's brain: look a little way ahead.
// If a tree is in the way, steer around it. If not, swerve around their lane.
function steerRival(rival, seconds) {
  const step = playerSpeed * 0.9 * seconds;
  const y = riderY(rival);
  let goal = rival.lane + Math.sin(raceTime * 0.8 + rival.wiggle) * 120;
  for (const thing of things) {
    if (thing.kind !== "tree") continue;
    const ahead = thing.y - y;
    if (ahead > 0 && ahead < 280 && Math.abs(thing.x - rival.x) < 60) {
      goal = rival.x < thing.x ? thing.x - 100 : thing.x + 100;
      break;
    }
  }
  const move = keepBetween(goal - rival.x, -step, step);
  rival.x = keepBetween(rival.x + move, playerSize / 2, canvas.width - playerSize / 2);
  rival.lean = move / step || 0;
}

// When a computer rider jumps high enough, sometimes they show off with a flip or a spin.
function maybeTrick(rival) {
  const timeInAir = 2 * rival.upSpeed / gravity;
  const luck = Math.random(); // a surprise number from 0 to 1
  if (luck < 0.4 && timeInAir > flipTime + 0.2) startFlip(rival);
  else if (luck > 0.6 && timeInAir > spinTime + 0.2) startSpin(rival);
}

// Trees are only placed near you. So a computer rider who is far ahead or behind
// has no trees to dodge. To keep it fair, they sometimes crash out there anyway.
function farAwayCrash(rival, seconds) {
  const y = riderY(rival);
  const farAway = y > screenSpotY + seeAhead || y < screenSpotY - 300;
  if (farAway && !rival.finished && rival.wipeoutLeft <= 0 && Math.random() < 0.08 * seconds) {
    wipeout(rival, "");
  }
}
