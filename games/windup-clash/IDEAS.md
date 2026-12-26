# Ideas for Wind-Up Clash

## Next

- Attacks that tick once per second instead of smooth damage-per-second
- Maybe let the guest see Overdrive charge icons on remote toys too (right now `overdriveCharges` isn't sent in the network snapshot, same as a couple of older Fusion Core fields already weren't)

## Someday

- More toys (a ladder toy that climbs over others, a toy that swaps lanes)
- Harder computer player
- Teach the practice coach about factions and the new toys

## Done

- Gameplay update v0.3: winding is exponential now, not a straight line — holding all the way to 100% gives 125% of a toy's base spring, not just 100%, which also changed every toy's real spring cap (`maxWind`). Iron Turtle, Scrapper, Boom Bot and Rewinder can keep winding past 100% up to 150% to charge an Overdrive ability instead of extra spring: Iron Turtle's Defensive Shockwave (auto-hits nearby enemies when one gets close), Scrapper's Power Strike (next hit on a new enemy is doubled), Boom Bot's Enhanced Explosion (its instakill splashes nearby enemies too), and Rewinder, whose old stamina-boost ability is gone — it's now a Charging Station that hands out Overdrive charges to passing friends instead. Scoring changed from a flat +1 to each toy's own victory-point value (Fusion Core's grows with each stage, 1/2/3).
- Match setup screen for playtesting: "Play the computer" and "Play a friend" now open a setup screen (the same one for both) where you pick your faction; for the computer, you also pick its faction and its AI strategy — "Balanced" (the original behavior) or the new "Rush" (always sends only its cheapest, fastest toy).
- Toy guide button on the menu: one brief card per faction (its strategy, plus a one-line trick for each of its 5 toys). A 🏠 button in the top bar (or Escape) backs out of a match to the menu without reloading the page — it leaves any online room cleanly too, so you can start a different one right after.
- Full stat rebalance across all 15 toys, plus new moves: Rewinder is now a stationary turret that friends walk straight through and that can boost up to 3 of them before it's spent; Centipede renamed Caterpillar and its pack bonus now scales with how many supporters are close behind (2/3/4 damage); Acid Slime now drains enemy spring too, not just health; Fusion Core's growth into "Greater Slime" then "Mega Slime" now has its own health/speed/spring-cap gain per step instead of just adding the Droplet's own stats; several toys got cheaper or had their spring/wind-up time retuned.
- Army points now regenerate over time (1 every 3 seconds, up to 10 banked) instead of freeing up only when a toy leaves the battlefield. Toys cost points to deploy and never refund them, even when they die or score, so spending is a real choice. A ring on the gear icon (and a bar on cards you can't afford) shows when the next point lands.
- Third faction: The Ooze (Droplet, Gel Guardian, Acid Slime, Leech, Fusion Core). Its trick is fusion — a Droplet that catches up to a friendly Fusion Core in the same lane gets absorbed, so the Core grows stronger (up to two Droplets). A Gel Guardian that's destroyed in combat splits into two Droplets instead, sharing its remaining spring between them.
- Two factions: Clockwork Collection (Speedster, Iron Turtle, Boom Bot, Scrapper, Rewinder) and Springwood Swarm (Scout Ant, Iron Beetle, Firebug, Spring Wasp, Centipede), with a picker in the menu. Each toy now has its own wind-up time too, not one shared for everyone. The computer always plays whichever faction you didn't pick.
- Springs now work as army capacity: a toy's springs stay used up the whole time it's on the battlefield and come back the moment it leaves, instead of springs slowly refilling on their own
- Polish: drawn tin toys with spinning wind-up keys, wood floor, sparks, confetti and bomb shockwaves, sounds, nicer cards and top bar, demo behind the menu

- 5 toys, lanes, springs and scoring
- Online play with a friend using a room code
- Optional room password
- Hold down longer to wind a toy up more (more stamina)
- Full screen for phones
- Play the computer
- Practice coach that teaches new players one step at a time
- Christmas mode: Santa hats on every toy, blinking lights along the lanes and snow (switch: christmas)
