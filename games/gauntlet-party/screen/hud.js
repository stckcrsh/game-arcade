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

// The party's powers. Tap the row of icons to read what they do.
let readingBoons = false;
function drawBoons(view) {
  put("boonRow", "hidden", !view.boons.length);
  put("boonRow", "text", view.boons.map((id) => boons[id].icon).join(" "));
  put("boonList", "hidden", !readingBoons || !view.boons.length);
  put("boonList", "html", `<b>Our powers for this adventure</b>${view.boons.map((id) => `<p>${boons[id].icon} <b>${boons[id].name}</b> ${boons[id].about}${boons[id].cost ? ` <i>But: ${boons[id].cost}</i>` : ""}</p>`).join("")}`);
}

// Our bonus goal, like "🎁 1/2". Tap it to read what to do.
const contractWords = ({ id }) => `${contracts[id].icon} <b>${contracts[id].name}</b><br>${contracts[id].about}`;
function drawContract({ contract }) {
  put("contractBadge", "hidden", !contract);
  put("playing", "withGoal", !!contract); // makes room for the badge
  if (!contract) return;
  put("contractBadge", "text", `${contracts[contract.id].icon} ${contractDone(contract) ? "✓" : `${contract.count}/${contracts[contract.id].need}`}`);
  put("contractBadge", "done", contractDone(contract));
}

let bannerLeft = 0;
function showBanner(text, small = "", seconds = 2.2) {
  put("banner", "html", `<b>${text}</b>${small ? `<span>${small}</span>` : ""}`);
  bannerLeft = seconds;
}
// Talent points you haven't spent yet. Guided heroes never have any.
const spareTalents = () => { const h = myHero(); return h && !h.guided ? freePoints(h) : 0; };
const onTouch = window.matchMedia("(pointer: coarse)").matches;

function drawHud(view, seconds) {
  bannerLeft -= seconds;
  put("banner", "show", bannerLeft > 0);
  put("playing", "talking", bannerLeft > 0); // hides the "turn your phone" hint behind big messages
  view.seats.forEach((seat) => {
    const hero = view.heroes.find((h) => h.id === seat.slot), id = "card" + seat.slot;
    if (!hero) return;
    const part = Math.round((hero.hp / hero.maxHp) * 100), state = hero.away ? "📶 Lost signal" : hero.down ? "✚ Needs help!" : `${hero.hp} / ${hero.maxHp}`;
    put(id, "html", `<i>${slotShapes[seat.slot]}</i><div><b>${heroNames[seat.person.name]} <small>Lv ${hero.level}${seat.slot === view.mySlot && spareTalents() ? ` <i class="spare">★${spareTalents()}</i>` : ""}</small></b><div class="bar"><u></u><s></s><em></em></div>${seat.slot === view.mySlot ? '<div class="xp"><u></u></div>' : ""}</div>`);
    if (seat.slot === view.mySlot && myHero()) { const h = myHero(), from = xpForLevel(h.level); put(id, "--xp", (h.level >= topLevel || h.level > hero.level ? 100 : Math.round(((h.xp - from) / (xpForLevel(h.level + 1) - from)) * 100)) + "%"); }
    put(id, "--part", part + "%");
    put(id, "--shield", Math.min(100, Math.round((hero.shield / hero.maxHp) * 100)) + "%");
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
    const spec = specIdOf(personAt(view, me.id)), special = spec ? specs[spec].special : { cooldown: 1 }, wait = me.specialWait, ready = !!spec && wait <= 0 && !me.down && view.phase === "fight";
    freshSpecial = Math.max(0, freshSpecial - seconds);
    tellLevelNews(view);
    put("attackIcon", "--weapon", heldWeapon(personAt(view, me.id)).cell);
    put("specialIcon", "--icon", iconOf(spec || "lock") % iconsWide);
    put("specialIcon", "--row", Math.floor(iconOf(spec || "lock") / iconsWide));
    put("specialButton", "locked", !spec); // level 1: the button is there, so nothing moves later, but it's asleep
    put("specialButton", "ready", ready);
    put("specialButton", "fresh", freshSpecial > 0);
    put("specialWord", "text", !spec ? `Level ${tune.talents.special}` : ready ? "Ready!" : "");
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
  put("playing", "town", inTown(view));
  put("townPoints", "hidden", !spareTalents());
  put("townPoints", "text", String(spareTalents()));
  put("townCode", "text", session.transport ? `Code ${session.code}` : "📡 Invite");
  drawShop(view);
  drawClock(view);
  put("playing", "choosing", !!view.choice); // hides things that would cover the signs
  drawBoons(view);
  drawContract(view);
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
// The big bar under the message: the clock in "Hold on!" rooms, or how the crystal is doing.
// It turns gold for the last ten seconds, and red when the crystal is nearly broken.
function drawClock(view) {
  const { left, total } = view.objective, fighting = view.phase === "fight", [crystal] = crystalToGuard(view), ticking = total > 0;
  put("clock", "hidden", !fighting || !(ticking || crystal));
  if (!fighting || !(ticking || crystal)) return;
  put("clockLeft", "text", crystal ? "💎" : String(Math.ceil(left)));
  put("clock", "--part", Math.round((crystal ? crystal.hp : left / total) * 100) + "%");
  put("clock", "nearly", ticking && left <= 10);
  put("clock", "breaking", !!crystal && crystal.hp <= 0.35);
}
function townText(view) {
  const { choice, me } = view, gate = choice && choice.options[0], friends = view.seats.length > 1;
  if (!choice || choice.winner >= 0) return "🗺️ Opening the map!";
  const host = view.heroes.find((h) => h.id === 0);
  if (!session.isHost && host && host.busy && farApart(host, gate) < tune.choice.reach) return "👑 The host is looking at the map.";
  if (gate.inside && gate.inside < choice.need) return `🌍 At the gate: ${gate.inside} of ${choice.need}. Everybody has to be here!`;
  if (gate.inside && !gate.progress) return session.isHost ? "Tap 🗺️ to open the map again." : "👑 The host can open the map now.";
  if (gate.inside) return "🌍 Stay here to open the map...";
  if (me && inYard(view, me)) return "🎯 Practice! The circle shows how far you reach.";
  return friends ? "🌍 Go to the gate together to pick a place." : "🌍 Walk to the gate to pick an adventure.";
}
function goalText(view) {
  if (view.dungeon.yard) { const step = coachSteps[limit(view.coachStep, 0, coachSteps.length - 1)]; return (!onTouch && step.keys) || step.say; }
  if (inTown(view)) return townText(view);
  if (view.phase === "clear") {
    const { choice, event } = view;
    if (event && event.state === "wobble") return "What's inside?";
    if (event && event.state === "teeth") return "😬 It's a Mimic! Step back!";
    if (choice && choice.winner >= 0) return `${aboutOption(choice.options[choice.winner]).icon} ${aboutOption(choice.options[choice.winner]).name} it is!`;
    const leaving = event && choice && choice.kind === "room", ready = leaving ? choice.options.reduce((sum, o) => sum + o.inside, 0) : 0;
    if (leaving && ready && ready < choice.need) return `🚪 Everybody has to stand at a door: ${ready} of ${choice.need}`;
    const near = optionNear(view, 40);
    if (near) { const job = jobOf(near); return `${aboutOption(near).icon} ${aboutOption(near).name}: ${(job && job.about) || aboutOption(near).about}`; }
    if (leaving && view.me && offerNear(view)) return `🛒 You have ${myHero().coins} coins`;
    if (view.heroes.some((h) => h.down && h.id !== view.mySlot && !h.away)) return "✚ A friend needs help!";
    if (view.chest && !view.chest.open) return "All clear! Open the treasure chest ✨";
    if (!choice) return "All clear!";
    const together = choice.need > 1 ? " Together is faster!" : "";
    if (choice.kind === "boon") return (event ? "Stand by the one you want." : "Stand by the power you want.") + together;
    if (leaving) return view.type === "merchant" ? "🛒 Look around! Then everybody goes to a door." : `Everybody stands at a door to go on.`;
    return (choice.options.length > 1 ? "Stand by the door you want." : "Stand by the boss's door.") + together;
  }
  if (view.phase !== "fight") return "";
  if (view.heroes.some((h) => h.down && h.id !== view.mySlot && !h.away)) return "✚ A friend needs help!";
  const { kind, wave, waves, stones } = view.objective, left = view.foes.length + view.waiting;
  if (kind === "ritual") return `${objectives[kind].icon} ${objectives[kind].name} ${stones.filter((s) => s.progress >= 1).length} of ${stones.length}`;
  if (kind === "crystal") return crystalToGuard(view).length ? `${objectives[kind].icon} ${objectives[kind].name}` : `${objectives.clear.icon} Beat the last ones for your treasure!`;
  if (kind === "survival") return `${objectives[kind].icon} ${objectives[kind].name} Wave ${Math.max(1, wave)} of ${waves}`;
  return `${view.dungeon.steps ? roomKinds[view.type].icon + " " : ""}${view.room.name}${stepsIn(view.dungeon) > 1 ? ` · room ${view.step + 1} of ${stepsIn(view.dungeon)}` : ""}${left ? "" : " ✓"}`;
}
