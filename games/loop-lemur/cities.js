// ===== ALL THE CITIES: change these to redesign them! =====
// plan is a map of the city seen from above. Each number is how tall a building is.
// 0 means a park. Keep a building in row 4, column 4, because the hero starts on it.
// toasters is where the 10 toasters live: [row, column], counting from 0.
const cities = [
  {
    name: "Moonlight City", gravity: 1, balloonHeight: 27,
    plan: [
      [12, 16,  9, 18, 11, 14],
      [ 8, 19, 13,  7, 16,  0],
      [17, 10, 32, 14,  9, 18],
      [11, 15,  8, 10, 19, 12],
      [ 0, 18, 12, 16,  8, 15],
      [14,  9, 17, 11, 13, 10],
    ],
    toasters: [[4, 2], [3, 4], [2, 1], [1, 3], [1, 5], [2, 4], [4, 0], [5, 5], [0, 2], [4, 4]],
    walls: ["#7d6fc0", "#4f8fa8", "#b0688e", "#5f78c4", "#a8785f", "#5f9c8a"],
    horizon: "#6f62b0", skyTop: "#1a1c48", stars: 130, skyBall: "#fff3c9", skyBallSpots: "#ecdba6",
    sea: "#3f6fb5", land: "#5aa574", road: "#565a84", sidewalk: "#a39fc4", park: "#5fb87e", roofEdge: "#f1dcae",
    windows: ["#ffe08a", "#9fe8ff"], darkWindow: "#39406f", windowGlow: 0.9,
    plants: "tree", toasterColor: "#c4ccd8",
  },
  {
    name: "Sunny Beach", gravity: 1, balloonHeight: 24,
    plan: [
      [ 7, 10,  0,  9,  6,  8],
      [11,  6, 14,  8,  0, 10],
      [ 0,  9,  7, 12, 10,  6],
      [ 8, 13,  0,  9,  7, 11],
      [10,  7, 11,  6, 22,  0],
      [ 6,  0,  9, 10,  8,  7],
    ],
    toasters: [[2, 2], [3, 4], [3, 2], [1, 1], [1, 4], [4, 5], [5, 1], [5, 3], [0, 0], [2, 0]],
    walls: ["#ff9d8a", "#fff0cf", "#6fd0c8", "#ffd36e", "#f7b3cf", "#9fc9f5"],
    horizon: "#bfe8f7", skyTop: "#3f95dd", stars: 0, skyBall: "#fff6b0", skyBallSpots: "#fff6b0",
    sea: "#2fb4cf", land: "#f0dca0", road: "#b7ab98", sidewalk: "#f7eccb", park: "#f5e2a8", roofEdge: "#ffffff",
    windows: ["#5fb0d8", "#8fd4ee"], darkWindow: "#3f86b0", windowGlow: 0.2,
    plants: "palm", toasterColor: "#ffc2b0",
  },
  {
    name: "Snow Town", gravity: 1, balloonHeight: 27,
    plan: [
      [ 9, 13,  7, 15,  0, 11],
      [16,  8, 12,  9, 14,  7],
      [10,  0, 18,  7, 11, 15],
      [13,  9, 14, 11,  8, 10],
      [ 7, 17,  0, 12, 28,  9],
      [12, 10,  8, 16,  7, 13],
    ],
    toasters: [[3, 2], [2, 3], [4, 2], [2, 1], [0, 4], [1, 5], [5, 4], [4, 0], [1, 1], [0, 2]],
    walls: ["#b5605a", "#8a6a58", "#5d8a78", "#c98a5a", "#6d7fa8", "#a8505f"],
    horizon: "#cfdcf0", skyTop: "#6a8ccb", stars: 0, skyBall: "#ffffff", skyBallSpots: "#eef4ff",
    sea: "#8fc4e8", land: "#f4f8ff", road: "#a9b6cf", sidewalk: "#e6edf8", park: "#ffffff", roofEdge: "#ffffff",
    windows: ["#ffd98a", "#ffc36b"], darkWindow: "#54617f", windowGlow: 0.8,
    plants: "pine", toasterColor: "#a8dcf0", snow: true,
  },
  {
    name: "Star Station", gravity: 0.55, balloonHeight: 35, // low gravity makes everything floaty!
    plan: [
      [18, 24, 12, 26, 15, 20],
      [10, 21,  0, 17, 25, 13],
      [23, 14, 27, 11, 19, 24],
      [16, 25, 13, 18, 10, 22],
      [21, 24, 44, 11, 16,  0],
      [ 0, 19, 15, 22, 12, 26],
    ],
    toasters: [[3, 2], [2, 3], [3, 4], [1, 2], [4, 1], [4, 5], [1, 0], [5, 0], [0, 2], [5, 4]],
    walls: ["#8f9ab8", "#6a74a8", "#9a7fc4", "#5f9fb5", "#b8b2cc", "#7a68ad"],
    horizon: "#3b2a63", skyTop: "#070616", stars: 420, skyBall: "#ff9d6b", skyBallSpots: "#ffbf8f", skyRing: "#ffe0a8",
    sea: "#0d0b22", land: "#77728f", road: "#3f3d5c", sidewalk: "#8d8aa8", park: "#5a5678", roofEdge: "#6ff0e0",
    windows: ["#6ff0e0", "#ff8fe0"], darkWindow: "#23224a", windowGlow: 1,
    plants: "crystal", toasterColor: "#b6f08a",
  },
];
