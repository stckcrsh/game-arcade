// ===== THE HOST: one phone runs the real match for everybody =====
// Friends only send their joystick and buttons. The host decides every hit, reward and win.
// Playing alone uses the same code, with nobody to send to.
function createHost({ person, dungeon = "yard" }) {
  const host = {
    isHost: true, offline: true, code: "", transport: null, id: "me", problem: "",
    phase: "camp", // camp or run
    run: 0, dungeon, difficulty: 0, world: null, frames: [], leftover: 0, now: 0, input: noInput(), mySlot: 0,
    seats: [{ slot: 0, person: cleanPerson(person), peer: "me", here: true, ready: true, heard: 0 }],
    listeners: [], // main.js listens for { type, ... }
  };
  const shout = (item) => host.listeners.forEach((listen) => listen(item));

  host.setPerson = (next) => { host.seats[0].person = cleanPerson(next); host.updateHero(host.seats[0]); };
  host.updateHero = (seat) => {
    const hero = host.world && host.world.heroes.find((h) => h.slot === seat.slot);
    if (!hero) return;
    hero.person = seat.person;
    freshenStats(host.world, hero);
  };

  host.start = () => {
    host.run++;
    host.phase = "run";
    host.world = createWorld({ dungeon: host.dungeon, difficulty: host.difficulty, seed: Math.floor(Math.random() * 1e9), run: host.run });
    for (const seat of host.seats) addHero(host.world, { ...seat.person, slot: seat.slot });
    enterRoom(host.world, 0);
    host.frames = [readFrame(packFrame(host.world))];
    host.leftover = 0;
  };

  host.update = (seconds) => {
    host.now += seconds;
    if (host.phase !== "run") return;
    host.leftover = Math.min(host.leftover + seconds, 6 * tickSeconds); // after a pause, don't rush to catch up
    while (host.leftover >= tickSeconds) {
      host.leftover -= tickSeconds;
      host.tick();
      if (host.phase !== "run") return;
    }
  };
  host.tick = () => {
    const { world } = host, me = world.heroes.find((h) => h.slot === 0);
    host.input.order++;
    if (me) me.input = { ...host.input };
    stepWorld(world);
    host.frames.push(readFrame(packFrame(world)));
    if (host.frames.length > 4) host.frames.shift();
    const news = world.news;
    world.news = [];
    news.forEach((n) => shout({ ...n, news: true }));
  };
  // Show the moment between the last two ticks, so 30 ticks look like 60 pictures.
  host.getView = () => {
    if (!host.frames.length) return null;
    const latest = host.frames[host.frames.length - 1];
    return decorate(host, blendFrames(host.frames, latest.tick - 1 + host.leftover / tickSeconds));
  };
  host.leave = () => Promise.resolve();
  return host;
}

// Add the things that never change during a room, so they don't have to be sent.
function decorate(session, frame) {
  const dungeon = dungeons[session.dungeon];
  return { ...frame, dungeon, room: dungeon.rooms[frame.roomIndex], mySlot: session.mySlot, seats: session.seats, me: frame.heroes.find((h) => h.id === session.mySlot) || null };
}
