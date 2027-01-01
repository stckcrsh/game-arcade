// ===== ART: loading the pixel pictures, and repainting heroes =====
// Each file in images/ is a "sprite sheet": many small pictures in one big one, cut up as we draw.
const artVersion = 16; // raise this when a picture changes, so phones don't keep the old one
const art = {};
const artFiles = ["guardian", "ranger", "elementalist", "wildheart", "warden", "engineer", "spiritbinder", "berserker", "trickster", "pets", "helpers", "monsters", "king", "champion", "squishy", "weapons", "chest", "decor", "floors", "creatures", "monsters2", "brute", "events", "town", "talents"];
// images/talents.png has rows of 40 pictures, each 24 by 24, in this order: a lock, the specials, passives, then talents.
const iconOrder = ["lock", ...specOrder, ...classOrder.map((cls) => classes[cls].passive.id), ...talentOrder];
const iconsWide = 40; // style.css knows this number too
const iconOf = (name) => Math.max(0, iconOrder.indexOf(name));
function loadArt() { // a missing picture must not stop the game, so we carry on either way
  return Promise.all(artFiles.map((name) => new Promise((done) => {
    const picture = new Image();
    picture.onload = () => { art[name] = picture; done(); };
    picture.onerror = () => { console.warn("Missing picture:", name); done(); };
    picture.src = `images/${name}.png?v=${artVersion}`;
  })));
}
function newCanvas(wide, tall) {
  const canvas = document.createElement("canvas");
  canvas.width = wide; canvas.height = tall;
  const c = canvas.getContext("2d");
  c.imageSmoothingEnabled = false; // keeps the pixels square and crisp
  return [canvas, c];
}

// A copy of a sheet in one flat color. It makes heroes blink red and monsters turn icy.
const flatCopies = new Map();
function flatCopy(sheet, color) {
  if (!flatCopies.has(sheet)) flatCopies.set(sheet, {});
  const copies = flatCopies.get(sheet);
  if (!copies[color]) {
    const [canvas, c] = newCanvas(sheet.width, sheet.height);
    c.drawImage(sheet, 0, 0);
    c.globalCompositeOperation = "source-in";
    c.fillStyle = color; c.fillRect(0, 0, canvas.width, canvas.height);
    copies[color] = canvas;
  }
  return copies[color];
}
// Draw one little picture from a sheet. (x, y) is its top left corner. A tint is [color, how strong].
function stamp(c, sheet, size, col, row, x, y, tint) {
  if (!sheet) return;
  c.drawImage(sheet, col * size, row * size, size, size, x, y, size, size);
  if (!tint || tint[1] <= 0) return;
  const before = c.globalAlpha;
  c.globalAlpha = before * Math.min(1, tint[1]);
  c.drawImage(flatCopy(sheet, tint[0]), col * size, row * size, size, size, x, y, size, size);
  c.globalAlpha = before;
}

// ----- Repainting heroes -----
// A hero sheet has three parts: the picture, then the clothes in gray, then the skin in gray.
// Gray times a color gives that color with the shadows still in it. That's how one knight can wear any color.
const paintedHeroes = new Map(), mostPainted = 14;
function paintedHero(cls, color, skin) {
  const sheet = art[cls], key = cls + color + skin;
  if (!sheet || paintedHeroes.has(key)) return paintedHeroes.get(key);
  const wide = sheet.width, tall = sheet.height / 3, [canvas, c] = newCanvas(wide, tall);
  c.drawImage(sheet, 0, 0, wide, tall, 0, 0, wide, tall);
  [color, skin].forEach((paint, i) => {
    const [layer, l] = newCanvas(wide, tall), gray = () => l.drawImage(sheet, 0, tall * (i + 1), wide, tall, 0, 0, wide, tall);
    gray();
    l.globalCompositeOperation = "multiply"; l.fillStyle = shade(paint, 0.14); l.fillRect(0, 0, wide, tall);
    l.globalCompositeOperation = "destination-in"; gray();
    c.drawImage(layer, 0, 0);
  });
  if (paintedHeroes.size >= mostPainted) { // forget the oldest one, so phones don't run out of memory
    const [oldest, picture] = paintedHeroes.entries().next().value;
    paintedHeroes.delete(oldest); flatCopies.delete(picture);
  }
  paintedHeroes.set(key, canvas);
  return canvas;
}

// ----- Tiny pictures made of letters. Every letter is one pixel, so you can change them right here! -----
const pixelColors = { k: "#26143c", r: "#ff4f7b", w: "#ffffff", v: "#5a4a8a", o: "#ff9a3c", y: "#ffe14a", b: "#b9793f", p: "#ff8ac2", s: "#dfeaf5", c: "#7fe0ff", g: "#2f7a3a", G: "#7fd35f", u: "#a855d6", U: "#dba6ff" };
const pixelArt = {
  hawkUp: ["......kk.........", ".....kbbk........", "....kbbbbk.......", "....kbbbbbk......", "kk...kbbbbbk.....", "kbkkkkbbbbbbkkkk.", "kbbbbbbbbbbbbwwkk", ".kbbbbbbbbbbbwkyyk", "..kkkbbbbbbbbbbkk", ".....kkwwwwkkkk..", ".......kkkk......"].map((row) => row.padEnd(18, ".")),
  hawkDown: [".................", ".................", "kk........kkkk...", "kbkkkkkkkkbbbbkk.", "kbbbbbbbbbbbbwwkk", ".kbbbbbbbbbbbwkyyk", "..kkbbbbbbbbbbbkk", "....kbbbbbkkkkk..", "....kbbbbk.......", "....kbbbk........", ".....kkk........."].map((row) => row.padEnd(18, ".")),
  rock2: ["...kkkkk...", "..kbbbbbkk.", ".kbyobbbobk", "kbooybbbbbk", "kbbobbbyobk", "kbbbbbooybk", "kobbbbbobbk", ".kyobbbbbk.", "..kkbbbkk..", "....kkk...."],
  heart: ["..kkk.kkk..", ".krrrkrrrk.", "krwwrrrrrrk", "krwrrrrrrrk", "krrrrrrrrrk", ".krrrrrrrk.", "..krrrrrk..", "...krrrk...", "....krk....", ".....k....."],
  bomb: ["........yo.", "......k.oy.", ".....k.....", "...kkkkk...", "..kvvvvvk..", ".kvwwvvvvk.", "kvvwwvvvvvk", "kvvvvvvvvvk", "kvvvvvvvvvk", ".kvvvvvvvk.", "..kvvvvvk..", "...kkkkk..."],
  gift: ["...kk..kk...", "..kyykkyyk..", "...kkyykk...", "kkkkkyykkkkk", "kpppkyykpppk", "kpppkyykpppk", "kkkkkyykkkkk", ".kppkyykppk.", ".kppkyykppk.", ".kppkyykppk.", ".kkkkkkkkkk."],
  arrow: [".rr.......kk..", "..rkkkkkkkksk.", "rrrbbbbbbbkswk", "..rkkkkkkkksk.", ".rr.......kk.."],
  spark: ["....c....", "....c....", "...cwc...", "..cwwwc..", "ccwwwwwcc", "..cwwwc..", "...cwc...", "....c....", "....c...."],
  bolt: [".pp.............kkk..", "pppkkkkkkkkkkkkkssk.", "ppprrrrrrrrrrrrrsswsk", "pppkkkkkkkkkkkkkssk.", ".pp.............kkk.."].map((row) => row.padEnd(21, ".")),
  acorn: ["...k...", "..kbk..", ".kkkkk.", "kvvvvvk", "kkkkkkk", "kobbbbk", "kobbbbk", ".kbbbk.", "..kkk.."],
  leaf: ["......kk", "..kkkGGk", ".kGGGgGk", "kGGGgGGk", "kGGgGGGk", "kGgGGGk.", "kgkkkk..", "k......."],
  gear: ["..kkk.kkk..", ".koookoook.", ".kooooooook", "kkoookkoook", "kooookkkook", "koookk.kook", "kooookkkook", "kkoookkoook", ".kooooooook", ".koookoook.", "..kkk.kkk.."],
  card: ["kkkkkkkk", "kwwwwwwk", "kwrwwrwk", "kwrrrrwk", "kwwrrwwk", "kwwwwwwk", "kkkkkkkk"],
  wisp: ["....kkkk.", ".kkkwwwwk", "kwwwwkwkk", "kwwwwkwkk", ".kkkwwwwk", "....kkkk."],
  flower: ["..p..", ".ppp.", "ppypp", ".ppp.", "..p.."],
  dart: ["...y...", "..yyy..", ".yywyy.", "yywwwyy", ".yywyy.", "..yyy..", "...y..."],
  bone: [".ww.......ww.", "wwww.....wwww", "wwwwsssssswww", ".wwwwwwwwwww.", "wwwwsssssswww", "wwww.....wwww", ".ww.......ww."],
  thorn: ["gg.........k..", "gGgkkkkkkkkgk.", ".gGGGGGGGGGGgk", "gGgkkkkkkkkgk.", "gg.........k.."],
  web: ["..s.w.s..", ".s.www.s.", "s.wswsw.s", ".wswwwsw.", "wwwwswwww", ".wswwwsw.", "s.wswsw.s", ".s.www.s.", "..s.w.s.."],
  spore: ["...kkk...", ".kkuuukk.", ".kuUUuuk.", "kuUUuuuuk", "kuuuuyuuk", "kuyuuuuuk", ".kuuuuyk.", ".kkuuukk.", "...kkk..."],
  rock: ["...kkkkk....", "..ksssvvkk..", ".kssssssvvk.", "ksswsssssvvk", "kswsssssssvk", "kssssssvssvk", "kssssssssvvk", ".kvssssvvvk.", "..kkvvvvkk..", "....kkkk...."],
  keg: [".......yo...", "......ko....", "...kkkkkk...", "..kbbbbbbk..", ".kbbbbbbbbk.", ".kkkkkkkkkk.", "kssssssssvvk", "krrwrrwrrvvk", "krrrrrrrrrvk", "kryyryyryyvk", "krrrrrrrrrvk", "krrrrrrrrrvk", "kssssssssvvk", ".krrrrrrrvk.", "..kkkkkkkk.."],
  mud: ["...kkkk...", "..kbbbbkk.", ".kbwbbbbbk", "kbbbbbbbbk", "kbbbbbbbbk", ".kbbbbbbk.", "..kkkkkk.."],
};
const pixelCopies = new Map();
// Draw a letter picture with its middle at (x, y). "p" pixels can get a special color.
function pixelPicture(c, name, x, y, size = 2, special = pixelColors.p) {
  const key = name + special;
  if (!pixelCopies.has(key)) {
    const rows = pixelArt[name], [canvas, p] = newCanvas(rows[0].length, rows.length);
    rows.forEach((row, py) => [...row].forEach((letter, px) => { if (letter !== ".") { p.fillStyle = letter === "p" ? special : pixelColors[letter]; p.fillRect(px, py, 1, 1); } }));
    pixelCopies.set(key, canvas);
  }
  const picture = pixelCopies.get(key), wide = picture.width * size, tall = picture.height * size;
  c.drawImage(picture, x - wide / 2, y - tall / 2, wide, tall);
}
