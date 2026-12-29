// ===== DRAWING DOORS AND POWER STONES =====
// Both have a circle on the floor that fills up, and a sign that says what you get.
// These only draw what the host says. They never decide who wins.
const aboutOption = (option) => (option.boon ? { color: "#d99bff", ...boons[option.boon] } : roomKinds[option.type]);
const optionNear = (view, more = 0) => (view.choice && view.me && !view.me.down ? view.choice.options.find((o) => farApart(o, view.me) < tune.choice.reach + more) : null);

function drawChoiceFloor(c, view, time) { // the circles, under everybody's feet
  const { choice } = view, mine = optionNear(view);
  choice.options.forEach((option, i) => {
    const { color } = aboutOption(option), r = tune.choice.reach, busy = option.inside > 0 || option === mine, won = choice.winner === i;
    c.save();
    c.translate(option.x, option.y);
    if (choice.winner >= 0 && !won) c.globalAlpha = 0.25;
    c.fillStyle = color + (busy ? "55" : "2b"); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    c.fillStyle = color + "88"; c.beginPath(); c.arc(0, 0, r * option.progress, 0, 7); c.fill(); // fills from the middle
    c.setLineDash([18, 12]); c.lineDashOffset = -time * (busy ? 90 : 25);
    c.beginPath(); c.arc(0, 0, r - 3, 0, 7); c.strokeStyle = ink; c.lineWidth = busy ? 11 : 9; c.stroke(); // a dark edge, so it shows on bright floors
    c.strokeStyle = busy ? "#ffffff" : color; c.lineWidth = busy ? 6 : 4; c.stroke(); c.setLineDash([]);
    if (won) { c.strokeStyle = "#fff"; c.lineWidth = 8; c.beginPath(); c.arc(0, 0, r + 8 + Math.sin(time * 20) * 6, 0, 7); c.stroke(); }
    c.restore();
  });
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
function drawStone(c, option, time, lit) {
  const { color, icon } = aboutOption(option), y = -52, float = Math.sin(time * 3 + option.x) * 4;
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
function linesOf(c, text, wide) { // break words into lines that fit
  const lines = [""];
  for (const word of text.split(" ")) {
    const longer = (lines[lines.length - 1] + " " + word).trim();
    if (c.measureText(longer).width <= wide) lines[lines.length - 1] = longer; else lines.push(word);
  }
  return lines;
}
// The sign: a name, what you get, a bar, and how many heroes are standing there.
function drawSign(c, view, option, i) {
  const { choice } = view, { name, about, color } = aboutOption(option), wide = 194, lost = choice.winner >= 0 && choice.winner !== i;
  c.save();
  if (lost) c.globalAlpha = 0.25;
  c.textAlign = "center"; c.textBaseline = "alphabetic";
  c.font = `700 15px ${letters}`;
  const lines = linesOf(c, about, wide - 16), tall = 56 + lines.length * 17, bottom = option.boon ? option.y - 158 : -100, top = bottom - tall;
  c.translate(option.x, top);
  c.fillStyle = "rgba(74,44,150,.95)"; roundBox(c, -wide / 2, 0, wide, tall, 13); c.fill();
  c.strokeStyle = option.inside ? "#fff" : color; c.lineWidth = 3; c.stroke();
  c.fillStyle = "#ffffff"; lines.forEach((line, n) => c.fillText(line, 0, 42 + n * 17));
  let size = 20; // long names get smaller letters
  do c.font = `900 ${size}px ${letters}`; while (c.measureText(name).width > wide - 14 && --size > 12);
  c.fillStyle = color; c.fillText(name, 0, 22);
  const barY = tall - 21, barWide = wide - 66;
  c.fillStyle = "#2c1660"; roundBox(c, -wide / 2 + 9, barY, barWide, 13, 6); c.fill();
  if (option.progress > 0.01) { c.fillStyle = option.progress > 0.75 ? "#fff3a0" : color; roundBox(c, -wide / 2 + 11, barY + 2, (barWide - 4) * option.progress, 9, 4); c.fill(); }
  c.font = `900 17px ${letters}`; c.fillStyle = option.inside ? "#fff" : "#e2d8ff"; c.fillText(`${option.inside}/${choice.need}`, wide / 2 - 28, barY + 13);
  c.restore();
}
