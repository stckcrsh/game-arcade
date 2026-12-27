// ===== CHARACTERS: add your own! =====
// Each one is ["emoji", "name"]. Put new ones at the end.
const characters = [
  ["🦊", "Fox"], ["🐼", "Panda"], ["🐸", "Frog"], ["🦁", "Lion"], ["🐙", "Octopus"],
  ["🦄", "Unicorn"], ["🐧", "Penguin"], ["🐢", "Turtle"], ["🦉", "Owl"], ["🐝", "Bee"],
  ["🐉", "Dragon"], ["🦖", "T. Rex"], ["🐱", "Cat"], ["🐶", "Dog"], ["🐵", "Monkey"],
  ["🦈", "Shark"], ["🤖", "Robot"], ["👽", "Alien"], ["👻", "Ghost"], ["🥷", "Ninja"],
  ["🧙", "Wizard"], ["🧛", "Vampire"], ["🧜", "Merperson"], ["🦸", "Superhero"], ["🤠", "Cowboy"],
  ["🤡", "Clown"], ["💩", "Poop"], ["🍕", "Pizza"], ["🌮", "Taco"], ["🎃", "Pumpkin"],
];

// Online, nobody types a name. You pick a silly word instead, and only its number is sent.
// The first one is empty, for people who want a plain name.
const sillyWords = [
  "", "Turbo", "Captain", "Sneaky", "Mega", "Sleepy", "Dancing", "Cosmic",
  "Grumpy", "Super", "Wobbly", "Royal", "Lucky", "Giggly", "Brainy", "Spicy",
];

function characterName(character, word) {
  return (sillyWords[word] + " " + characters[character][1]).trim();
}

// A grid of every character. "taken" lists the ones other players already have.
function makeCharacterGrid(mine, taken, whenPicked) {
  const grid = make("div", "characters");
  characters.forEach(([emoji, name], i) => {
    const button = makeButton(emoji, i === mine ? "picked" : "", () => whenPicked(i));
    button.disabled = taken.includes(i);
    button.setAttribute("aria-label", name);
    button.setAttribute("aria-pressed", i === mine);
    grid.append(button);
  });
  return grid;
}

function makeWordPicker(character, mine, whenPicked) {
  const row = make("div", "stealers");
  sillyWords.forEach((word, i) => {
    const button = makeButton(word || "Just " + characters[character][1], i === mine ? "picked" : "", () => whenPicked(i));
    button.setAttribute("aria-pressed", i === mine);
    row.append(button);
  });
  return row;
}

// Your online character is remembered on this device only.
function loadMyLook() {
  try {
    const saved = JSON.parse(localStorage.getItem("family-trivia-look"));
    if (saved && characters[saved.character] && sillyWords[saved.word] !== undefined) return saved;
  } catch (error) { /* Nothing saved, and that's fine. */ }
  return null;
}
function saveMyLook(character, word) {
  try { localStorage.setItem("family-trivia-look", JSON.stringify({ character, word })); } catch (error) { /* fine */ }
}
