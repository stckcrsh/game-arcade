// ===== ORB RUSH: hold the glowing orb to score =====
addMode({
  id: "orb", name: "Orb Rush", emoji: "🔮", arena: "gooGarden", teams: 0,
  players: { min: 2, max: 4 },
  gear: orbRush.gear,
  how: "Grab the orb and keep it! 1 point every second. First to " + orbRush.winScore + " wins. Bonk whoever has it.",

  createState(tools) {
    return { orb: tools.addItem("orb", tools.spots.orb.x, tools.spots.orb.y).id };
  },
  onStart(tools) { tools.clock.left = orbRush.matchSeconds; },

  onTick(tools, seconds) {
    const holder = tools.fighter(tools.item(tools.state.orb).holder);
    for (const player of tools.players) tools.setWobble(player, player === holder ? orbRush.holderWobble : 1);
    // In sudden death, whoever scores first wins, so wait for one full extra point.
    if (holder) tools.addPoints(holder.seat, orbRush.pointsPerSecond * seconds);
    runClock(tools, seconds);
  },
  onNews() { /* the engine already drops the orb and brings it back from the goo */ },

  getInteraction(tools, fighter) {
    const orb = tools.item(tools.state.orb);
    return tools.canGrab(fighter, orb) ? { id: "grab-orb", label: "GRAB", target: orb.id } : null;
  },
  doInteraction(tools, fighter, offer) {
    if (offer.id === "grab-orb") tools.grab(fighter, tools.item(offer.target));
  },

  getResult(tools) { return clockResult(tools, orbRush); },
  getPublicState(tools) { return { goal: orbRush.winScore, orb: tools.state.orb }; },

  // Where should the "look here!" marker go?
  markers(view) {
    const orb = view.items.find((i) => i.id === view.modeInfo.orb);
    return orb && !orb.away ? [{ x: orb.x, y: orb.y, z: orb.z, color: "#d58bff", text: "ORB" }] : [];
  },

  // What a robot wants right now
  robotGoal(tools, me) {
    const orb = tools.item(tools.state.orb);
    if (me.holding === orb.id) return { runAway: true };
    return { x: orb.x, y: orb.y, close: orb.holder ? 45 : 0, useLabel: "GRAB" };
  },
});
