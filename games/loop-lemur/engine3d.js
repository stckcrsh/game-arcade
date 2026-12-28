// ============================================================
//  A tiny 3D drawing kit. You don't need to change this file.
//  It draws simple shapes (box, ball, cone, disc, wing) using WebGL,
//  which is how a web page talks to the graphics chip.
//
//  It works like stickers on a moving hand: move3D and turnX/Y/Z move
//  the "hand", and shapes get stuck wherever the hand is. save3D
//  remembers where the hand is and restore3D goes back there.
// ============================================================

const view3D = document.getElementById("world");
const gl = view3D.getContext("webgl2", { antialias: true });

const VERTEX_CODE = `#version 300 es
  in vec3 corner;
  in vec3 bakedBend;
  in vec4 bakedColor;
  uniform mat4 camera, shape;
  uniform vec4 color;
  uniform float glow, rounded, baked;
  out vec4 paint;
  out float shine, smoothSkin;
  out vec3 place;
  out vec3 bend;
  void main() {
    // Which way a ball's skin points here, so balls can look smooth instead of blocky.
    if (baked > 0.5) { // scenery that was glued together ahead of time
      bend = bakedBend;
      paint = vec4(bakedColor.rgb, 1.0);
      shine = bakedColor.a;
      smoothSkin = dot(bakedBend, bakedBend) > 0.0 ? 1.0 : 0.0;
    } else {
      bend = transpose(inverse(mat3(shape))) * corner;
      paint = color;
      shine = glow;
      smoothSkin = rounded;
    }
    vec4 spot = shape * vec4(corner, 1.0);
    place = spot.xyz;
    gl_Position = camera * spot;
  }`;

const PIXEL_CODE = `#version 300 es
  precision highp float;
  in vec3 place;
  in vec3 bend;
  in vec4 paint;
  in float shine, smoothSkin;
  uniform vec3 eye, sky;
  out vec4 result;
  void main() {
    // Work out which way this flat side is facing, so we can light it.
    vec3 facing = normalize(cross(dFdx(place), dFdy(place)));
    if (smoothSkin > 0.5) facing = normalize(bend);
    if (dot(facing, eye - place) < 0.0) facing = -facing;
    float sun = max(dot(facing, normalize(vec3(0.35, 0.9, 0.55))), 0.0);
    float edge = 1.0 - max(dot(facing, normalize(eye - place)), 0.0);
    vec3 lit = paint.rgb * mix(0.5 + 0.6 * sun + 0.08 * facing.y, 1.0, shine);
    lit += sky * pow(edge, 3.0) * 0.22 * (1.0 - shine); // a soft glow around the edges
    float haze = smoothstep(55.0, 120.0, distance(eye, place));
    result = vec4(mix(lit, sky, haze), paint.a);
  }`;

let cameraMatrix = null; // remembers the camera, so we can find spots on the flat screen
let drawInfo = null;   // where the graphics chip keeps our settings
const shapes3D = {};   // the saved shapes
let hand = null;       // where the next shape goes
let handStack = [];
let seeThrough = [];   // see-through shapes must be drawn last
const colorCache = {};

// ----- Matrix maths (a matrix is 16 numbers that move, turn and stretch things) -----
function multiply(a, b) {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      let sum = 0;
      for (let i = 0; i < 4; i++) sum += a[i * 4 + row] * b[col * 4 + i];
      out[col * 4 + row] = sum;
    }
  }
  return out;
}
function save3D() { handStack.push(hand); }
function restore3D() { hand = handStack.pop(); }
function move3D(x, y, z) { hand = multiply(hand, [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]); }
function stretch3D(x, y, z) { hand = multiply(hand, [x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1]); }
function turnX(a) { const c = Math.cos(a), s = Math.sin(a); hand = multiply(hand, [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]); }
function turnY(a) { const c = Math.cos(a), s = Math.sin(a); hand = multiply(hand, [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]); }
function turnZ(a) { const c = Math.cos(a), s = Math.sin(a); hand = multiply(hand, [c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]); }

// ----- Making the shapes out of triangles -----
function boxCorners() {
  const list = [];
  const h = 0.5;
  for (let axis = 0; axis < 3; axis++) {
    for (const side of [-h, h]) {
      for (const [u, v] of [[-h,-h],[h,-h],[h,h],[-h,-h],[h,h],[-h,h]]) {
        const p = [0, 0, 0];
        p[axis] = side;
        p[(axis + 1) % 3] = u;
        p[(axis + 2) % 3] = v;
        list.push(...p);
      }
    }
  }
  return list;
}
function ballCorners(rings = 8, slices = 14) {
  const list = [];
  const spot = (r, s) => {
    const up = Math.PI * r / rings, around = 2 * Math.PI * s / slices;
    return [Math.sin(up) * Math.cos(around), Math.cos(up), Math.sin(up) * Math.sin(around)];
  };
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < slices; s++) {
      const a = spot(r, s), b = spot(r + 1, s), c = spot(r + 1, s + 1), d = spot(r, s + 1);
      list.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  }
  return list;
}
function roundCorners(slices, tipHeight) { // a cone, or a flat disc if tipHeight is 0
  const list = [];
  for (let s = 0; s < slices; s++) {
    const a = 2 * Math.PI * s / slices, b = 2 * Math.PI * (s + 1) / slices;
    list.push(0, tipHeight, 0, Math.cos(a), 0, Math.sin(a), Math.cos(b), 0, Math.sin(b));
  }
  return list;
}
function wingCorners() {
  const edge = [[1.6,1.1],[3.6,0.1],[2.7,-0.4],[2.4,-1.3],[1.5,-0.9],[1,-1.7],[0,-1.1]];
  const list = [];
  for (let i = 0; i < edge.length - 1; i++) {
    list.push(0, 0, 0.7, edge[i][0], 0, edge[i][1], edge[i + 1][0], 0, edge[i + 1][1]);
  }
  return list;
}

function addShape(name, corners) {
  const box = gl.createVertexArray();
  gl.bindVertexArray(box);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  shapes3D[name] = { box, count: corners.length / 3, corners };
}

function setUp3D() {
  const program = gl.createProgram();
  for (const [kind, code] of [[gl.VERTEX_SHADER, VERTEX_CODE], [gl.FRAGMENT_SHADER, PIXEL_CODE]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "corner");
  gl.bindAttribLocation(program, 1, "bakedBend");
  gl.bindAttribLocation(program, 2, "bakedColor");
  gl.linkProgram(program);
  gl.useProgram(program);
  drawInfo = {};
  for (const name of ["camera", "shape", "color", "eye", "sky", "glow", "rounded", "baked"]) {
    drawInfo[name] = gl.getUniformLocation(program, name);
  }
  addShape("box", boxCorners());
  addShape("ball", ballCorners());
  addShape("smallball", ballCorners(5, 8)); // fewer triangles, for far away things
  addShape("cone", roundCorners(7, 1));
  addShape("disc", roundCorners(20, 0));
  addShape("wing", wingCorners());
  gl.enable(gl.DEPTH_TEST);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
}

// ----- Colors -----
function readColor(text) { // turns "#ff8800" into three numbers from 0 to 1
  if (!colorCache[text]) {
    const n = parseInt(text.slice(1), 16);
    colorCache[text] = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  return colorCache[text];
}

// ----- Drawing -----
// eye is where the camera is, target is what it looks at.
function startFrame(eye, target, skyColor) {
  const sharpness = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(view3D.clientWidth * sharpness));
  const height = Math.max(1, Math.round(view3D.clientHeight * sharpness));
  if (view3D.width !== width || view3D.height !== height) {
    view3D.width = width;
    view3D.height = height;
  }
  gl.viewport(0, 0, width, height);

  const sky = readColor(skyColor);
  gl.clearColor(sky[0], sky[1], sky[2], 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  const unit = (v) => { const l = Math.hypot(...v); return v.map((n) => n / l); };
  const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  const back = unit([eye[0]-target[0], eye[1]-target[1], eye[2]-target[2]]);
  const right = unit(cross([0, 1, 0], back));
  const up = cross(back, right);
  const look = [right[0],up[0],back[0],0, right[1],up[1],back[1],0, right[2],up[2],back[2],0,
                -dot(right,eye),-dot(up,eye),-dot(back,eye),1];
  const near = 1, far = 200, zoom = 1 / Math.tan(Math.PI / 8);
  const lens = [zoom * height / width,0,0,0, 0,zoom,0,0,
                0,0,(far+near)/(near-far),-1, 0,0,2*far*near/(near-far),0];

  cameraMatrix = multiply(lens, look);
  gl.uniformMatrix4fv(drawInfo.camera, false, cameraMatrix);
  gl.uniform3fv(drawInfo.eye, eye);
  gl.uniform3fv(drawInfo.sky, sky);
  hand = new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
  handStack = [];
  seeThrough = [];
}

function sendShape(item) {
  const shape = shapes3D[item.name];
  gl.bindVertexArray(shape.box);
  gl.uniformMatrix4fv(drawInfo.shape, false, item.matrix);
  gl.uniform4f(drawInfo.color, item.color[0], item.color[1], item.color[2], item.alpha);
  gl.uniform1f(drawInfo.glow, item.glow);
  gl.uniform1f(drawInfo.rounded, item.name.endsWith("ball") ? 1 : 0);
  gl.drawArrays(gl.TRIANGLES, 0, shape.count);
}

// Draw one shape. glow 1 means it shines, alpha 0.5 means half see-through.
function shape3D(name, x, y, z, sx, sy, sz, color, glow = 0, alpha = 1) {
  save3D();
  move3D(x, y, z);
  stretch3D(sx, sy, sz);
  const item = { name, matrix: hand, color: readColor(color), glow, alpha };
  restore3D();
  if (bakeList) bakeList.push(item);
  else if (alpha < 1) seeThrough.push(item);
  else sendShape(item);
}

function finishFrame() {
  gl.enable(gl.BLEND);
  gl.depthMask(false);
  seeThrough.forEach(sendShape);
  gl.depthMask(true);
  gl.disable(gl.BLEND);
}

// ----- Baking: glue lots of shapes that never change into ONE big shape. -----
// Sending one big shape is much faster than sending a thousand little ones,
// so the arena can have a huge crowd and still run smoothly.
let bakeList = null;
const bakedShapes = {};

function bake3D(name, drawThings) {
  bakeList = [];
  hand = new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
  drawThings();
  const items = bakeList;
  bakeList = null;

  let total = 0;
  for (const item of items) total += shapes3D[item.name].count;
  const numbers = new Float32Array(total * 10); // place (3), bend (3), color (3), glow (1)
  let at = 0;
  for (const item of items) {
    const m = item.matrix, corners = shapes3D[item.name].corners;
    const isBall = item.name.endsWith("ball");
    // How the matrix turns the skin direction (cross products of its columns).
    const n = [m[5]*m[10]-m[6]*m[9], m[6]*m[8]-m[4]*m[10], m[4]*m[9]-m[5]*m[8],
               m[9]*m[2]-m[10]*m[1], m[10]*m[0]-m[8]*m[2], m[8]*m[1]-m[9]*m[0],
               m[1]*m[6]-m[2]*m[5], m[2]*m[4]-m[0]*m[6], m[0]*m[5]-m[1]*m[4]];
    for (let i = 0; i < corners.length; i += 3) {
      const x = corners[i], y = corners[i + 1], z = corners[i + 2];
      for (let k = 0; k < 3; k++) numbers[at++] = m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k];
      let bx = 0, by = 0, bz = 0;
      if (isBall) {
        bx = n[0] * x + n[3] * y + n[6] * z; by = n[1] * x + n[4] * y + n[7] * z; bz = n[2] * x + n[5] * y + n[8] * z;
        const long = Math.hypot(bx, by, bz) || 1;
        bx /= long; by /= long; bz /= long;
      }
      numbers[at++] = bx; numbers[at++] = by; numbers[at++] = bz;
      numbers[at++] = item.color[0]; numbers[at++] = item.color[1]; numbers[at++] = item.color[2];
      numbers[at++] = item.glow;
    }
  }
  const box = gl.createVertexArray();
  gl.bindVertexArray(box);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, numbers, gl.STATIC_DRAW);
  [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(([slot, size, offset]) => {
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 40, offset);
  });
  bakedShapes[name] = { box, count: total };
}

function drawBaked(name, x = 0, y = 0, z = 0) {
  const shape = bakedShapes[name];
  gl.bindVertexArray(shape.box);
  gl.uniformMatrix4fv(drawInfo.shape, false, [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]);
  gl.uniform1f(drawInfo.baked, 1);
  gl.drawArrays(gl.TRIANGLES, 0, shape.count);
  gl.uniform1f(drawInfo.baked, 0);
}
