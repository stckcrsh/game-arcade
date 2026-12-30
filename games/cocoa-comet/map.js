// ===== THE MINI-MAP: tap it (or press M) to make it big =====
let mapIsBig = false;

function mapBox() {
  return mapIsBig ? { x: 215, y: 62, size: 370 } : { x: wide - 122, y: 48, size: 112 };
}

function drawMap() {
  const box = mapBox();
  const scale = box.size / 540;
  const toX = (x) => box.x + (x - mapMiddle.x + 270) * scale;
  const toY = (z) => box.y + (z - mapMiddle.z + 270) * scale;
  const dot = (x, z, size, color) => {
    pen.beginPath();
    pen.arc(toX(x), toY(z), size, 0, Math.PI * 2);
    pen.fillStyle = color;
    pen.fill();
  };
  pen.save();
  pen.beginPath();
  pen.arc(box.x + box.size / 2, box.y + box.size / 2, box.size / 2, 0, Math.PI * 2);
  pen.fillStyle = "rgba(226, 236, 255, 0.92)";
  pen.fill();
  pen.lineWidth = 3;
  pen.strokeStyle = "#ffd166";
  pen.stroke();
  for (const place of places) {
    pen.beginPath();
    pen.ellipse(toX(place.x), toY(place.z), place.wideX * scale, place.wideZ * scale, 0, 0, Math.PI * 2);
    pen.fillStyle = place.ground;
    pen.fill();
  }
  pen.fillStyle = "#8a6f9c";
  for (const b of buildings) pen.fillRect(toX(b.x) - 4 * scale, toY(b.z) - 4 * scale, 8 * scale, 8 * scale);
  pen.fillStyle = "#2c8a66";
  pen.fillRect(toX(-mazeHalf), toY(mazeMiddle.z - mazeHalf), mazeHalf * 2 * scale, mazeHalf * 2 * scale);
  pen.beginPath();
  for (let far = 0; far < trackLength; far += 6) pen.lineTo(toX(trackMarkers[far].x), toY(trackMarkers[far].z));
  pen.closePath();
  pen.lineWidth = mapIsBig ? 5 : 2.5;
  pen.strokeStyle = "#5b3f7a";
  pen.stroke();
  if (mapIsBig) {
    for (const place of places) write(place.name, toX(place.x), toY(place.z), 13);
    write("🌀 Maze", toX(0), toY(mazeMiddle.z), 13);
    write("🏠 Station", toX(0), toY(-22), 13);
  }
  if (!chestFound) dot(mazeMiddle.x, mazeMiddle.z, mapIsBig ? 5 : 2.5, "#ffd23f");
  if (mode === "walking") {
    for (const thing of thingsInSnow) dot(thing.x, thing.z, mapIsBig ? 5 : 2.5, "#ff3b6b");
    dot(explorer.x, explorer.z, mapIsBig ? 8 : 4.5, "#ff9a1f");
  }
  const train = trackAt(trainSpot);
  dot(train.x, train.z, mapIsBig ? 8 : 4.5, "#7a3fd1");
  pen.restore();
}

function tappedMap(spot) {
  const box = mapBox();
  return spot.x > box.x && spot.x < box.x + box.size && spot.y > box.y && spot.y < box.y + box.size;
}
