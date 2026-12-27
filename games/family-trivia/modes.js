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
      ["A goldfish only remembers things for three seconds.", false, "Goldfish can remember things for months."],
      ["Butterflies can taste with their feet.", true, "It helps them find the right plant for their eggs."],
      ["Bulls charge because they hate the color red.", false, "Bulls can't see red well. The moving cape gets their attention."],
      ["Sea otters sometimes hold paws while they rest.", true, "It can help keep them from drifting apart."],
      ["Camels store water in their humps.", false, "The humps are full of fat, which gives them energy."],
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
      ["On Venus, one spin takes longer than one trip around the Sun.", true, "It spins once in about 243 Earth days, but goes around the Sun in about 225."],
      ["You can easily see the Great Wall of China from the Moon.", false, "It is much too narrow to see from that far away."],
      ["Lightning never strikes the same place twice.", false, "Tall buildings get hit many times."],
      ["Sound travels faster in water than in air.", true, "It goes more than 4 times faster."],
      ["The Eiffel Tower gets a little taller in summer.", true, "Metal grows a tiny bit when it gets hot."],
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
      ["Babies have more bones than grown-ups.", true, "Some bones join together as you grow."],
      ["Cracking your knuckles gives you arthritis.", false, "Studies have not found that it does."],
      ["White chocolate is made with cocoa powder.", false, "It uses cocoa butter, which is the fat from the bean."],
      ["The smallest bone in your body is in your ear.", true, "It's called the stirrup, and it's about 3 millimeters long."],
      ["Honey can stay good for many years.", true, "It has so little water that germs can't grow well in it."],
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
      ["Who wins a long running race?", "Pronghorn", "🐆 Cheetah", "Cheetahs tire out fast. Pronghorns stay speedy for miles."],
      ["Who has the faster top speed?", "🦅 Peregrine falcon", "🐆 Cheetah", "A diving falcon can go over 200 miles an hour."],
      ["Who wins a short race on land?", "🦛 Hippo", "🏃 Most humans", "Hippos can run almost 20 miles an hour."],
      ["Who wins a running race?", "Coyote", "Roadrunner", "The cartoon got it backward! Coyotes are about twice as fast."],
      ["Who has the faster top speed?", "🐈 House cat", "🏃 Fastest human ever", "Cats can sprint about 30 miles an hour. Usain Bolt hit about 27."],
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
      ["Who is usually heavier?", "🦏 White rhino", "🦛 Hippo", "Only elephants are heavier on land than big white rhinos."],
      ["Who is heavier?", "🐋 Blue whale", "🦖 T. rex", "Blue whales are the heaviest animals we know of, even counting T. rex."],
      ["Who is heavier?", "Walrus", "🐻‍❄️ Polar bear", "A big male walrus can weigh over 3,000 pounds."],
      ["Who is heavier?", "Orca", "🦈 Great white shark", "Orcas can weigh more than twice as much."],
      ["Who is heavier?", "🐊 Saltwater crocodile", "🦎 Komodo dragon", "The crocodile is the heaviest reptile alive."],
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
      ["Who can hold their breath longer?", "🐋 Sperm whale", "🐬 Bottlenose dolphin", "Sperm whales can dive for an hour or more."],
      ["Who can live longer?", "🦈 Greenland shark", "🐘 Elephant", "Scientists think these sharks can live over 250 years."],
      ["Who has the harder punch?", "🦐 Mantis shrimp", "🦀 Hermit crab", "A mantis shrimp's punch can break a snail shell."],
      ["Who has the stronger bite?", "🐊 Saltwater crocodile", "🦁 Lion", "It has the strongest bite ever measured on a living animal."],
      ["Who travels farther each year?", "Arctic tern", "🪿 Canada goose", "Terns fly from the Arctic to the Antarctic and back."],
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
      ["🎫🍫🏭", "Willy Wonka & the Chocolate Factory", "Elf", "Matilda", "The Polar Express"],
      ["👻🚫", "Ghostbusters", "Casper", "Monster House", "Coraline"],
      ["🦖🏞️🚙", "Jurassic Park", "The Good Dinosaur", "Godzilla", "The Croods"],
      ["👦🏠🎄😱", "Home Alone", "The Grinch", "Elf", "The Polar Express"],
      ["🧙💍🌋", "The Lord of the Rings", "Harry Potter", "The Wizard of Oz", "Merlin"],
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
      ["🐝 + 🍃", "Belief", "Beehive", "Honeydew", "Bumblebee"],
      ["🚗 + 🐶", "Carpet", "Hot dog", "Cargo", "Carton"],
      ["🍯 + 🌙", "Honeymoon", "Moonlight", "Honeycomb", "Sweet dream"],
      ["🐉 + 🪰", "Dragonfly", "Butterfly", "Firefly", "Horsefly"],
      ["🔑 + 🪨", "Keystone", "Keyboard", "Lockbox", "Rock star"],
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
      ["🐘🛋️", "The elephant in the room", "Couch potato", "Big shoes to fill", "An elephant never forgets"],
      ["🐱👅", "Cat got your tongue", "Copycat", "Cat nap", "Slip of the tongue"],
      ["🐖✈️", "When pigs fly", "Go hog wild", "Pig out", "Piggyback"],
      ["✋🐴", "Hold your horses", "Horsing around", "High five", "Get off your high horse"],
      ["🥚🥚🧺", "Don't put all your eggs in one basket", "Walking on eggshells", "The chicken or the egg", "A good egg"],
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

function givePoints(player, basePoints, isLastRound) {
  let earned = worth(basePoints, isLastRound);
  player.streak++;
  if (mode.streak && player.streak >= streakLength) earned += streakBonus;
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
