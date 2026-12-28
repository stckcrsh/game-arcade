// ===== DRAWING GEAR: weapons, relics, shots, zones and warnings =====
// A weapon with no drawing here still works: it shows its emoji instead.
// These are drawn from the hand at (0, 0), pointing right.
const drawWeapon = {
  hammer(pen) {
    pen.fillStyle = "#8a5a33"; pen.fillRect(-10, -3, 44, 6);
    pen.fillStyle = "#5d678c"; pen.beginPath(); pen.roundRect(24, -17, 24, 34, 5); pen.fill();
    pen.fillStyle = "#98a3cb"; pen.beginPath(); pen.roundRect(24, -17, 24, 12, 5); pen.fill();
  },
  daggers(pen) {
    shape(pen, [[4, -5], [28, 0], [4, 5]], "#e8edff");
    pen.fillStyle = "#c2912a"; pen.fillRect(1, -7, 4, 14);
  },
  shield(pen) {
    shape(pen, [[-17, -20], [17, -20], [17, 4], [0, 20], [-17, 4]], "#2767b5");
    shape(pen, [[-12, -15], [12, -15], [12, 2], [0, 13], [-12, 2]], "#7cc7ff");
    oval(pen, 0, -3, 5, 5, "#ffd23f");
  },
  staff(pen, time) {
    pen.fillStyle = "#7a5638"; pen.fillRect(-2.5, -34, 5, 58);
    oval(pen, 0, -38, 11 + Math.sin(time * 6), 11, "rgba(124,231,255,.4)"); oval(pen, 0, -38, 7, 7, "#7ce7ff");
  },
  gauntlet(pen) {
    oval(pen, 2, 0, 16, 14, "#c2612a"); oval(pen, 3, -3, 10, 7, "#ff9a5a");
    for (const y of [-8, 0, 8]) shape(pen, [[12, y - 4], [25, y], [12, y + 4]], "#dfe5ff");
  },
};
const heldUpright = ["shield", "staff"]; // these don't turn with your arm
const heldInBothHands = ["daggers"];

function drawWeaponOrIcon(pen, id, time) {
  if (drawWeapon[id]) { drawWeapon[id](pen, time); return; }
  pen.font = "28px sans-serif"; pen.textAlign = "center"; pen.fillStyle = "#fff"; pen.fillText(gearInfo(id).icon, 8, 10);
}
// hands: where the two hands are. The weapon goes in the right one.
function drawHeldWeapon(pen, f, hands, time) {
  if (!f.weapon || f.weapon === emptySlot.weapon) return;
  const aim = Math.atan2(Math.sin(f.face) * 0.6, Math.cos(f.face)), upright = heldUpright.includes(f.weapon);
  const left = Math.cos(f.face) < 0;
  const swing = f.windup > 0 || f.hold > chargeRules.tapSeconds ? -1.2 : f.swing > 0 ? 0.6 : !f.casting && f.recover > 0 ? 1.1 : -0.35; // pulled back, swung through, hanging down, or resting
  for (const [x, y] of heldInBothHands.includes(f.weapon) ? hands : [hands[1]]) {
    pen.save();
    pen.translate(x, y);
    if (upright) pen.rotate(f.windup > 0 ? (left ? 0.35 : -0.35) : 0);
    else { pen.rotate(aim); if (left) pen.scale(1, -1); pen.rotate(swing); }
    drawWeaponOrIcon(pen, f.weapon, time);
    pen.restore();
  }
}
function drawWeaponOnBack(pen, f, time) {
  if (!f.weapon || f.weapon === emptySlot.weapon) return;
  pen.save(); pen.translate(-14, -20); pen.rotate(-0.8); pen.scale(0.9, 0.9);
  drawWeaponOrIcon(pen, f.weapon, time);
  pen.restore();
}

// Gear waiting on the ground floats and glows: gold for weapons, green for relics.
function drawGroundGear(pen, id, time) {
  const weapon = gearSlot(id) === "weapon", up = -24 + Math.sin(time * 3) * 3;
  oval(pen, 0, up, 27, 27, weapon ? "rgba(255,210,63,.35)" : "rgba(111,224,165,.4)");
  oval(pen, 0, up, 22, 22, "rgba(27,31,59,.72)");
  if (weapon && drawWeapon[id]) {
    pen.save(); pen.translate(id === "shield" || id === "staff" ? 0 : -9, up + (id === "staff" ? 5 : 0)); pen.scale(0.72, 0.72);
    if (!heldUpright.includes(id)) pen.rotate(-0.6);
    drawWeapon[id](pen, time);
    pen.restore();
  } else { pen.font = "24px sans-serif"; pen.textAlign = "center"; pen.fillStyle = "#fff"; pen.fillText(gearInfo(id).icon, 0, up + 8); }
}

// ----- Warnings: see a move coming, so you can get away -----
// Every move shows where it will land: faint while someone is holding, brighter as it winds up.
function drawWarning(pen, f, view, time) {
  const holding = isCharging(f), move = f.casting ? moveOf(f) : holding ? chargeOf(f) : null;
  if (!move || f.swing > 0 && move.aim.shape !== "circle") return;
  const ready = holding ? 0.2 + 0.5 * Math.min(1, f.hold / move.hold) : f.windup > 0 ? 1 - f.windup / move.windup : 1;
  const big = f.casting !== "hit" || move.windup >= 0.25, x = f.x, y = f.y * tilt;
  const color = (strength) => (big ? `rgba(255,93,93,${strength})` : `rgba(255,255,255,${strength})`); // quick hits are white, big moves red
  const ring = (cx, cy, size) => {
    pen.lineWidth = f.swing > 0 ? 9 : 4;
    pen.strokeStyle = f.swing > 0 ? "#fff" : "#ff5d5d";
    pen.beginPath(); pen.ellipse(cx, cy, size, size * tilt, 0, 0, Math.PI * 2); pen.stroke();
    oval(pen, cx, cy, size * ready, size * ready * tilt, "rgba(255,93,93,.25)");
  };
  const onGround = (draw) => { pen.save(); pen.translate(x, y); pen.scale(1, tilt); pen.rotate(f.face); draw(); pen.restore(); };
  if (move.aim.shape === "circle") ring(x, y, move.aim.reach * punchReach);
  if (move.aim.shape === "cone") onGround(() => {
    pen.fillStyle = color(0.15 + ready * 0.3);
    // It reaches people's edges, so draw it to there and not to their middles.
    pen.beginPath(); pen.moveTo(0, 0); pen.arc(0, 0, move.aim.reach * punchReach - movement.radius, -move.aim.angle, move.aim.angle); pen.fill();
  });
  if (holding && move.guard) onGround(() => { // which way a brace is blocking
    pen.lineCap = "round";
    for (const [wide, tint] of [[15, "#1b1f3b"], [9, "#bfe6ff"]]) {
      pen.strokeStyle = tint; pen.lineWidth = wide;
      pen.beginPath(); pen.arc(0, 0, f.radius + 22, -move.guard.angle, move.guard.angle); pen.stroke();
    }
  });
  if (move.aim.shape === "target") drawAim(pen, f, move, view, time);
  for (const effect of move.effects) {
    if (effect.do === "zoom") onGround(() => {
      const far = effect.reach * punchReach;
      shape(pen, [[20, -12], [far - 22, -12], [far - 22, -26], [far, 0], [far - 22, 26], [far - 22, 12], [20, 12]], "rgba(255,93,93,.45)");
    });
    if (effect.do === "shoot" && f.casting !== "hit") onGround(() => { pen.fillStyle = color(0.15 + ready * 0.3); pen.fillRect(20, -effect.size, effect.reach * punchReach - 20, effect.size * 2); });
    if (effect.do === "shoot" && f.casting === "hit") onGround(() => { pen.fillStyle = color(0.2 + ready * 0.4); pen.fillRect(30, -3, 50 + ready * 40, 6); });
    if (effect.do === "zone" && !effect.follows) ring(x + Math.cos(f.face) * effect.ahead * punchReach, y + Math.sin(f.face) * effect.ahead * punchReach * tilt, effect.reach * punchReach);
  }
}
// A dotted line to who (or what) it's aiming at, and a spot where a Shadow Step would land
function drawAim(pen, f, move, view, time) {
  const target = view.fighters.find((o) => o.id === f.aimAt) || view.items.find((i) => i.id === f.aimAt);
  pen.save();
  pen.strokeStyle = target ? "#ff5d5d" : "rgba(255,255,255,.5)"; pen.lineWidth = 5; pen.setLineDash([12, 10]); pen.lineDashOffset = -time * 60;
  const x = target ? target.x : f.x + Math.cos(f.face) * 90, y = target ? target.y : f.y + Math.sin(f.face) * 90;
  pen.beginPath(); pen.moveTo(f.x, f.y * tilt); pen.lineTo(x, y * tilt); pen.stroke();
  if (target) { pen.beginPath(); pen.ellipse(x, y * tilt, 40, 40 * tilt, 0, 0, Math.PI * 2); pen.stroke(); }
  const step = move.effects.find((e) => e.do === "step");
  if (target && step) {
    const far = target.radius + f.radius + step.gap;
    oval(pen, x - Math.cos(target.face) * far, (y - Math.sin(target.face) * far) * tilt, f.radius, f.radius * tilt, "rgba(60,40,110,.45)");
  }
  pen.restore();
}
// Everybody can see somebody charging: a ring over their head that turns green when it's full.
function drawChargeRing(pen, f, time) {
  const move = chargeOf(f), part = Math.min(1, f.hold / move.hold), full = part >= 1;
  pen.save();
  pen.translate(0, -112);
  oval(pen, 0, 0, 23, 23, "#1b1f3b"); oval(pen, 0, 0, 16, 16, "#f4f6ff"); // light, so dark emoji show up
  pen.strokeStyle = full ? "#6fe0a5" : "#ffd23f"; pen.lineWidth = full ? 6 + Math.sin(time * 20) * 1.5 : 5;
  pen.beginPath(); pen.arc(0, 0, 19, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * part); pen.stroke();
  pen.font = "19px sans-serif"; pen.textAlign = "center"; pen.fillStyle = "#fff"; pen.fillText(move.icon, 0, 7);
  pen.restore();
}

// ----- Zones and shots -----
const drawZoneLook = {
  wind(pen, size, time) {
    oval(pen, 0, 0, size, size * tilt, "rgba(124,231,255,.22)");
    pen.strokeStyle = "rgba(255,255,255,.85)"; pen.lineWidth = 6; pen.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const wide = size * (0.3 + i * 0.22), turn = time * (9 - i * 1.4) + i * 1.7;
      pen.beginPath(); pen.ellipse(0, -i * 9, wide, wide * tilt * 0.8, 0, turn, turn + 2.4); pen.stroke();
    }
  },
  rune(pen, size, time, zone) {
    const armed = zone.effect.seconds - zone.left > zone.effect.arm;
    oval(pen, 0, 0, size, size * tilt, armed ? "rgba(124,231,255,.3)" : "rgba(255,255,255,.15)");
    pen.strokeStyle = armed ? "#7ce7ff" : "rgba(255,255,255,.6)"; pen.lineWidth = 5; pen.setLineDash([14, 8]); pen.lineDashOffset = -time * 40;
    pen.beginPath(); pen.ellipse(0, 0, size, size * tilt, 0, 0, Math.PI * 2); pen.stroke(); pen.setLineDash([]);
    pen.font = "28px sans-serif"; pen.textAlign = "center"; pen.fillStyle = "#fff"; pen.fillText("🌀", 0, 10);
  },
  dome(pen, size, time) {
    oval(pen, 0, 0, size, size * tilt, "rgba(124,199,255,.2)");
    pen.strokeStyle = `rgba(190,230,255,${0.75 + Math.sin(time * 8) * 0.2})`; pen.lineWidth = 6;
    pen.beginPath(); pen.ellipse(0, 0, size, size * tilt, 0, 0, Math.PI * 2); pen.stroke();
  },
};
function drawZone(pen, zone, view, time) {
  const owner = zone.follows && view.fighters.find((f) => f.id === zone.follows);
  const { x, y } = owner || zone;
  pen.save();
  pen.translate(x, y * tilt);
  pen.globalAlpha = Math.min(1, zone.left * 4); // fades out at the end
  (drawZoneLook[zone.effect.look] || drawZoneLook.dome)(pen, zone.effect.reach * punchReach, time, zone);
  pen.restore();
}
function drawShot(pen, shot, view, time) {
  const y = shot.y * tilt - 24;
  if (shot.look === "claw") {
    const owner = view.fighters.find((f) => f.id === shot.owner);
    if (owner) {
      pen.strokeStyle = "#5d678c"; pen.lineWidth = 4;
      pen.beginPath(); pen.moveTo(owner.x, owner.y * tilt - 24); pen.lineTo(shot.x, y); pen.stroke();
    }
  }
  pen.save();
  pen.translate(shot.x, y);
  if (shot.look === "quake") { // spikes popping out of the ground
    pen.translate(0, 24);
    oval(pen, 0, 0, 34, 20, "rgba(90,60,30,.5)");
    for (const [x, tall] of [[-22, 20], [-8, 34], [8, 30], [22, 18]]) shape(pen, [[x - 9, 4], [x, -tall - Math.sin(time * 40 + x) * 5], [x + 9, 4]], "#a5713f");
  } else if (shot.look === "claw") {
    pen.rotate(Math.atan2(Math.sin(shot.face) * tilt, Math.cos(shot.face)));
    oval(pen, 0, 0, 11, 11, "#ff9a5a");
    for (const s of [-1, 1]) shape(pen, [[4, s * 4], [22, s * 11], [14, s * 1]], "#dfe5ff");
  } else {
    oval(pen, 0, 0, 20, 18, "rgba(124,231,255,.45)"); oval(pen, 0, 0, 11, 10, "#eafcff");
    pen.strokeStyle = "#fff"; pen.lineWidth = 4; pen.lineCap = "round";
    pen.beginPath(); pen.arc(0, 0, 16, time * 14, time * 14 + 3.4); pen.stroke();
  }
  pen.restore();
}
