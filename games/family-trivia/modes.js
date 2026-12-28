// ===== GAME MODES =====
// Each mode has its own questions, its own special rule, or both.

// TRUE OR FALSE: ["what we say", true or false, "why"]
const trueFalseTopics = [
  {
    name: "🐾 Animals",
    easy: [
      ["Bats can fly.", true, "Bats are the only mammals that can truly fly."],
      ["Snakes have four legs.", false, "Snakes have no legs. They slither!"],
      ["Frogs usually start life as tadpoles.", true, "Most frogs hatch in water as tadpoles, then grow legs."],
      ["Whales are fish.", false, "Whales are mammals. They come up to breathe air."],
      ["An owl is a bird.", true, "Owls have feathers and wings, and they lay eggs."],
    ],
    medium: [
      ["Wild penguins live at the North Pole.", false, "Nearly all wild penguins live in the southern half of the world."],
      ["Spiders are insects.", false, "Insects have 6 legs. Spiders have 8, so they are arachnids."],
      ["Sharks have no bones.", true, "Their skeletons are made of cartilage, like the tip of your nose."],
      ["A snail can have thousands of teeth.", true, "They are tiny, and they sit on a tongue-like ribbon."],
      ["Ostriches hide their heads in the sand when they are scared.", false, "They run away or lie flat. They do put their heads down to check their eggs."],
    ],
    hard: [
      ["A group of owls is called a parliament.", true, "And a group of crows is called a murder!"],
      ["Daddy longlegs are the most venomous spiders in the world.", false, "That's a myth. Some daddy longlegs aren't even spiders."],
      ["Flamingos hatch out of the egg already pink.", false, "Chicks are gray or white. Their food turns them pink."],
      ["Some frogs can freeze in winter and hop away in spring.", true, "Wood frogs do it. Their hearts even stop for a while!"],
      ["Chameleons change color mostly to match what is behind them.", false, "It's mostly about their mood, their temperature and sending signals."],
    ],
    expert: [
      ["A rhino's horn is made of bone.", false, "It's keratin, the same stuff as your fingernails."],
      ["Horses almost never throw up.", true, "A very strong muscle keeps food from coming back up."],
      ["A blue whale could swallow a person whole.", false, "Its mouth is gigantic, but its throat is far too narrow."],
      ["Dogs see only in black and white.", false, "They can see blues and yellows."],
    ],
  },
  {
    name: "🌍 Earth & Space",
    easy: [
      ["The Sun is a star.", true, "It looks so big because it is the closest star to us."],
      ["The Moon makes its own light.", false, "Moonlight is sunlight bouncing off the Moon."],
      ["Earth is flat like a pancake.", false, "Earth is round, like a ball that is a tiny bit squished."],
      ["Earth travels around the Sun.", true, "One trip takes about 365 days. That's a year!"],
      ["Rain falls from clouds.", true, "Clouds are made of tiny drops of water or ice."],
    ],
    medium: [
      ["It never snows in Africa.", false, "Snow falls on some of Africa's high mountains."],
      ["The Pacific is the biggest ocean.", true, "It covers about a third of the whole Earth."],
      ["Saturn is the only planet with rings.", false, "Jupiter, Uranus and Neptune have thin rings too."],
      ["Antarctica is a desert.", true, "A desert is a place that gets very little rain or snow."],
      ["In space, a friend floating nearby could hear you shout.", false, "Sound needs something like air to travel through."],
    ],
    hard: [
      ["The top of Mount Everest is the spot farthest from the center of Earth.", false, "It's Mount Chimborazo in Ecuador, because Earth bulges in the middle."],
      ["Earth has more trees than the Milky Way has stars.", true, "About 3 trillion trees, and maybe 100 to 400 billion stars."],
      ["The North Star is the brightest star in the night sky.", false, "That's Sirius. The North Star is only about 50th."],
      ["Africa is in the north, south, east and west halves of the world.", true, "It's the only continent with land in all four."],
      ["Summer is hot because Earth is closer to the Sun.", false, "It's because Earth is tilted. Earth is closest to the Sun in January!"],
    ],
    expert: [
      ["Mercury is the hottest planet.", false, "Venus is hotter, because its thick air traps heat."],
      ["Water can boil and freeze at the same time.", true, "It happens at one special temperature and pressure, called the triple point."],
      ["Alaska has land in both the western and eastern halves of the world.", true, "Some of its islands are past the 180 degree line."],
      ["Glass is really a very slow liquid.", false, "It's a solid. Old windows are uneven because of how they were made."],
    ],
  },
  {
    name: "🍎 Food & Body",
    easy: [
      ["Carrots grow under the ground.", true, "The orange part we eat is the root."],
      ["Popcorn is made from rice.", false, "It's in the name: popcorn is made from corn!"],
      ["You smell things with your ears.", false, "That's your nose's job."],
      ["Pickles are usually made from cucumbers.", true, "The cucumbers soak in salty water or vinegar."],
      ["Peanut butter is made from potatoes.", false, "It's made from ground-up peanuts."],
    ],
    medium: [
      ["Your heart is a muscle.", true, "It squeezes about 100,000 times a day."],
      ["To a plant scientist, a tomato is a fruit.", true, "It grows from a flower and has seeds inside."],
      ["Fingernails grow faster than toenails.", true, "Fingernails grow at least twice as fast."],
      ["Peanuts grow on trees.", false, "Peanuts grow under the ground."],
      ["People only use 10% of their brains.", false, "You use all the parts of your brain."],
    ],
    hard: [
      ["Only the tip of your tongue can taste sweet things.", false, "All the parts of your tongue with taste buds can taste sweet."],
      ["You have more than 600 muscles.", true, "It even takes a bunch of them just to smile."],
      ["To a plant scientist, a strawberry is a true berry.", false, "It isn't, but a banana is!"],
      ["Blood is blue inside your body until it touches air.", false, "Blood is always red. Veins only look blue through your skin."],
      ["Your stomach makes itself a new lining every few days.", true, "It has to, because stomach acid is so strong."],
    ],
    expert: [
      ["Eating lots of extra carrots gives you super night vision.", false, "Vitamin A keeps eyes healthy, but extra won't give you super sight."],
      ["People have more than five senses.", true, "Balance is one. So is knowing where your arms and legs are."],
      ["A cashew grows hanging from the bottom of a fruit.", true, "The fruit is called a cashew apple."],
      ["Swallowed gum stays in your stomach for seven years.", false, "It usually passes through in a few days."],
    ],
  },
];

// WHO WOULD WIN: ["the contest", "winner", "loser", "why"]
const whoWinsTopics = [
  {
    name: "🏁 Races",
    easy: [
      ["Who wins a running race?", "🐆 Cheetah", "🐘 Elephant", "Cheetahs are the fastest animals on land."],
      ["Who wins a running race?", "🐎 Horse", "🐢 Turtle", "Unless the horse takes a nap!"],
      ["Who wins a running race?", "🐇 Rabbit", "🐌 Snail", "A snail needs many minutes just to cross a room."],
      ["Who wins a swimming race?", "🐬 Dolphin", "🐠 Goldfish", "Dolphins can swim about 20 miles an hour."],
      ["Who wins a running race?", "🐕 Greyhound", "🐖 Pig", "Greyhounds can run about 40 miles an hour."],
    ],
    medium: [
      ["Who wins a running race?", "Ostrich", "🏃 Human", "Ostriches can run over 40 miles an hour."],
      ["Who wins a swimming race?", "🐧 Gentoo penguin", "🏊 Human", "Gentoos can swim about 22 miles an hour."],
      ["Who wins a short running race?", "🦁 Lion", "🐻 Grizzly bear", "Lions can hit about 50 miles an hour. Grizzlies reach about 35."],
      ["Who wins a running race?", "🦒 Giraffe", "🏃 Human", "Those long legs can go over 30 miles an hour."],
      ["Who wins a race?", "🦘 Kangaroo", "🐘 Elephant", "Kangaroos can hop over 35 miles an hour."],
    ],
    hard: [
      ["Who has the faster top speed on land?", "🐘 Elephant", "🐍 Black mamba", "Mambas are speedy for snakes, but elephants can go 15 miles an hour or more."],
      ["Who has the faster top speed?", "Orca", "🐬 Bottlenose dolphin", "Orcas can hit about 35 miles an hour. They are the biggest dolphins!"],
      ["Who has the faster top speed in water?", "🐢 Leatherback sea turtle", "🏊 Fastest human ever", "A leatherback was timed at about 22 miles an hour. People reach about 5."],
      ["Who is faster without diving?", "🦇 Free-tailed bat", "🐦 Common swift", "Scientists timed one of these bats at almost 100 miles an hour."],
      ["Who wins a running race?", "🐗 Warthog", "🐿️ Gray squirrel", "Warthogs can run about 30 miles an hour."],
    ],
    expert: [
      ["Who has the faster top speed?", "Springbok", "🦁 Lion", "Springboks can run about 55 miles an hour."],
      ["Who has the faster top speed?", "🦈 Mako shark", "🦈 Great white shark", "Shortfin makos are the fastest sharks."],
      ["Who wins a running race?", "🐻 Grizzly bear", "🏃 Fastest human ever", "Grizzlies can hit about 35 miles an hour. Usain Bolt hit about 27."],
      ["Who is faster on land?", "🦎 Spiny-tailed iguana", "🦎 Komodo dragon", "The iguana has been timed at over 20 miles an hour."],
    ],
  },
  {
    name: "⚖️ Heavyweights",
    easy: [
      ["Who is heavier?", "🐘 Elephant", "🐁 Mouse", "It's not even close!"],
      ["Who is heavier?", "🐋 Blue whale", "🐘 Elephant", "A blue whale can weigh more than 20 elephants."],
      ["Who is heavier?", "🦛 Hippo", "🐕 Dog", "Hippos weigh thousands of pounds."],
      ["Who is heavier?", "🐄 Cow", "🐈 Cat", "A cow weighs more than 100 cats."],
      ["Who is heavier?", "🦍 Gorilla", "Squirrel monkey", "A squirrel monkey weighs only about 2 pounds."],
    ],
    medium: [
      ["Who is heavier?", "🐻‍❄️ Polar bear", "🦁 Lion", "Big male polar bears weigh over 1,000 pounds."],
      ["Who is heavier?", "🦛 Hippo", "🐎 Horse", "Hippos are some of the heaviest land animals."],
      ["Who is heavier?", "🦒 Giraffe", "🦓 Zebra", "A male giraffe can weigh over 2,500 pounds."],
      ["Who is heavier?", "Ostrich", "Emu", "The ostrich is the heaviest bird alive."],
      ["Who is heavier?", "Moose", "🦌 White-tailed deer", "Moose are the biggest kind of deer."],
    ],
    hard: [
      ["Who is heavier?", "Colossal squid", "Giant squid", "Giant squid can be longer, but colossal squid are much heavier."],
      ["Who is heavier?", "🦭 Southern elephant seal", "Walrus", "Big male elephant seals can weigh over 6,000 pounds."],
      ["Who is heavier?", "🦈 Whale shark", "🐘 Elephant", "Whale sharks are the biggest fish in the world."],
      ["Who is usually heavier?", "Southern cassowary", "Emu", "Emus are often taller, but cassowaries weigh more."],
      ["Who is heavier?", "🐍 Green anaconda", "🐍 Reticulated python", "The python is longer, but the anaconda is heavier."],
    ],
    expert: [
      ["Who is heavier?", "🐋 Fin whale", "🐋 Sperm whale", "Fin whales are second only to blue whales."],
      ["Who is heavier?", "🐂 Gaur (a wild ox)", "Moose", "A big male gaur can weigh over 2,000 pounds."],
      ["Who is heavier?", "🐧 Emperor penguin", "🦅 Andean condor", "Flying birds have to stay light. Penguins don't!"],
      ["Who is heavier?", "Capybara", "🦫 Beaver", "Capybaras are the biggest rodents in the world."],
    ],
  },
  {
    name: "💪 Super Powers",
    easy: [
      ["Who has the longer neck?", "🦒 Giraffe", "🐖 Pig", "A giraffe's neck is about 6 feet long."],
      ["Who has more legs?", "Millipede", "🕷️ Spider", "Spiders have 8. Millipedes can have hundreds."],
      ["Who can fly?", "🦅 Eagle", "🐧 Penguin", "Penguins use their wings to swim instead."],
      ["Who has the louder roar?", "🦁 Lion", "🐇 Rabbit", "You can hear a lion from miles away."],
      ["Who is better at climbing trees?", "🐿️ Squirrel", "🐄 Cow", "Squirrels can even run down headfirst."],
    ],
    medium: [
      ["Who can hold their breath longer?", "🐢 Sea turtle", "🏊 Human", "A resting sea turtle can stay under for hours."],
      ["Who sleeps more each day?", "🐨 Koala", "🦒 Giraffe", "Koalas can sleep about 20 hours a day."],
      ["Who usually lives longer?", "🐢 Giant tortoise", "🐕 Dog", "Giant tortoises can live over 100 years."],
      ["Who can jump higher?", "Puma", "🐕 Dog", "Pumas can leap up about 15 feet."],
      ["Who has the better sense of smell?", "🐕 Bloodhound", "🏃 Human", "Bloodhounds can follow a trail that is days old."],
    ],
    hard: [
      ["Who has more bones in their neck?", "🦉 Owl", "🦒 Giraffe", "Owls have 14. Giraffes have only 7, the same as you!"],
      ["Who has more genes for smelling?", "🐘 African elephant", "🐕 Bloodhound", "Elephants have about 2,000, which is more than twice as many as dogs."],
      ["Who can go longer without a drink?", "🐀 Kangaroo rat", "🐪 Camel", "Kangaroo rats may never drink. They get water from their food."],
      ["Who is louder?", "🐋 Sperm whale", "🐒 Howler monkey", "Sperm whale clicks are the loudest sounds any animal makes."],
      ["Who has more teeth?", "🐌 Garden snail", "🦈 Great white shark", "The snail has thousands of tiny ones. The shark has about 300."],
    ],
    expert: [
      ["Who can hold their breath longer?", "🐋 Cuvier's beaked whale", "🐋 Sperm whale", "One stayed down for 3 hours and 42 minutes."],
      ["Who can live longer?", "🐚 Ocean quahog clam", "🐢 Giant tortoise", "One clam lived to be 507 years old."],
      ["Who usually sleeps less?", "🐘 Wild African elephant", "🐨 Koala", "Two wild elephants that scientists tracked slept only about 2 hours a day."],
      ["Who has the bigger brain?", "🐋 Sperm whale", "🐘 Elephant", "It's the heaviest brain of any animal, at about 17 pounds."],
    ],
  },
];

// EMOJI PUZZLES: ["emojis", "RIGHT answer", "wrong", "wrong", "wrong"]
const emojiTopics = [
  {
    name: "🎬 Movies",
    easy: [
      ["🦁👑", "The Lion King", "Madagascar", "The Jungle Book", "Tarzan"],
      ["❄️👸⛄", "Frozen", "Moana", "Ice Age", "Brave"],
      ["🔍🐠", "Finding Nemo", "The Little Mermaid", "Jaws", "Luca"],
      ["🤠🧸🚀", "Toy Story", "Cars", "WALL-E", "The Lego Movie"],
      ["🕷️👦", "Spider-Man", "Batman", "Superman", "Ant-Man"],
    ],
    medium: [
      ["👸🌹👹", "Beauty and the Beast", "Shrek", "Snow White", "Tangled"],
      ["🧞🪔🐒", "Aladdin", "Hercules", "Peter Pan", "Mulan"],
      ["🐀👨‍🍳🍝", "Ratatouille", "Stuart Little", "Encanto", "Zootopia"],
      ["🏠🎈👴", "Up", "Home Alone", "Coco", "Inside Out"],
      ["🐼🥋", "Kung Fu Panda", "Turning Red", "Mulan", "Bolt"],
    ],
    hard: [
      ["👽📞🏠", "E.T.", "Lilo & Stitch", "Home", "Monsters vs. Aliens"],
      ["⏰🚗⚡", "Back to the Future", "Cars", "The Love Bug", "Meet the Robinsons"],
      ["🌪️🏠👠🐶", "The Wizard of Oz", "Up", "Cinderella", "101 Dalmatians"],
      ["🤖🌱🚀", "WALL-E", "Big Hero 6", "The Iron Giant", "Robots"],
      ["👨‍🔬🌧️🍔", "Cloudy with a Chance of Meatballs", "Flubber", "Ratatouille", "Honey, I Shrunk the Kids"],
    ],
    expert: [
      ["🐇⏰🎩☕", "Alice in Wonderland", "Hugo", "The Nutcracker", "Peter Rabbit"],
      ["👩☂️🎶🧹", "Mary Poppins", "My Fair Lady", "Annie", "Bedknobs and Broomsticks"],
      ["⛰️🎶👗👧👦", "The Sound of Music", "Heidi", "Annie", "Oliver!"],
      ["🦈🏖️🚤", "Jaws", "The Little Mermaid", "Free Willy", "Cast Away"],
    ],
  },
  {
    name: "🧩 Word Mash",
    easy: [
      ["☀️ + 🌸", "Sunflower", "Daylight", "Springtime", "Daisy"],
      ["🌧️ + 🏹", "Rainbow", "Raincoat", "Storm", "Arrowhead"],
      ["❄️ + 👨", "Snowman", "Snowball", "Iceberg", "Mailman"],
      ["🧈 + 🪰", "Butterfly", "Buttercup", "Dragonfly", "Housefly"],
      ["⭐ + 🐟", "Starfish", "Goldfish", "Stardust", "Swordfish"],
    ],
    medium: [
      ["🐴 + 👟", "Horseshoe", "Ponytail", "Racehorse", "Sneaker"],
      ["☕ + 🍰", "Cupcake", "Teapot", "Pancake", "Coffee bean"],
      ["👂 + 💍", "Earring", "Earmuff", "Headphone", "Necklace"],
      ["🦶 + ⚽", "Football", "Footprint", "Baseball", "Kickstand"],
      ["🌙 + 💡", "Moonlight", "Nightmare", "Flashlight", "Midnight"],
    ],
    hard: [
      ["👑 + 🎣", "Kingfisher", "Swordfish", "Goldfish", "Kingpin"],
      ["🌶️ + 🌿", "Peppermint", "Hot sauce", "Herb garden", "Spice rack"],
      ["🐱 + 🪵", "Catalog", "Catnap", "Tree house", "Catfish"],
      ["🍞 + 🏆", "Breadwinner", "Shortbread", "Champion", "Breadstick"],
      ["🐂 + 👁️", "Bullseye", "Buffalo", "Cowboy", "Bulldog"],
    ],
    expert: [
      ["🚢 + 📐", "Shipshape", "Blueprint", "Dry dock", "Steamship"],
      ["🐻 + 🦶", "Barefoot", "Bigfoot", "Footprint", "Bear hug"],
      ["🔔 + 🧒", "Bellboy", "Doorbell", "Choirboy", "Alarm clock"],
      ["⚓ + 👨", "Anchorman", "Fisherman", "Pirate", "Shipmate"],
    ],
  },
  {
    name: "💬 Tales & Sayings",
    easy: [
      ["🐷🐷🐷🐺", "The Three Little Pigs", "Little Red Riding Hood", "Charlotte's Web", "The Ugly Duckling"],
      ["👧🐻🐻🐻", "Goldilocks", "Snow White", "Winnie-the-Pooh", "Rapunzel"],
      ["👸👠🎃", "Cinderella", "Sleeping Beauty", "Rapunzel", "The Frog Prince"],
      ["🐢🏁🐇", "The Tortoise and the Hare", "Peter Rabbit", "The Ugly Duckling", "The Gingerbread Man"],
      ["👧🧺🐺", "Little Red Riding Hood", "The Three Little Pigs", "Goldilocks", "Hansel and Gretel"],
    ],
    medium: [
      ["🌧️🐱🐶", "Raining cats and dogs", "Fight like cats and dogs", "Under the weather", "Wet as a fish"],
      ["🍰😎", "A piece of cake", "Sweet tooth", "Birthday boy", "Cool as a cucumber"],
      ["⏰✈️", "Time flies", "Running late", "Jet lag", "On the clock"],
      ["🔨🧊", "Break the ice", "Cold feet", "Hit the road", "Tip of the iceberg"],
      ["🌅🐦🪱", "The early bird gets the worm", "Birds of a feather", "Free as a bird", "A can of worms"],
    ],
    hard: [
      ["🙈❤️", "Love is blind", "Monkey business", "Secret admirer", "Puppy love"],
      ["🐟🐋🍳", "Bigger fish to fry", "A fish out of water", "Something smells fishy", "Out of the frying pan"],
      ["🧈🤲", "Butterfingers", "Bread and butter", "Smooth as butter", "Hands off"],
      ["💧🪣", "A drop in the bucket", "Kick the bucket", "Take a rain check", "Water under the bridge"],
      ["🌱👍", "A green thumb", "The grass is greener", "Thumbs up", "Turn over a new leaf"],
    ],
    expert: [
      ["🐦✋ = 🐦🐦🌳", "A bird in the hand is worth two in the bush", "Kill two birds with one stone", "Birds of a feather flock together", "The early bird gets the worm"],
      ["🥛😭🚫", "No use crying over spilled milk", "The land of milk and honey", "Cry me a river", "Sour grapes"],
      ["🪨🌀🚫🌿", "A rolling stone gathers no moss", "Between a rock and a hard place", "Leave no stone unturned", "Solid as a rock"],
      ["👀⬅️🦘", "Look before you leap", "Out of sight, out of mind", "Keep your eyes peeled", "Jump to conclusions"],
    ],
  },
];

// Special rules: "streak" gives a bonus for right answers in a row,
// and "doubleLast" makes the last round worth double.
const modes = [
  { icon: "🎓", name: "Classic", about: "All kinds of questions", topics: topics },
  { icon: "🤔", name: "True or False", about: "Is it real or silly?", topics: trueFalseTopics },
  { icon: "🦁", name: "Who Would Win?", about: "Animal against animal", topics: whoWinsTopics },
  { icon: "🧩", name: "Emoji Puzzles", about: "Guess what the emojis mean", topics: emojiTopics },
  { icon: "🔥", name: "Hot Streak", about: "Bonus for right answers in a row", topics: topics, streak: true },
  { icon: "💥", name: "Double Finish", about: "Last round is worth double", topics: topics, doubleLast: true },
  { icon: "⚡", name: "Speed Race", about: "Quick right answers get a bonus", topics: topics, speed: true },
  { icon: "🎡", name: "Spin the Wheel", about: "The wheel picks for you", topics: topics, wheel: true },
  { icon: "🃏", name: "Power Cards", about: "Three helpers to use once each", topics: topics, cards: true },
];
let mode = modes[0]; // the one being played now

// The lists above are written in different ways, so turn each question into the same shape.
// The right answer is always first in "choices".
function readQuestion(entry) {
  if (mode.topics === trueFalseTopics) {
    const [text, isTrue, fact] = entry;
    return { text, choices: isTrue ? ["True", "False"] : ["False", "True"], fact };
  }
  if (mode.topics === whoWinsTopics) {
    const [text, winner, loser, fact] = entry;
    return { text, choices: [winner, loser], fact };
  }
  const [text, ...choices] = entry;
  return { text, choices, fact: "" };
}

// Mix up the answers. True always goes before False, so it's easy to find.
function mixChoices(choices) {
  if (choices.includes("True")) return choices[0] === "True" ? [0, 1] : [1, 0];
  return shuffle(choices.map((_, i) => i));
}

// ===== POINTS =====
function worth(basePoints, isLastRound) {
  return mode.doubleLast && isLastRound ? basePoints * 2 : basePoints;
}

// "isQuick" is true when the answer came in fast enough for the Speed Race bonus.
function givePoints(player, basePoints, isLastRound, isQuick) {
  let earned = worth(basePoints, isLastRound);
  player.streak++;
  if (mode.streak && player.streak >= streakLength) earned += streakBonus;
  if (mode.speed && isQuick) earned += speedBonus;
  player.score += earned;
  return earned;
}

// Is this player's next right answer worth a bonus?
function isOnFire(player) {
  return Boolean(mode.streak) && player.streak >= streakLength - 1;
}

function makeModePicker(whenPicked) {
  const grid = make("div", "modes");
  for (const choice of modes) {
    const card = makeButton("", choice === mode ? "mode picked" : "mode", () => whenPicked(choice));
    card.setAttribute("aria-pressed", choice === mode);
    card.append(make("span", "face", choice.icon), make("span", "", choice.name), make("small", "", choice.about));
    grid.append(card);
  }
  return grid;
}
