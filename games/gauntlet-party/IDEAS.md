# Ideas for Gauntlet Party

## Next
- Play the new fights with people: do they see when a warning locks (dashed, then solid), and are rooms still too easy? Numbers to try: `aim` in `data/monsters.js`, and `minions` and `danger` in `settings.js`
- Give `aim` to more monsters, like the Thorn Archer, the Shieldbearer and Mossback
- **Fix a trap:** when the Rootbound Titan sweeps while five spore clouds lie around, a hero in one corner can have nowhere safe close by. It's older than the new fights. Maybe it should wait until its clouds are gone
- King Mudwhump beats Rangers who play alone on Adventurer almost every time (30 of 32 with robots without gear), but rooms are easy. Maybe a softer King and harder rooms?
- Make Heroic harder for big heroes, without more monster health: monsters that attack sooner and hit harder (`difficulties` in `settings.js`). Level 20 is still too easy
- Play with the new weapon numbers (`tune.weapons` in `settings.js`): is it too hard for a new hero who shoots, all alone? Then try 0.75 for `far`
- Three more contracts: Monster Hunters (win 2 Elite rooms), Blessing Seekers (get 3 powers) and Job Masters (finish 3 special jobs). Then make sure the right doors always show up: about 8 out of 100 adventures never offer 2 Treasure rooms
- All nine classes from the plan are in! Play them with people, and pick which ones need to be stronger or weaker (`data/specs.js`)
- Three Tricksters with Shadow Clones lose more often than other teams of three. Maybe the clones should fool monsters longer (`distract`)?
- Things for pets: a bow, a scarf or a crown, a name you pick from a list, and Pip the Baby Dragon
- Play all 27 specials with people: which ones are the most fun, and is waiting about 30 seconds too long (`cooldown` in `data/specs.js`)?
- Make the next place! The World Map has three clouds waiting (see "Adding a new place" in `CLAUDE.md`)
- Play in the town with people: can the youngest find the Blacksmith and the board alone, is it fun to come back or just more steps, and are upgrades a good price (`tune.smith` and `tune.town` in `settings.js`)?
- **Fix a bug:** when four friends tap Join in the same split second, one sometimes gets stuck on "Saying hello" (4 of 12 tries, and Trystero sometimes says `handshake-failed`). Maybe the game could notice and try again by itself. Look in `online/guest.js` and `online/transport.js`. Until then: join one after the other, or refresh and join again
- Play the safe rooms with people: do they show up often enough, are the prices fair (`tune.shop`), and is it annoying to wait for everybody at the door (`tune.events`)?
- Play it for real on phones, then change the numbers that feel wrong (see PLAYTEST.md)
- Make "Hold on!" harder: it was too easy when a person tried it (`tune.survival` in `settings.js`)
- "Guard the crystal!" was a little too easy too, but that was on Explorer. Try all three jobs on Adventurer before changing `tune.crystal` and `tune.ritual`

## Someday
- More contracts: a race against the clock, nobody falls down, and helping a friend up
- Even more jobs: hunt a champion, catch a treasure creature, rescue, ambush, puzzle, escort
- Pixel pictures for armor, boots, accessories and relics, instead of emoji
- Gear sets: two pieces that do something extra together (Stormforged, Trailblazer, Lifewarden)
- More weapons: Riftcleaver (sword waves), Bloomstaff (healing flowers)
- Surprise bonuses, so two of the same item can be different
- Walking pictures for the Shieldbearer, Bomber, Shaman and King Mudwhump
- Draw the game in 3D with Three.js (decided: later, not now)
- Powers that team up with each other
- Class teamwork, like a Guardian smashing a frozen monster into ice bits
- A dodge roll as a third button
- Fallen heroes can point at dangerous monsters
- Three more places: Frostbound Caverns (slippery ice), Molten Foundry (lava), Shattered Realm (a mix of everything)
- Walking pictures for the Wilds monsters
- Secret rooms and puzzles
- More safe rooms, after trying the first three: a wishing well, a lost adventurer, a workshop, an ancient door, a caravan, a resting spirit
- More for the town: a wardrobe with new looks, a trophy hall for beaten monsters, a pet keeper, and decorations you earn
- Giving a friend one of your items
- Carry on when the host's phone leaves
- Copy a hero to another phone

## Done
- Smarter fights: warnings follow you and then lock, attacks take turns, monsters share the heroes, small crowds to bop, and a spider team in the Crypt
- Weapons hit softer, and shooting hits softer than swinging
- Contracts: a bonus goal you can pick on the World Map. The first one is Treasure Hunters
- Two more classes: the Berserker (gets stronger with every hit, spins and jumps) and the Trickster (copies, zipping behind monsters and smoke), with 12 new weapons
- Three new classes: the Warden (nature, healing and a walking tree), the Engineer (a turret, a drone and mines) and the Spiritbinder (ghosts), with 18 new weapons
- The Wildheart: a new class with a pet that follows you everywhere. Ember the Fox, Bramble the Bear and Blossom the Bunny, plus slingshots and paw mitts
- Three specials and 21 talents each for the Ranger and the Elementalist, with a hawk, traps, a meteor and a blizzard
- Levels up to 20, a special move at level 2, three Guardian specials, 21 talents, and a hero screen with Guided and Advanced
- A World Map that opens at the gate, so everybody can see all the places and the host picks one
- A town called Biscuit Hollow, with a gate, an Adventure Board, a Blacksmith, Boo's Shop and scarecrows to practice on
- Safe rooms: Boo's shop, a shrine with bargains, and a mystery chest that might be a Mimic
- "Guard the crystal!" rooms, where you pull monsters away from a crystal
- "Light the stones!" rooms, where somebody fills the circles while the others guard
- Doors show the prize and the job, and "Hold on!" rooms where you stay up until the time runs out
- Two places: the Forgotten Crypt and the Overgrown Wilds with its Rootbound Titan. Beat one to open the next
- Fewer monsters with smarter attacks, in planned teams, and hazards you can use against them
- Colorful pixel art: walking heroes, new monsters, candy floors and a title picture
- Practice yard with a coach, three classes and six kinds of monsters
- Play together with a room code, and help fallen friends up
- Mudwhump's Keep: nine rooms and a boss
- Levels, talents, treasure and gear that are saved
- Pick the next room by standing at its door, five kinds of room, and a Goblin Champion
- 12 party powers that last one adventure
- Hammers, spears, crossbows and wands, 15 new pieces of gear, and pixel pictures for every weapon
