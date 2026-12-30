// ===== THE HERO SCREEN: your level, your special move and your talents =====
// Three pages in one screen: "hero", "special" (pick one) and "talents". Gear has its own screen, but the same tabs.
// The rules are in engine/progress.js. This file only shows them. Nothing changes for real until useBuild says yes.
let heroPage = "hero", heroFrom = "", trackShown = "", talentOpen = "", specPicked = "";
let draft = null; // { spec, ranks } while you move points around. Only "Use this build" makes it real
const canEdit = () => !session || session.phase === "camp"; // at home or in town, never in a dungeon

const iconSpan = (name, more = "") => `<span class="icon ${more}" style="--icon:${iconOf(name)}"></span>`;
const pill = (words, more = "") => `<span class="pill ${more}">${words}</span>`;
const pointWords = (n) => `${n} talent point${n === 1 ? "" : "s"}`;
const buildOf = (hero) => ({ cls: hero.cls, level: hero.level, spec: draft ? draft.spec : hero.spec, ranks: draft ? draft.ranks : hero.ranks });
const isChanged = (hero) => !!draft && (draft.spec !== hero.spec || talentOrder.some((id) => (draft.ranks[id] || 0) !== (hero.ranks[id] || 0)));

function openHero(page = "hero") {
  heroFrom = nowShowing;
  draft = null;
  showHeroPage(page);
}
function showHeroPage(page) {
  const hero = myHero();
  if (page === "gear") { draft = null; openGear(); return; }
  if (page === "talents" && !hasTalents(hero.cls)) page = "hero";
  heroPage = page; talentOpen = "";
  specPicked = page === "special" ? hero.spec || hero.want : "";
  if (page === "talents") { trackShown = (draft || hero).spec || hero.want; if (!hero.guided && !draft) draft = { spec: hero.spec, ranks: { ...hero.ranks } }; }
  showScreen("heroScreen");
  drawHeroScreen();
}
function closeHero() { draft = null; if (!session) showHome(); else if (heroFrom === "campScreen") showCamp(); else showScreen(""); }

// ----- Tabs, shared with the gear screen -----
function drawHeroTabs(box, now) {
  const hero = myHero(), free = hero.guided || !hasTalents(hero.cls) ? 0 : freePoints(buildOf(hero)), fresh = hero.bag.some((i) => i.fresh && goodItem(i, hero.cls));
  const tabs = [["hero", "Hero", ""], ...(hasTalents(hero.cls) ? [["talents", "Talents", free ? `★${free}` : ""]] : []), ["gear", "Gear", fresh ? "NEW" : ""]];
  box.innerHTML = "";
  for (const [id, words, badge] of tabs) {
    const button = document.createElement("button"), on = id === now || (id === "hero" && now === "special");
    button.className = "tab" + (on ? " chosen" : "");
    button.setAttribute("aria-current", on);
    button.innerHTML = words + (badge ? ` <i>${badge}</i>` : "");
    button.addEventListener("click", () => { if (!on || now === "special") beforeLeaving(() => showHeroPage(id)); });
    box.append(button);
  }
}
// Changed something and not saved it? Ask first, so nobody loses their work by accident.
function beforeLeaving(go) {
  const hero = myHero();
  if (!isChanged(hero)) { go(); return; }
  showSheet("Use your new talents?", "You changed your build, but you're not using it yet.", [
    ["Use this build", "main", () => { applyDraft(); go(); }],
    ["Throw it away", "", () => { draft = null; go(); }],
  ]);
}
function applyDraft() {
  const hero = myHero();
  if (!canEdit() || !useBuild(hero, { guided: false, ...draft })) return false;
  draft = { spec: hero.spec, ranks: { ...hero.ranks } };
  keepBuild(hero, "✅ You're using this build!");
  return true;
}
function keepBuild(hero, words) { saveHero(hero); tellParty(); playTune([659, 880, 1318], 0.07); smallNote(words, 2.4); }

// ----- Drawing -----
function drawHeroScreen() {
  const hero = myHero(), foot = $("heroFoot");
  drawHeroTabs($("heroTabs"), heroPage);
  $("heroTitle").textContent = { hero: "My hero", special: "Pick a special", talents: "Talents" }[heroPage];
  $("heroBody").innerHTML = ""; foot.innerHTML = ""; foot.hidden = true;
  ({ hero: drawHeroPage, special: drawSpecialPage, talents: drawTalentPage })[heroPage](hero, $("heroBody"), foot);
}
function add(box, html, more = "", tag = "div") { const thing = document.createElement(tag); thing.className = more; thing.innerHTML = html; box.append(thing); return thing; }
function addButton(box, words, more, run, off = false) { const button = add(box, words, more, "button"); button.disabled = off; button.addEventListener("click", () => { wakeSpeaker(); playSound(600, 900, 0.07, "triangle", 0.06); run(); }); return button; }

function drawHeroPage(hero, box) {
  const stats = heroStats(personOf(hero), hero.level), from = xpForLevel(hero.level), top = hero.level >= topLevel, need = top ? 1 : xpForLevel(hero.level + 1) - from;
  // Who am I?
  const me = add(box, "", "panel who"), picture = document.createElement("canvas");
  heroPicture(picture, personOf(hero), 92);
  me.append(picture);
  add(me, `<b>${heroNames[hero.name]}</b><span>${classes[hero.cls].icon} ${classes[hero.cls].name} · Level ${hero.level}</span>
    <div class="bar"><u style="width:${top ? 100 : Math.floor(((hero.xp - from) / need) * 100)}%"></u><em>${top ? "Top level!" : `${hero.xp - from} of ${need} XP to level ${hero.level + 1}`}</em></div>
    <small>❤️ ${stats.health} · ⚔️ ${Math.round(stats.attack.damage * stats.damage)} · 👟 ${Math.round(stats.speed)} · 🪙 ${hero.coins}</small>`, "words");
  // My special move
  const mine = specs[hero.spec || hero.want], special = add(box, "<h2>Special move</h2>", "panel"), cooldown = Math.round(mine.special.cooldown * Math.max(1 - tune.talents.mostFaster, stats.cooldown));
  add(special, `${iconSpan(hero.spec || "lock", "huge")}<div class="words"><b>${mine.name}</b><p>${mine.about}</p>${pill(mine.role)}${pill(`⏱ ${cooldown} seconds`)}</div>`, "line" + (hero.spec ? "" : " locked"));
  if (!hero.spec) add(special, `🔒 You get it at level ${tune.talents.special}!${specsFor(hero.cls).length > 1 ? " You can pick a different one first, if you like." : ""}`, "tell", "p");
  if (specsFor(hero.cls).length > 1) addButton(special, hero.spec ? "Change special" : "Look at all three", "plain full", () => showHeroPage("special"));
  const { passive } = classes[hero.cls];
  if (passive) add(special, `${iconSpan(passive.id)}<div class="words"><b>${passive.name} <small>always on</small></b><p>${passive.about}</p></div>`, "line always");
  // How do my talents grow?
  const grow = add(box, "<h2>Talents</h2>", "panel");
  if (!hasTalents(hero.cls)) { drawOldTalents(hero, grow); return; }
  if (hero.mended) add(grow, "Some talents changed, so you got points back to spend.", "tell", "p");
  drawModes(hero, grow);
  const next = nextUp(hero);
  if (hero.guided) add(grow, next ? `${iconSpan(next.id)}<div class="words"><small>${next.words}</small><b>${next.name}</b><p>${next.about}</p></div>` : "You have every talent in the plan!", "line next");
  else add(grow, freePoints(hero) ? `★ You have <b>${pointWords(freePoints(hero))}</b> to spend!` : hero.level < tune.talents.from ? `Your first talent point comes at level ${tune.talents.from}.` : "You used all your points.", "tell", "p");
  addButton(grow, "See talents", "plain full", () => showHeroPage("talents"));
}
// What does the plan give me next?
function nextUp(hero) {
  if (!hero.spec) { const id = hero.want; return { id, words: `At level ${tune.talents.special}`, name: specs[id].name, about: "Your special move!" }; }
  const at = earnedPoints(hero.level), id = planOf(hero.spec)[at];
  if (!id) return null;
  const rank = (hero.ranks[id] || 0) + 1;
  return { id, words: `At level ${tune.talents.from + at}`, name: talents[id].name, about: talentWords(id, rank) };
}
function drawModes(hero, box) {
  const row = add(box, "", "modes");
  for (const [guided, name, about] of [[true, "Guided", "The game picks for you"], [false, "Advanced", "You pick"]]) {
    const button = addButton(row, `<b>${hero.guided === guided ? "✓ " : ""}${name}</b><small>${about}</small>`, "pick" + (hero.guided === guided ? " chosen" : ""), () => switchMode(guided));
    button.setAttribute("aria-pressed", hero.guided === guided);
  }
}
function switchMode(guided) {
  const hero = myHero();
  if (hero.guided === guided || !canEdit()) return;
  if (!guided) { // you keep the talents you have, and change them from there
    useBuild(hero, { guided: false, ranks: hero.ranks });
    draft = null;
    keepBuild(hero, "Now you pick! You kept all your talents.");
    showHeroPage(heroPage);
    return;
  }
  const spec = hero.spec || hero.want, plan = guidedRanks(spec, hero.level);
  showSheet("Let the game pick?", `Your own picks go away. ${spentPoints(plan) ? `The game puts your ${pointWords(spentPoints(plan))} here:` : ""}<div class="planRow">${Object.entries(plan).map(([id, n]) => `<span>${iconSpan(id)}<small>${n}/${talents[id].ranks}</small></span>`).join("")}</div>`, [
    ["Use Guided", "main", () => { draft = null; useBuild(hero, { guided: true }); keepBuild(hero, "Guided is on!"); showHeroPage(heroPage); }],
    ["Keep my picks", "", () => {}],
  ]);
}
// Rangers and Elementalists: the one talent they always had, until they get their own tracks
function drawOldTalents(hero, box) {
  if (hero.level < tune.talentLevel) add(box, `Reach level ${tune.talentLevel} to pick a talent.`, "tell", "p");
  else oldTalents[hero.cls].forEach((talent, i) => addButton(box, `<b>${hero.talent === i ? "✓ " : ""}${talent.icon} ${talent.name}</b><small>${talent.about}</small>`, "pick" + (hero.talent === i ? " chosen" : ""), () => { hero.talent = i; hero.rev++; saveHero(hero); tellParty(); drawHeroScreen(); }));
  const free = freePoints(hero);
  add(box, `More specials and talents for ${classes[hero.cls].name}s are coming!${free ? ` Your ${pointWords(free)} will be waiting.` : ""}`, "tell", "p");
}

// ----- Picking a special -----
function drawSpecialPage(hero, box, foot) {
  const now = hero.spec || hero.want;
  for (const id of specsFor(hero.cls)) {
    const { name, about, role, easy, track, special } = specs[id], open = specPicked === id, tag = id !== now ? "" : hero.spec ? "✓ You have this one" : "✓ Your first pick";
    const card = addButton(box, `<div class="line">${iconSpan(id, "huge")}<div class="words"><b>${name}</b><p>${about}</p>${pill(role)}${pill(easy)}${pill(`⏱ ${special.cooldown}s`)}</div></div>${tag ? `<div class="mine">${tag}</div>` : ""}` +
      (open ? `<div class="later"><small>It grows with ${track} talents, like:</small>${["s1", "s2", "cap"].map((place) => { const t = talents[`${id}-${place}`]; return `<span>${iconSpan(t.id)}<small>${t.name}</small></span>`; }).join("")}</div>` : ""), "panel card" + (open ? " chosen" : ""), () => { specPicked = id; drawHeroScreen(); });
    card.setAttribute("aria-pressed", open);
  }
  foot.hidden = false;
  const same = specPicked === now, points = earnedPoints(hero.level), row = document.createElement("div");
  add(foot, !hero.spec ? `You get it at level ${tune.talents.special}.` : same ? "Changing is always free." : !points ? "Changing is free." : hero.guided ? `Free! Your ${pointWords(points)} move${points === 1 ? "s" : ""} along.` : `Free! You get ${pointWords(points)} back to spend again.`, "tell", "p");
  row.className = "row"; foot.append(row);
  addButton(row, "Back", "plain", () => showHeroPage("hero"));
  addButton(row, same ? "This is mine" : hero.spec ? `Use ${specs[specPicked].name}` : "This one first!", "big", () => pickSpecial(hero), same);
}
function pickSpecial(hero) {
  if (!canEdit()) return;
  const spec = specPicked;
  if (!hero.spec) { wantSpec(hero, spec); hero.rev++; keepBuild(hero, `You get ${specs[spec].name} at level ${tune.talents.special}!`); showHeroPage("hero"); return; }
  if (hero.guided) { useBuild(hero, { spec }); keepBuild(hero, `Your special is ${specs[spec].name}!`); showHeroPage("hero"); return; }
  // Advanced: all the points come back, and you spend them again before it counts.
  draft = { spec, ranks: {} };
  showHeroPage("talents");
}

// ----- The talents -----
function drawTalentPage(hero, box, foot) {
  const build = buildOf(hero), mine = build.spec, free = freePoints(build), advanced = !hero.guided;
  add(box, `<span><b>Level ${hero.level}</b></span><span class="points${free && advanced ? " some" : ""}">★ <b>${advanced ? free : spentPoints(build.ranks)}</b> ${advanced ? "to spend" : "points used"}</span><span class="now">${iconSpan(mine || "lock")}${mine ? specs[mine].name : `Level ${tune.talents.special}`}</span>`, "panel status");
  if (!advanced) {
    const next = nextUp(hero), tell = add(box, `<b>✓ Guided is on.</b> The game spends your points for you.${next ? ` ${next.words}: <b>${next.name}</b>.` : ""}`, "panel guide");
    addButton(tell, "I want to pick (Advanced)", "plain full", () => switchMode(false));
  }
  const tabs = add(box, "", "tracks");
  for (const id of specsFor(hero.cls)) {
    const button = addButton(tabs, `${iconSpan(id)}<b>${specs[id].track}</b><small>${id === mine ? "★ My special" : specs[id].name}</small>`, "tab" + (id === trackShown ? " chosen" : "") + (id === mine ? " mine" : ""), () => { trackShown = id; talentOpen = ""; const at = $("menu").scrollTop; drawHeroScreen(); $("menu").scrollTop = at; });
    button.setAttribute("aria-current", id === trackShown);
  }
  talentTiers.forEach((tier, n) => {
    const above = pointsAbove(build.ranks, trackShown, n), open = hero.level >= tier.level && above >= tier.before;
    const section = add(box, `<h2>${open ? "" : "🔒 "}${tier.name}<small>${open ? "" : [hero.level < tier.level ? `level ${tier.level}` : "", above < tier.before ? `${above} of ${tier.before} points above` : ""].filter(Boolean).join(" · ")}</small></h2>`, "panel tier");
    for (const id of talentsIn(trackShown)) if (talents[id].tier === n) drawTalent(section, build, id, advanced);
  });
  if (!advanced) return;
  const changed = isChanged(hero), row = document.createElement("div");
  foot.hidden = false; row.className = "row"; foot.append(row);
  addButton(row, "Reset", "plain", () => { draft.ranks = {}; redrawTalents(); smallNote("All points are back. Cancel undoes it.", 2.4); }, !spentPoints(draft.ranks));
  addButton(row, "Cancel", "plain", () => { draft = null; showHeroPage("talents"); }, !changed);
  addButton(row, changed ? "Use this build" : "In use ✓", "big", () => { if (applyDraft()) redrawTalents(); }, !changed);
}
function redrawTalents() { const at = $("menu").scrollTop; drawHeroScreen(); $("menu").scrollTop = at; } // stay where you were
function drawTalent(box, build, id, advanced) {
  const talent = talents[id], rank = build.ranks[id] || 0, locked = talentLocked(build, id), full = rank >= talent.ranks, open = talentOpen === id;
  const card = add(box, "", "talent" + (rank ? " has" : "") + (locked ? " locked" : ""));
  const words = add(card, `${iconSpan(id)}<span class="words"><b>${talent.name}</b><span class="rank" aria-label="${rank} of ${talent.ranks}">${"●".repeat(rank)}${"○".repeat(talent.ranks - rank)} ${rank}/${talent.ranks}</span>${pill(talent.only ? `◆ Only ${specs[talent.spec].name}` : "◇ Any special", talent.only ? "only" : "any")}</span>`, "top", "button");
  words.setAttribute("aria-expanded", open);
  words.addEventListener("click", () => { talentOpen = open ? "" : id; redrawTalents(); });
  if (advanced) {
    const tools = add(card, "", "tools");
    for (const [by, mark, name] of [[-1, "−", "One less"], [1, "+", "One more"]]) {
      const { why } = changeRank(build, id, by), button = add(tools, mark, "step" + (why ? " off" : ""), "button");
      button.setAttribute("aria-label", `${name}: ${talent.name}`); button.setAttribute("aria-disabled", !!why);
      // A gray button still answers: it says why it can't.
      button.addEventListener("click", () => { const result = changeRank(build, id, by); if (result.why) { smallNote(result.why, 2); return; } draft.ranks = result.ranks; playSound(by > 0 ? 700 : 500, by > 0 ? 1050 : 380, 0.08, "triangle", 0.07); redrawTalents(); });
    }
  }
  add(card, `${rank ? `<b>Now:</b> ${talentWords(id, rank)}` : talentWords(id, 1)}${rank && !full ? `<br><b>Next:</b> ${talentWords(id, rank + 1)}` : ""}${locked ? `<br><b>🔒 ${locked}</b>` : ""}${open ? `<br><small>${talent.only ? `This one makes ${specs[talent.spec].name} better, so you need that special to have it.` : "This one works with every special you can pick."}</small>` : ""}`, "effect", "p");
}

// ----- A question at the bottom of the screen: title, words, and [words, look, what to do] for each button -----
function showSheet(title, html, buttons) {
  const box = $("sheetBox");
  box.innerHTML = `<h2>${title}</h2><div>${html}</div>`;
  for (const [words, look, run] of buttons) addButton(box, words, look === "main" ? "big" : "plain full", () => { hideSheet(); run(); });
  $("sheet").hidden = false;
}
function hideSheet() { $("sheet").hidden = true; }

// ----- Good news while you play: a new special or a talent that grew -----
// The host waits for the end of a fight before a new level counts, so we wait for that too.
let levelNews = null;
function rememberLevel(hero, { learned }) {
  const old = levelNews || { special: "", talents: [] };
  levelNews = { level: hero.level, special: learned.special || old.special, talents: [...new Set([...old.talents, ...learned.talents])] };
}
function tellLevelNews(view) {
  if (!levelNews || !view.me || view.me.level < levelNews.level) return;
  const { special, talents: grown } = levelNews, hero = myHero();
  levelNews = null;
  if (special) { showBanner(`New special: ${specs[special].name}!`, onTouch ? "Tap your new button in the next fight!" : "Press Q in the next fight!", 4.5); freshSpecial = 6; }
  grown.slice(0, 3).forEach((id) => toast(`${iconSpan(id)} ${talents[id].cheer}`, "#ffd24a"));
  if (!hero.guided && freePoints(hero) > 0) toast(`★ ${pointWords(freePoints(hero))} to spend in town`, "#ffd24a");
}
let freshSpecial = 0; // seconds that the new button still dances

press("homeGear", () => openHero());
press("campGear", () => openHero());
press("heroBack", () => (heroPage === "special" ? showHeroPage("hero") : beforeLeaving(closeHero)));
$("sheet").addEventListener("click", (event) => { if (event.target.id === "sheet") hideSheet(); });
