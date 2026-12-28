// ===== PLAYGROUND: learn the moves, no winning or losing =====
const lessons = [
  { text: "Slide your left thumb to run around!", done: (news, me) => Math.hypot(me.input.x, me.input.y) > 0.5, seconds: 1.2 },
  { text: "Run up to the robot and tap HIT!", news: "Impact", kind: "hit" },
  { text: "Hits push people away. More wobble = fly farther! Follow it and hit it 3 more times.", news: "Impact", kind: "hit", times: 3 },
  { text: "Missing leaves you slow for a moment. Now HOLD the HIT button, and let go when it turns green!", news: "Charged" },
  { text: "Walk to a crate and press PICK UP.", news: "Grabbed" },
  { text: "Run toward the robot and press THROW!", news: "Thrown" },
  { text: "Press DASH to zoom out of the way.", news: "Dash" },
  { text: "Weapons are at the top! Walk to one and press EQUIP. Each one has its own hold move!", news: "Equipped" },
  { text: "Now press POWER for its special move.", news: "Power" },
  { text: "Relics are on the right. They help you all the time. Goo and springs are fun too. Play as long as you like!", news: "never" },
];

addMode({
  id: "play", name: "Playground", emoji: "🛝", arena: "playground", teams: 0,
  players: { min: 1, max: 4 },
  gear: { respawn: 3 },
  how: "Learn the moves. Nobody wins or loses here. The host presses the ✕ to stop.",

  createState() { return { lesson: 0, count: 0 }; },
  onStart(tools) { tools.clock.left = 0; },
  onTick(tools, seconds) {
    const lesson = lessons[tools.state.lesson], me = tools.players.find((p) => !p.robot);
    if (!lesson.done || !me || !lesson.done(null, me)) return;
    tools.state.count += seconds;
    if (tools.state.count >= lesson.seconds) nextLesson(tools);
  },
  onNews(tools, news) {
    const lesson = lessons[tools.state.lesson];
    if (news.type !== lesson.news || (lesson.kind && news.kind !== lesson.kind)) return;
    const who = tools.fighter(news.type === "Impact" ? news.by : news.who);
    if (!who || who.robot) return; // robots don't get to finish your lessons
    tools.state.count++;
    if (tools.state.count >= (lesson.times || 1)) nextLesson(tools);
  },
  getInteraction() { return null; },
  doInteraction() {},
  getResult() { return null; },
  getPublicState(tools) { return { tip: tools.state.lesson }; },
  tip(info) { return lessons[info.tip] ? lessons[info.tip].text : ""; },
  markers() { return []; },
  robotGoal(tools, me) {
    // A calm robot that wanders near the middle and lets you practice on it
    const { lesson } = tools.state;
    if (lesson < lessons.length - 1) return { x: 850, y: 330, close: 50, calm: true };
    const friend = tools.players.find((p) => p !== me && !p.robot);
    return friend ? { x: friend.x, y: friend.y, close: 50 } : { x: 850, y: 330, close: 50 };
  },
});

function nextLesson(tools) {
  tools.state.lesson = Math.min(lessons.length - 1, tools.state.lesson + 1);
  tools.state.count = 0;
  tools.tell("Lesson");
}
