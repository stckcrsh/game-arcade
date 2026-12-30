// ===== DRAWING DOORS AND POWER STONES =====
// Both have a circle on the floor that fills up, and a sign that says what you get.
// These only draw what the host says. They never decide who wins.
// Safe things from a shrine are green and risky ones are orange, and they say so too.
const tagColors = { SAFE: "#8fe36b", RISKY: "#ffb13d" };
const aboutOption = (option) => (option.type === "gate" ? gateLook() : option.pick ? picks[option.pick] : option.boon ? { color: tagColors[boons[option.boon].tag] || "#d99bff", ...boons[option.boon] } : roomKinds[option.type]);
// The gate in town shows where the host wants to go.
function gateLook() {
  const { name, icon } = dungeons[session.dungeon], level = difficulties[session.difficulty];
  return { ...roomKinds.gate, name, icon, about: `${level.icon} ${level.name}. ${session.seats.length > 1 ? "Everybody stands here to go!" : "Stand here to go!"}` };
}
const isStone = (option) => !!(option.boon || option.pick);
const optionNear = (view, more = 0) => (view.choice && view.me && !view.me.down ? view.choice.options.find((o) => farApart(o, view.me) < tune.choice.reach + more) : null);

// One circle that fills from the middle. Doors, powers and the stones to light all use it.
function drawCircle(c, spot, color, { busy, won = false, faded = false }, time) {
  const r = tune.choice.reach;
  c.save();
  c.translate(spot.x, spot.y);
  if (faded) c.globalAlpha = 0.25;
  c.fillStyle = color + (busy ? "55" : "2b"); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  c.fillStyle = color + "88"; c.beginPath(); c.arc(0, 0, r * spot.progress, 0, 7); c.fill();
  c.setLineDash([18, 12]); c.lineDashOffset = -time * (busy ? 90 : 25);
  c.beginPath(); c.arc(0, 0, r - 3, 0, 7); c.strokeStyle = ink; c.lineWidth = busy ? 11 : 9; c.stroke(); // a dark edge, so it shows on bright floors
  c.strokeStyle = busy ? "#ffffff" : color; c.lineWidth = busy ? 6 : 4; c.stroke(); c.setLineDash([]);
  if (won) { c.strokeStyle = "#fff"; c.lineWidth = 8; c.beginPath(); c.arc(0, 0, r + 8 + Math.sin(time * 20) * 6, 0, 7); c.stroke(); }
  c.restore();
}
function drawChoiceFloor(c, view, time) { // the circles, under everybody's feet
  const { choice } = view, mine = optionNear(view);
  choice.options.forEach((option, i) => drawCircle(c, option, aboutOption(option).color, { busy: option.inside > 0 || option === mine, won: choice.winner === i, faded: choice.winner >= 0 && choice.winner !== i }, time));
}
// The stones in a "Light the stones!" room. A lit one gets a different color AND a different picture.
const stoneLook = (stone) => (stone.progress >= 1 ? { color: "#ffe14a", icon: "⭐" } : { color: "#5ecbff", icon: "🔮" });
const stonesToLight = (view) => (view.phase === "fight" ? view.objective.stones : []);
function drawStoneBar(c, stone) { // under the circle, because the message bar covers the top on phones
  if (stone.progress >= 1) return;
  const wide = 96, x = stone.x - wide / 2, y = stone.y + tune.choice.reach + 5;
  c.fillStyle = ink; roundBox(c, x, y, wide, 17, 8); c.fill();
  if (stone.progress > 0.02) { c.fillStyle = stone.progress > 0.75 ? "#fff3a0" : "#5ecbff"; roundBox(c, x + 3, y + 3, (wide - 6) * stone.progress, 11, 5); c.fill(); }
}
function drawDoor(c, option, time, lit) {
  const { color, icon } = aboutOption(option), { x } = option;
  c.save();
  c.translate(x, 0);
  const light = c.createRadialGradient(0, -30, 10, 0, -10, 150);
  light.addColorStop(0, color + "88"); light.addColorStop(1, color + "00");
  c.fillStyle = light; c.fillRect(-150, -90, 300, 220);
  c.lineWidth = 4; c.strokeStyle = ink;
  if (lit) ["#ff5f7e", "#ffa04d", "#ffe14a", "#7fe07a", "#5ecbff"].forEach((band, i) => { const out = 25 - i * 5; c.fillStyle = band; roundBox(c, -49 - out, -92 - out, 98 + out * 2, 96 + out, [46 + out, 46 + out, 0, 0]); c.fill(); }); // a rainbow when somebody is close
  c.fillStyle = "#ffd06a"; roundBox(c, -49, -92, 98, 96, [46, 46, 6, 6]); c.fill(); c.stroke();
  c.fillStyle = lit ? color : shade(color, -0.18); roundBox(c, -37, -80, 74, 84, [36, 36, 3, 3]); c.fill(); c.stroke();
  c.font = `${44 + (lit ? Math.sin(time * 8) * 3 : 0)}px ${letters}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fff"; c.fillText(icon, 0, -34);
  c.restore();
}
function drawStone(c, option, { color, icon }, time, lit) {
  const y = -52, float = Math.sin(time * 3 + option.x) * 4;
  c.save();
  c.translate(option.x, option.y);
  c.save(); c.translate(0, y + 6); shadow(c, 34); c.restore();
  c.lineWidth = 3; c.strokeStyle = ink;
  c.fillStyle = "#9d88ec"; roundBox(c, -26, y - 34, 52, 40, 6); c.fill(); c.stroke();
  c.fillStyle = "#cbbdff"; c.beginPath(); c.ellipse(0, y - 34, 31, 12, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = color + (lit ? "aa" : "55"); c.beginPath(); c.arc(0, y - 66 + float, 31, 0, 7); c.fill();
  c.font = `38px ${letters}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fff"; c.fillText(icon, 0, y - 65 + float);
  c.restore();
}
// The crystal we guard. It gets cracks when it's hurt, and it's gone when it breaks.
const crystalToGuard = (view) => (view.objective.crystal && view.objective.crystal.hp > 0 ? [view.objective.crystal] : []);
function drawCrystal(c, crystal, time, flash = 0) {
  const { hp } = crystal, wobble = flash > 0 ? Math.sin(time * 70) * 4 * flash : 0;
  c.save();
  c.translate(crystal.x + wobble, crystal.y);
  shadow(c, 36);
  c.lineWidth = 3; c.strokeStyle = ink;
  c.fillStyle = "#9d88ec"; roundBox(c, -28, -14, 56, 20, 6); c.fill(); c.stroke();
  c.fillStyle = `rgba(120,240,255,${0.22 + Math.sin(time * 3) * 0.08})`; c.beginPath(); c.arc(0, -52, 50, 0, 7); c.fill();
  const light = flash > 0.3 ? "#ffffff" : hp > 0.35 ? "#7ff0ff" : "#ffb3d1", dark = hp > 0.35 ? "#36b6e8" : "#ff6f9f"; // it blushes when it's nearly broken
  path(c, [[0, -98], [25, -68], [18, -18], [-18, -18], [-25, -68]], dark, 4);
  path(c, [[0, -98], [8, -66], [5, -18], [-18, -18], [-25, -68]], light, 0);
  path(c, [[-6, -84], [-16, -67], [-12, -48], [-7, -66]], "#ffffff", 0);
  c.strokeStyle = ink; c.lineWidth = 3;
  if (hp < 0.7) { path(c, [[24, -66], [10, -58], [14, -46], [4, -38]], null, 0, false); c.stroke(); }
  if (hp < 0.35) { path(c, [[-22, -56], [-10, -50], [-14, -36], [-2, -28]], null, 0, false); c.stroke(); }
  c.restore();
}
function linesOf(c, text, wide) { // break words into lines that fit
  const lines = [""];
  for (const word of text.split(" ")) {
    const longer = (lines[lines.length - 1] + " " + word).trim();
    if (c.measureText(longer).width <= wide) lines[lines.length - 1] = longer; else lines.push(word);
  }
  return lines;
}
// The job that goes with a door. The boss's door needs no job on it.
const jobOf = (option) => (option.objective && !["boss", "gate"].includes(option.type) ? objectives[option.objective] : null);
// The sign: a name, what you get, the job to do, a bar, and how many heroes are standing there.
function drawSign(c, view, option, i) {
  const { choice } = view, { name, about, color, tag, cost } = aboutOption(option), wide = 194, job = jobOf(option), lost = choice.winner >= 0 && choice.winner !== i;
  c.save();
  if (lost) c.globalAlpha = 0.25;
  c.textAlign = "center"; c.textBaseline = "alphabetic";
  c.font = `700 15px ${letters}`;
  const lines = linesOf(c, about, wide - 16), bad = cost ? linesOf(c, cost, wide - 30) : [], jobY = 34 + lines.length * 17, badTall = bad.length ? bad.length * 17 + 9 : 0;
  const tall = 56 + lines.length * 17 + (job ? 25 : 0) + badTall, bottom = isStone(option) ? option.y - 158 : -100, top = bottom - tall;
  c.translate(option.x, top);
  c.fillStyle = "rgba(74,44,150,.95)"; roundBox(c, -wide / 2, 0, wide, tall, 13); c.fill();
  c.strokeStyle = option.inside ? "#fff" : color; c.lineWidth = 3; c.stroke();
  c.fillStyle = "#ffffff"; lines.forEach((line, n) => c.fillText(line, 0, 42 + n * 17));
  if (job) { // on its own stripe, so the prize and the job don't look like one thing
    c.fillStyle = option.objective === "clear" ? "rgba(255,255,255,.14)" : "#ffe14a"; roundBox(c, -wide / 2 + 9, jobY, wide - 18, 21, 8); c.fill();
    c.font = `900 15px ${letters}`; c.fillStyle = option.objective === "clear" ? "#fff" : "#2c1660"; c.fillText(`${job.icon} ${job.name}`, 0, jobY + 16);
  }
  if (bad.length) { // the bad part has its own box, so nobody misses it
    c.fillStyle = "#ffb13d"; roundBox(c, -wide / 2 + 9, jobY - 1, wide - 18, badTall - 3, 8); c.fill();
    c.font = `700 15px ${letters}`; c.fillStyle = "#2c1660"; bad.forEach((line, n) => c.fillText(line, 0, jobY + 14 + n * 17));
  }
  if (tag) { // a little flag on top of the sign
    c.font = `900 14px ${letters}`;
    const flag = c.measureText(tag).width + 20;
    c.fillStyle = color; roundBox(c, -flag / 2, -14, flag, 20, 8); c.fill(); c.strokeStyle = ink; c.lineWidth = 2; c.stroke();
    c.fillStyle = "#2c1660"; c.fillText(tag, 0, 1);
  }
  let size = 20; // long names get smaller letters
  do c.font = `900 ${size}px ${letters}`; while (c.measureText(name).width > wide - 14 && --size > 12);
  c.fillStyle = color; c.fillText(name, 0, tag ? 25 : 22);
  const barY = tall - 21, barWide = wide - 66;
  c.fillStyle = "#2c1660"; roundBox(c, -wide / 2 + 9, barY, barWide, 13, 6); c.fill();
  if (option.progress > 0.01) { c.fillStyle = option.progress > 0.75 ? "#fff3a0" : color; roundBox(c, -wide / 2 + 11, barY + 2, (barWide - 4) * option.progress, 9, 4); c.fill(); }
  c.font = `900 17px ${letters}`; c.fillStyle = option.inside ? "#fff" : "#e2d8ff"; c.fillText(`${option.inside}/${choice.need}`, wide / 2 - 28, barY + 13);
  c.restore();
}
