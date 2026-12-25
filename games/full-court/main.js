// ===== THE GAME LOOP: controls, rules, then draw, over and over =====
setUp3D();
buildArena();
setUpCourt(); // so there are players to see behind the title
let lastTime = performance.now();
let lastMode = mode;

function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const seconds = keepBetween((now - lastTime) / 1000, 0, 0.05);
  lastTime = now;
  modeAge = mode === lastMode ? modeAge + seconds : 0;
  lastMode = mode;

  updateControls(seconds);
  if (online.room && !online.isHost) online.smoothGuest(seconds); // the host runs the rules
  else {
    if (humans[myPlayer]) humans[myPlayer].input = myInput;
    updateGame(seconds);
  }
  watchNews();
  drawWorld(seconds);
  drawScreen(seconds);
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
