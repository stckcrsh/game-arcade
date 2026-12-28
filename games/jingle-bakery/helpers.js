// ===== HELPERS (elves at Christmas, bakers the rest of the year): they carry cookies from ovens to the counter for you =====
// Each helper works in one section of the bakery. Change it with the Helpers button.
const helperSpeed = 3; // helpers walk slower than you
const helperHats = ["#3bb4ff", "#ffd23b", "#b84bff", "#ff7f27", "#ff4fa3", "#ffffff", "#00e5c0", "#8b5a2b"]; // a different hat for each
const helpers = [];

// A new helper who works in this section.
function addHelper(section) {
  helpers.push({
    x: sectionMiddle(section), z: -1.5, facing: 0, walkTime: 0, // start in the middle of its section
    section,       // which section (which cookie) this helper works in
    carrying: [],  // same as yours, but helpers only carry one cookie
    oven: null,    // the oven this helper is going to
    number: helpers.length,
  });
}

// Send a helper to work in another section.
function assignHelper(helper, section) {
  // A helper sent to another building walks in the side door. To another floor, it rides the elevator.
  const from = floors[sectionFloor(helper.section)], to = floors[sectionFloor(section)];
  if (from.building !== to.building) { helper.x = sideDoor.x; helper.z = sideDoor.z; }
  else if (from !== to) { helper.x = elevator.x; helper.z = elevator.z; }
  helper.section = section;
  if (helper.oven) helper.oven.claimedBy = null; // stop going to the old oven
  helper.oven = null;
  saveGame();
}

// Walk a helper one little step toward a spot. Says true when it got there.
function walkTo(helper, x, z, seconds) {
  const dx = x - helper.x, dz = z - helper.z;
  const far = Math.hypot(dx, dz);
  if (far < 0.15) return true;
  const step = Math.min(helperSpeed * seconds, far);
  helper.x += dx / far * step;
  helper.z += dz / far * step;
  helper.facing = Math.atan2(dx, dz);
  helper.walkTime += seconds;
  return false;
}

// Pick an oven in the helper's own section that nobody else is going to:
// one with a cookie ready, or else the one that is nearly done.
function pickOven(helper) {
  let best = null;
  for (const oven of ovens) {
    if (oven.section !== helper.section) continue;
    if (oven.claimedBy && oven.claimedBy !== helper) continue;
    const score = oven.readyCookie !== null ? 100 : oven.bakeTimer;
    if (!best || score > best.score) best = { oven, score };
  }
  return best ? best.oven : null;
}

// Helpers in the same section each get their own spot behind the counter, so they don't squish together.
function counterSpotX(helper) {
  const team = helpers.filter((other) => other.section === helper.section);
  return counters[helper.section].x - 1 + (team.indexOf(helper) % 3);
}

function updateHelpers(seconds) {
  for (const helper of helpers) {
    if (helper.carrying.length > 0) {
      // Holding a cookie: take it to its section's counter and put it in the glass case (when there is room).
      const counter = counters[helper.section];
      if (walkTo(helper, counterSpotX(helper), counter.z - 1.9, seconds)) {
        helper.facing = 0; // look at the customers
        if (counter.glass.length < glassCaseSize) counter.glass.push(helper.carrying.pop());
      }
    } else {
      // Empty hands: go get a cookie.
      if (!helper.oven) {
        helper.oven = pickOven(helper);
        if (helper.oven) helper.oven.claimedBy = helper;
      }
      const oven = helper.oven;
      if (oven && walkTo(helper, oven.standX, oven.standZ, seconds) && oven.readyCookie !== null) {
        helper.carrying.push(oven.readyCookie);
        oven.readyCookie = null;
        oven.claimedBy = null; // let another helper have it next time
        helper.oven = null;
      }
    }
  }
}

function helperHat(helper) {
  return helperHats[helper.number % helperHats.length];
}

function drawHelpers() {
  for (const helper of helpers) {
    if (sectionFloor(helper.section) === player.floor) drawElf(helper, "#2e7d9e", helperHat(helper));
  }
}

// ===== THE HELPERS PANEL: pick where each helper works =====
const elvesPanel = document.getElementById("elvesPanel");

function toggleElvesPanel() {
  elvesPanel.hidden = !elvesPanel.hidden;
  if (!elvesPanel.hidden) fillElvesPanel();
}

// Make one row for each helper, with a button for each section.
function fillElvesPanel() {
  const list = document.getElementById("elvesList");
  list.innerHTML = "";
  if (helpers.length === 0) list.textContent = "No helpers yet. Buy one with the " + helperEmoji + " Helper button!";
  helpers.forEach((helper, i) => {
    const row = document.createElement("div");
    row.className = "elfRow";
    const name = document.createElement("span");
    name.className = "elfName";
    name.innerHTML = `<span class="hatDot" style="background:${helperHat(helper)}"></span> Helper ${i + 1}`;
    row.appendChild(name);
    counters.forEach((counter) => {
      const pick = document.createElement("button");
      // Each button shows what the shop sells, and its floor number (or its building).
      pick.innerHTML = cookieKinds[counter.cookie].emoji + "<sub>" + placeLabel(counter.floor) + "</sub>";
      pick.title = cookieKinds[counter.cookie].name + ", " + floorName(counter.floor);
      if (helper.section === counter.section) pick.className = "picked";
      pick.addEventListener("click", () => {
        // In a friend's bakery, ask their computer to move the helper.
        if (online.mode === "guest") online.sendCommand({ k: "assign", i, s: counter.section });
        else assignHelper(helper, counter.section);
        fillElvesPanel(); // redraw, so the picked button lights up
      });
      row.appendChild(pick);
    });
    list.appendChild(row);
  });
}

document.getElementById("elvesButton").addEventListener("click", (event) => {
  toggleElvesPanel();
  event.target.blur();
});
document.getElementById("closeElves").addEventListener("click", () => { elvesPanel.hidden = true; });
// The E key opens and closes the panel too.
window.addEventListener("keydown", (event) => {
  if (event.target.tagName === "INPUT") return; // typing a room code
  if (event.key === "e" || event.key === "E") toggleElvesPanel();
});

// A tiny label for where a shop is: a floor number in the bakery, or the building's emoji.
function placeLabel(f) {
  if (floors[f].building !== "bakery") return buildingKinds[floors[f].building].emoji;
  return bakeryFloors().indexOf(f) + 1;
}
