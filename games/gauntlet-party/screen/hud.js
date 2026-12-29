// ===== THE HUD: health cards, cooldowns and messages on top of the game =====
// We only touch the page when something changed, because changing it is slow on phones.
const shown = {};
function put(id, what, value) {
  const key = id + "." + what;
  if (shown[key] === value) return;
  shown[key] = value;
  const thing = $(id);
  if (what === "text") thing.textContent = value;
  else if (what === "html") thing.innerHTML = value;
  else if (what === "hidden") thing.hidden = value;
  else if (what.startsWith("--")) thing.style.setProperty(what, value);
  else thing.classList.toggle(what, value);
}

let bannerLeft = 0;
function showBanner(text, small = "", seconds = 2.2) {
  put("banner", "html", `<b>${text}</b>${small ? `<span>${small}</span>` : ""}`);
  bannerLeft = seconds;
}
const onTouch = window.matchMedia("(pointer: coarse)").matches;

function drawHud(view, seconds) {
  bannerLeft -= seconds;
  put("banner", "show", bannerLeft > 0);
  view.seats.forEach((seat) => {
    const hero = view.heroes.find((h) => h.id === seat.slot), id = "card" + seat.slot;
    if (!hero) return;
    const part = Math.round((hero.hp / hero.maxHp) * 100), state = hero.away ? "📶 Lost signal" : hero.down ? "✚ Needs help!" : `${hero.hp} / ${hero.maxHp}`;
    put(id, "html", `<i>${slotShapes[seat.slot]}</i><div><b>${heroNames[seat.person.name]} <small>Lv ${hero.level}</small></b><div class="bar"><u></u><em></em></div>${seat.slot === view.mySlot ? '<div class="xp"><u></u></div>' : ""}</div>`);
    if (seat.slot === view.mySlot && myHero()) { const h = myHero(), from = xpForLevel(h.level); put(id, "--xp", (h.level >= topLevel ? 100 : Math.round(((h.xp - from) / (xpForLevel(h.level + 1) - from)) * 100)) + "%"); }
    put(id, "--part", part + "%");
    put(id, "friend", seat.slot !== view.mySlot);
    put(id, "low", part <= 30 && !hero.down);
    put(id, "fallen", !!hero.down);
    const label = $(id).querySelector("em");
    if (label.textContent !== state) label.textContent = state;
  });
  for (let slot = 0; slot < mostPlayers; slot++) put("card" + slot, "hidden", !view.heroes.some((h) => h.id === slot));

  put("waitNote", "hidden", !!view.me);
  const { me } = view;
  if (me) {
    const { special } = classes[personAt(view, me.id).cls], wait = me.specialWait;
    put("attackIcon", "--weapon", { guardian: 0, ranger: 2, elementalist: 3 }[personAt(view, me.id).cls]);
    put("specialIcon", "text", special.icon);
    put("specialButton", "waiting", wait > 0);
    put("specialButton", "--left", Math.round(limit(wait / special.cooldown, 0, 1) * 100) + "%");
    put("specialWait", "text", wait > 0 ? String(Math.ceil(wait)) : "");
    const friend = me.canHelp >= 0 ? personAt(view, me.canHelp) : null;
    put("helpButton", "hidden", !friend);
    put("helpWord", "text", friend ? `Help ${heroNames[friend.name]}` : "Help");
    put("fallenNote", "hidden", !me.down);
  }
  const boss = view.foes.find((f) => monsters[f.kind].boss);
  put("bossBar", "hidden", !boss);
  if (boss) { put("bossName", "text", monsters[boss.kind].name); put("bossBar", "--part", Math.round(boss.hp * 100) + "%"); }
  put("goal", "text", goalText(view));
}
// Little notes for treasure, a few at a time
function toast(html, color = "#ffd24a") {
  const note = document.createElement("div");
  note.innerHTML = html;
  note.style.borderColor = color;
  $("toasts").append(note);
  while ($("toasts").children.length > 3) $("toasts").firstChild.remove();
  setTimeout(() => note.remove(), 3800);
}
function goalText(view) {
  if (view.dungeon.yard) { const step = coachSteps[limit(view.coachStep, 0, coachSteps.length - 1)]; return (!onTouch && step.keys) || step.say; }
  if (view.phase === "clear") {
    if (view.chest && !view.chest.open) return "All clear! Open the treasure chest ✨";
    if (!view.door.inside) return "All clear! Go to the glowing door ➜";
    return view.door.inside < view.door.need ? `${view.door.inside} of ${view.door.need} at the door. Leaving in ${Math.max(1, Math.ceil(view.door.count))}...` : "Here we go!";
  }
  if (view.phase !== "fight") return "";
  if (view.heroes.some((h) => h.down && h.id !== view.mySlot && !h.away)) return "✚ A friend needs help!";
  const left = view.foes.length + view.waiting;
  return `${view.room.name}${view.dungeon.rooms.length > 1 ? ` · room ${view.roomIndex + 1} of ${view.dungeon.rooms.length}` : ""}${left ? "" : " ✓"}`;
}
