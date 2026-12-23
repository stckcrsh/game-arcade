// ===== CUSTOMERS: they walk in from the snow and buy one cookie each =====
const customerSeconds = 2; // a new customer comes to each counter this often
const maxLine = 4;         // the most customers that wait in one line
const customerSpeed = 3;
const leavingCustomers = []; // happy customers walking away with their cookie

// Each kind of customer. Try adding colors or a new one!
const customerKinds = ["snowman", "penguin", "kid", "reindeer"];
const kidCoats = ["#8e44ad", "#e67e22", "#16a085", "#2980b9"];
const santaChance = 0.08; // how often Santa himself comes to buy a cookie (0.08 = 8 out of 100)

function pickCustomerKind() {
  if (Math.random() < santaChance) return "santa";
  return customerKinds[Math.floor(Math.random() * customerKinds.length)];
}

// Where the customer at this place in line stands: in front of the counter, one behind another.
function lineSpot(counter, place) {
  return { x: counter.x, z: counter.z + 2.3 + place * 1.3 };
}

function addCustomer(counter) {
  counter.line.push({
    x: counter.x + (Math.random() - 0.5) * 6, z: roomDepth + 9, // start out in the snow
    facing: Math.PI, walkTime: 0, here: false,
    kind: pickCustomerKind(),
    coat: kidCoats[Math.floor(Math.random() * kidCoats.length)],
    cookie: null,
  });
}

// Move a customer a little toward a spot. Says true when it got there.
function stepToward(person, x, z, seconds) {
  const dx = x - person.x, dz = z - person.z;
  const far = Math.hypot(dx, dz);
  if (far < 0.1) return true;
  const step = Math.min(customerSpeed * seconds, far);
  person.x += dx / far * step;
  person.z += dz / far * step;
  person.facing = Math.atan2(dx, dz);
  person.walkTime += seconds;
  return false;
}

function updateCustomers(seconds) {
  for (const counter of counters) {
    // New customers keep coming, as long as the line isn't full.
    counter.spawnTimer += seconds;
    if (counter.spawnTimer >= customerSeconds && counter.line.length < maxLine) {
      counter.spawnTimer = 0;
      addCustomer(counter);
    }
    // Everyone in line walks up to their place.
    counter.line.forEach((customer, place) => {
      const spot = lineSpot(counter, place);
      customer.here = stepToward(customer, spot.x, spot.z, seconds);
      if (customer.here) customer.facing = Math.PI; // look at the counter
    });
  }
  // Customers with a cookie walk back out into the snow, then they're gone.
  for (const customer of leavingCustomers) {
    stepToward(customer, customer.goX, roomDepth + 12, seconds);
  }
  while (leavingCustomers.length > 0 && leavingCustomers[0].z > roomDepth + 11.5) leavingCustomers.shift();
}

// Give a cookie to the first customer in line. Says false if nobody is ready to buy.
function serveCustomer(counter, kind) {
  const customer = counter.line[0];
  if (!customer || !customer.here) return false;
  counter.line.shift();
  customer.cookie = kind;
  customer.goX = counter.x + 3 + Math.random() * 2; // walk out to the side of the line
  leavingCustomers.push(customer);
  sellCookie(kind, counter);
  return true;
}

// ----- Drawing customers -----
function drawSnowmanCustomer() {
  shape3D("ball", 0, 0.75, 0, 0.75, 0.75, 0.75, "#ffffff");
  shape3D("ball", 0, 1.8, 0, 0.5, 0.5, 0.5, "#ffffff");
  shape3D("ball", -0.18, 1.92, 0.43, 0.07, 0.07, 0.07, "#111111"); // eyes
  shape3D("ball", 0.18, 1.92, 0.43, 0.07, 0.07, 0.07, "#111111");
  save3D();
  move3D(0, 1.78, 0.46);
  turnX(Math.PI / 2);
  shape3D("cone", 0, 0, 0, 0.09, 0.4, 0.09, "#ff7f27"); // carrot nose
  restore3D();
  shape3D("box", 0, 2.4, 0, 0.7, 0.08, 0.7, "#c0392b");  // hat brim
  shape3D("box", 0, 2.65, 0, 0.45, 0.45, 0.45, "#c0392b"); // hat
}

function drawPenguinCustomer(customer) {
  const waddle = Math.sin(customer.walkTime * 10) * 0.12;
  save3D();
  turnZ(waddle); // penguins waddle side to side
  shape3D("ball", 0, 0.9, 0, 0.6, 0.85, 0.55, "#1c1c24");        // body
  shape3D("ball", 0, 0.85, 0.22, 0.42, 0.65, 0.38, "#ffffff");   // white belly
  shape3D("ball", 0, 1.85, 0, 0.4, 0.4, 0.4, "#1c1c24");         // head
  shape3D("ball", -0.14, 1.95, 0.32, 0.07, 0.08, 0.06, "#ffffff"); // eyes
  shape3D("ball", 0.14, 1.95, 0.32, 0.07, 0.08, 0.06, "#ffffff");
  save3D();
  move3D(0, 1.8, 0.35);
  turnX(Math.PI / 2);
  shape3D("cone", 0, 0, 0, 0.1, 0.3, 0.08, "#ffa000");           // beak
  restore3D();
  shape3D("box", 0, 1.45, 0, 0.75, 0.15, 0.6, "#e01b24");        // red scarf
  restore3D();
  shape3D("box", -0.2, 0.05, 0.2, 0.25, 0.1, 0.35, "#ffa000");   // feet
  shape3D("box", 0.2, 0.05, 0.2, 0.25, 0.1, 0.35, "#ffa000");
}

function drawKidCustomer(customer) {
  const swing = Math.sin(customer.walkTime * 12) * 0.25;
  shape3D("box", -0.18, 0.35, swing, 0.24, 0.7, 0.24, "#2c3e50"); // legs
  shape3D("box", 0.18, 0.35, -swing, 0.24, 0.7, 0.24, "#2c3e50");
  shape3D("box", 0, 1.1, 0, 0.75, 0.9, 0.5, customer.coat);       // puffy coat
  shape3D("ball", 0, 1.85, 0, 0.36, 0.36, 0.36, "#d9a37a");       // head
  shape3D("ball", -0.12, 1.9, 0.32, 0.05, 0.06, 0.05, "#111111"); // eyes
  shape3D("ball", 0.12, 1.9, 0.32, 0.05, 0.06, 0.05, "#111111");
  shape3D("ball", 0, 2.05, 0, 0.38, 0.25, 0.38, customer.coat);   // beanie
  shape3D("ball", 0, 2.35, 0, 0.12, 0.12, 0.12, "#ffffff");       // pom-pom
}

function drawSantaCustomer(customer) {
  const swing = Math.sin(customer.walkTime * 10) * 0.2;
  shape3D("box", -0.22, 0.3, swing, 0.28, 0.6, 0.3, "#1c1c24");   // black boots
  shape3D("box", 0.22, 0.3, -swing, 0.28, 0.6, 0.3, "#1c1c24");
  shape3D("ball", 0, 1.15, 0, 0.62, 0.7, 0.55, "#d62828");        // big red belly
  shape3D("box", 0, 1.05, 0, 1.2, 0.14, 1.05, "#1c1c24");         // belt
  shape3D("box", 0, 1.05, 0.53, 0.25, 0.18, 0.04, "#ffd700");     // buckle
  shape3D("ball", 0, 2.0, 0, 0.36, 0.36, 0.36, "#f5c9a0");        // head
  shape3D("ball", 0, 1.82, 0.18, 0.34, 0.3, 0.24, "#ffffff");     // fluffy beard
  shape3D("ball", 0, 2.0, 0.34, 0.07, 0.06, 0.06, "#ff9a8a");     // rosy nose
  shape3D("ball", -0.12, 2.1, 0.31, 0.05, 0.06, 0.05, "#111111"); // eyes
  shape3D("ball", 0.12, 2.1, 0.31, 0.05, 0.06, 0.05, "#111111");
  shape3D("box", 0, 2.28, 0, 0.78, 0.14, 0.78, "#ffffff");        // hat's white brim
  shape3D("cone", 0, 2.3, 0, 0.34, 0.75, 0.34, "#d62828");        // hat
  shape3D("ball", 0, 3.05, 0, 0.12, 0.12, 0.12, "#ffffff");       // pom-pom
}

function drawReindeerCustomer(customer) {
  const swing = Math.sin(customer.walkTime * 12) * 0.2;
  for (const [x, z, s] of [[-0.25, 0.45, swing], [0.25, 0.45, -swing], [-0.25, -0.45, -swing], [0.25, -0.45, swing]]) {
    shape3D("box", x, 0.4, z + s, 0.16, 0.8, 0.16, "#5a3a22");    // four legs
  }
  shape3D("box", 0, 1.05, 0, 0.7, 0.6, 1.3, "#8b5a2b");           // body
  shape3D("ball", 0, 1.05, -0.7, 0.12, 0.12, 0.12, "#f3e6d0");    // fluffy tail
  shape3D("box", 0, 1.5, 0.55, 0.3, 0.6, 0.3, "#8b5a2b");         // neck
  shape3D("ball", 0, 1.9, 0.7, 0.3, 0.28, 0.38, "#8b5a2b");       // head
  shape3D("ball", 0, 1.85, 1.05, 0.1, 0.1, 0.1, "#1c1c24");       // nose
  shape3D("ball", -0.14, 2.0, 0.95, 0.05, 0.06, 0.05, "#111111"); // eyes
  shape3D("ball", 0.14, 2.0, 0.95, 0.05, 0.06, 0.05, "#111111");
  for (const side of [-1, 1]) {
    shape3D("box", side * 0.2, 2.35, 0.6, 0.07, 0.5, 0.07, "#d9b98c");         // antlers
    shape3D("box", side * 0.32, 2.5, 0.6, 0.25, 0.07, 0.07, "#d9b98c");
    shape3D("ball", side * 0.3, 1.95, 0.58, 0.12, 0.06, 0.06, "#8b5a2b");      // ears
  }
  shape3D("box", 0, 1.3, 0.55, 0.38, 0.1, 0.38, "#e01b24");       // red collar
  shape3D("ball", 0, 1.2, 0.76, 0.08, 0.08, 0.08, "#ffd700", 0.4); // a little jingle bell
}

function drawCustomer(customer) {
  save3D();
  move3D(customer.x, 0, customer.z);
  turnY(customer.facing);
  if (customer.kind === "snowman") drawSnowmanCustomer(customer);
  if (customer.kind === "penguin") drawPenguinCustomer(customer);
  if (customer.kind === "kid") drawKidCustomer(customer);
  if (customer.kind === "santa") drawSantaCustomer(customer);
  if (customer.kind === "reindeer") drawReindeerCustomer(customer);
  // A customer who bought one holds it up happily.
  if (customer.cookie !== null) drawCookie(customer.cookie, 0, 1.5, 0.7, 0.4);
  restore3D();
}

function drawCustomers() {
  for (const counter of counters) counter.line.forEach(drawCustomer);
  leavingCustomers.forEach(drawCustomer);
}
