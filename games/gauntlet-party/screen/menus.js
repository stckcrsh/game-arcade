// ===== MENUS: picking and making heroes, and settings =====
const screens = ["homeScreen", "makeScreen", "optionsScreen", "joinScreen", "findingScreen", "campScreen", "resultScreen", "lostScreen", "gearScreen", "heroScreen", "serviceScreen"];
let nowShowing = "";
function showScreen(name) {
  nowShowing = name;
  for (const id of screens) $(id).hidden = id !== name;
  $("menu").hidden = !name;
  hideSheet();
  $("playing").hidden = !!name;
  if (name) $("menu").scrollTop = 0;
  if (!name) showStick();
}
function press(id, run) { $(id).addEventListener("click", () => { wakeSpeaker(); playSound(600, 900, 0.07, "triangle", 0.06); run(); }); }

// A little picture of a hero for cards and lists
function heroPicture(target, person, size = 96) {
  const dots = Math.min(2, window.devicePixelRatio || 1), c = target.getContext("2d");
  target.width = target.height = size * dots;
  target.style.width = target.style.height = size + "px";
  c.scale((dots * size) / 88, (dots * size) / 88);
  c.translate(44, 79);
  strides.delete("hpicture");
  const pet = petOf(person);
  if (pet) { c.save(); c.translate(27, 1); c.scale(0.86, 0.86); drawLittlePet(c, pet, { running: false, rest: 9, face: 3 }, 1); c.restore(); c.translate(-11, 0); } // its best friend is always in the picture
  drawHero(c, { id: "picture", x: 0, y: 0, face: 0.5, act: "", part: 0, down: 0 }, person, 0);
}

// ----- Home: my heroes -----
function showHome(note = "") {
  const hero = myHero();
  if (!hero) { startMaking(); return; }
  showScreen("homeScreen");
  $("homeNote").textContent = note;
  const list = $("heroList");
  list.innerHTML = "";
  for (const h of saved.heroes) {
    const card = document.createElement("button"), picture = document.createElement("canvas"), words = document.createElement("span");
    card.className = "heroCard" + (h.id === hero.id ? " chosen" : "");
    heroPicture(picture, personOf(h), 84);
    words.innerHTML = `<b>${heroNames[h.name]}</b><small>${classes[h.cls].icon} ${classes[h.cls].name}<br>Level ${h.level} · ${h.coins} coins</small>`;
    card.append(picture, words);
    card.addEventListener("click", () => { wakeSpeaker(); saveHero(h); showHome(); });
    list.append(card);
  }
  if (saved.heroes.length < mostHeroes) {
    const add = document.createElement("button");
    add.className = "heroCard add";
    add.innerHTML = "<span><b>＋</b><small>New hero</small></span>";
    add.addEventListener("click", () => { wakeSpeaker(); startMaking(); });
    list.append(add);
  }
}

// ----- Making a hero -----
let making = null;
function startMaking() {
  making = { name: Math.floor(Math.random() * heroNames.length), color: Math.floor(Math.random() * heroColors.length), face: Math.floor(Math.random() * 5), cls: "guardian" };
  showScreen("makeScreen");
  $("makeBack").hidden = !saved.heroes.length;
  drawMaking();
}
function drawMaking() {
  heroPicture($("makePicture"), making, 100);
  $("makeName").textContent = heroNames[making.name];
  $("classList").innerHTML = "";
  for (const id of classOrder) {
    const kind = classes[id], button = document.createElement("button");
    button.className = "classCard" + (making.cls === id ? " chosen" : "");
    button.innerHTML = `<b>${kind.icon} ${kind.name}</b><span>${kind.about}</span><small>${specsFor(id).map((spec) => iconSpan(spec)).join("")}<br>Special move at level ${tune.talents.special}</small>`;
    button.addEventListener("click", () => { making.cls = id; drawMaking(); });
    $("classList").append(button);
  }
  for (const [id, colors, what] of [["colorList", heroColors, "color"], ["faceList", heroFaces, "face"]]) {
    $(id).innerHTML = "";
    colors.forEach((color, i) => {
      const dot = document.createElement("button");
      dot.className = "dot" + (making[what] === i ? " chosen" : "");
      dot.style.background = color;
      dot.setAttribute("aria-label", `${what} ${i + 1}`);
      dot.addEventListener("click", () => { making[what] = i; drawMaking(); });
      $(id).append(dot);
    });
  }
}
press("nameBack", () => { making.name = (making.name + heroNames.length - 1) % heroNames.length; drawMaking(); });
press("nameNext", () => { making.name = (making.name + 1) % heroNames.length; drawMaking(); });
press("makeDone", () => { if (linkCode) { saveHero(newHero(making)); showJoin(linkCode); linkCode = ""; return; } showHome(saveHero(newHero(making)) ? "" : "This browser can't save, so this hero will be gone when you close the page."); });
press("makeBack", () => showHome());
press("removeButton", () => {
  const hero = myHero();
  if (hero && window.confirm(`Say goodbye to ${heroNames[hero.name]} (level ${hero.level}) forever?`)) { removeHero(hero.id); showHome(); }
});

// ----- Settings, separate for every phone -----
let optionsFrom = "homeScreen";
const optionWords = {
  auto: ["Attack by itself", "Your hero attacks whenever a monster is close."],
  easy: ["Easy helping", "Help friends from farther away, just by standing still next to them."],
  big: ["Bigger buttons", "More room for thumbs."],
  sound: ["Sounds", "Beeps, bonks and buzzes."],
};
function showOptions() {
  if (nowShowing !== "optionsScreen") optionsFrom = nowShowing;
  showScreen("optionsScreen");
  $("optionList").innerHTML = "";
  for (const [name, [title, about]] of Object.entries(optionWords)) {
    const button = document.createElement("button");
    button.className = "option" + (saved.options[name] ? " on" : "");
    button.setAttribute("aria-pressed", saved.options[name]);
    button.innerHTML = `<span><b>${title}</b><small>${about}</small></span><i>${saved.options[name] ? "ON" : "OFF"}</i>`;
    button.addEventListener("click", () => { saved.options[name] = !saved.options[name]; saveOptions(); useOptions(); showOptions(); });
    $("optionList").append(button);
  }
}
function useOptions() { document.body.classList.toggle("bigButtons", saved.options.big); }
press("optionsButton", showOptions);
press("gameOptions", showOptions);
press("optionsBack", () => (optionsFrom ? (optionsFrom === "homeScreen" ? showHome() : showScreen(optionsFrom)) : showScreen("")));
