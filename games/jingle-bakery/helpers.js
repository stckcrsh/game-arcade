// ===== HELPER ELVES: they carry cookies from ovens to the counter for you =====
const helperSpeed = 3; // helpers walk slower than you
const helperHats = ["#3bb4ff", "#ffd23b", "#b84bff", "#ff7f27", "#ff4fa3", "#ffffff", "#00e5c0", "#8b5a2b"]; // a different hat for each
const helpers = [];

function addHelper() {
  helpers.push({
    x: 0, z: -1.5, facing: 0, walkTime: 0, // start in the middle of the first section
    carrying: [],  // same as yours, but helpers only carry one cookie
    oven: null,    // the oven this helper is going to
    number: helpers.length,
  });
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

// Pick an oven nobody else is going to: one with a cookie ready, or else the one that is nearly done.
function pickOven(helper) {
  let best = null;
  for (const oven of ovens) {
    if (oven.claimedBy && oven.claimedBy !== helper) continue;
    const score = oven.readyCookie !== null ? 100 : oven.bakeTimer;
    if (!best || score > best.score) best = { oven, score };
  }
  return best ? best.oven : null;
}

function closestCounter(helper) {
  let best = counters[0];
  for (const counter of counters) {
    if (distance(helper, counter) < distance(helper, best)) best = counter;
  }
  return best;
}

function updateHelpers(seconds) {
  for (const helper of helpers) {
    if (helper.carrying.length > 0) {
      // Holding a cookie: take it behind the closest counter and wait for a customer.
      // Each helper has its own spot so they don't squish together.
      const counter = closestCounter(helper);
      const spotX = counter.x - 1 + (helper.number % 3);
      if (walkTo(helper, spotX, counter.z - 1.9, seconds)) {
        helper.facing = 0; // look at the customers
        if (serveCustomer(counter, helper.carrying[0])) helper.carrying.pop();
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

function drawHelpers() {
  for (const helper of helpers) {
    drawElf(helper, "#2e7d9e", helperHats[helper.number % helperHats.length]);
  }
}
