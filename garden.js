// A garden made of text for the 404 page. Everything is drawn onto a grid of
// characters, a few times a second. Click or tap to plant a flower.
//
// The garden follows the visitor's own clock: the sun crosses during the day,
// flowers close at dusk, and fireflies come out at night. To see another time,
// add an hour to the address, like /garden?hour=21

// Change these to adjust the garden
const FRAMES_PER_SECOND = 12;
const GROWING_TIME = 2.6;      // seconds for one flower to grow
const PLANTING_SPREAD = 2.2;   // seconds between the first flower sprouting and the last
const SNAIL_TIME = 60;         // seconds for the snail to cross the page
const BUG_EVERY = 16;          // seconds between visits from the bug
const SUNRISE = 6;             // hours, on a 24-hour clock
const SUNSET = 19;
const MOST_ROWS = 25;          // height of the garden, in lines of text
const MOST_PLANTED = 40;       // after this many, the oldest planted flower goes

// Each flower: how it's drawn, and which column its stem grows from
const FLOWERS = {
  daisy:     { stem: 2, head: [" @@@", "@@o@@", " @@@"] },
  smile:     { stem: 2, head: ["\\ | /", "=(_)=", "/ | \\"] },
  puff:      { stem: 2, head: [" ooo", "oo*oo", " ooo"] },
  star:      { stem: 2, head: [" * *", "* O *", " * *"] },
  small:     { stem: 1, head: [" ,", "(o)", "'|'"] },
  tulip:     { stem: 1, head: ["/\\/\\", "\\__/"] },
  rose:      { stem: 1, head: [".-.", "(@)", "'-'"] },
  dandelion: { stem: 2, head: ["\\.|./", "-(:)-", "/'|'\\"] },
  big:       { stem: 4, head: ["  .-'-.", " ( \\|/ )", "( --O-- )", " ( /|\\ )", "  '-.-'"] },
  tuft:      { stem: 1, head: ["{*}"] },
};

// How they look asleep. Dandelions stay up all night.
const CLOSED = { stem: 1, head: [" ^", "(|)"] };
const CLOSED_FLOWERS = {
  daisy: CLOSED,
  puff: CLOSED,
  star: CLOSED,
  rose: CLOSED,
  tulip: { stem: 1, head: [" ,", "(|)"] },
  smile: { stem: 2, head: ["\\ | /", "=(-)=", "/ | \\"] },
  small: { stem: 0, head: ["()"] },
  tuft:  { stem: 0, head: ["{}"] },
  big:   { stem: 2, head: [" .^.", "( | )", " \\|/"] },
};

const SUN = [
  "   \\  |  /",
  " `.  .-.  .'",
  " -- (   ) --",
  " .'  `-'  `.",
  "   /  |  \\",
];
const MOON = [
  "  _.._",
  ".' .-'`",
  "/  /",
  "|  |",
  "\\  \\",
  "'._'-._",
];
const SMALL_SUN = ["\\ | /", "- O -", "/ | \\"];
const SMALL_MOON = [" .-", "(", " `-"];

// [flower, column, stem height]. The pattern repeats on very wide screens.
const FRONT_ROW = [
  ["daisy", 4, 5], ["tulip", 11, 3], ["big", 18, 8], ["small", 25, 3],
  ["puff", 32, 7], ["smile", 39, 3], ["rose", 45, 6], ["star", 51, 3],
  ["dandelion", 58, 7], ["tulip", 64, 2], ["daisy", 69, 5], ["big", 79, 7],
  ["small", 86, 2], ["puff", 92, 5], ["star", 99, 8], ["smile", 105, 2],
];
const BACK_ROW = [
  ["tuft", 11, 8], ["small", 28, 9], ["tuft", 41, 8], ["tuft", 54, 10],
  ["small", 63, 6], ["tuft", 73, 9], ["tuft", 86, 6], ["small", 95, 9],
];
const PATTERN_WIDTH = 109;

const WINGS = ["}|{", ">8<"];
const BUG = ". . ' . . (|||)8<";
const SNAIL = "_@_/";
const SLEEPING_SNAIL = "_@_";

const garden = document.querySelector(".garden");
const backLayer = document.querySelector(".garden-back");
const frontLayer = document.querySelector(".garden-front");
const message = document.querySelector(".garden-message");
const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let columns = 0;
let rows = 0;
let ground = 0;               // the row the grass grows on top of
let characterWidth = 0;
let flowers = [];
let plantedFlowers = [];
let butterflies = [];
let petals = [];
let stars = [];
let fireflies = [];
let snailColumn = null;
let time = 0;                 // seconds since the garden started

const hourInAddress = new URLSearchParams(window.location.search).get("hour");
let chosenHour = hourInAddress === null || hourInAddress === "" ? null : Number(hourInAddress);

// Always gives the same "random" number (0 to 1) for the same input
function scatter(number) {
  const value = Math.sin(number * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function randomBetween(low, high) {
  return low + Math.random() * (high - low);
}


/* ===== Time of day ===== */

// 0 to 24, where 13.5 is half past one in the afternoon
function getHour() {
  if (Number.isFinite(chosenHour)) return ((chosenHour % 24) + 24) % 24;
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60;
}

// 0 in the day, 1 at night, and in between around sunrise and sunset
function getDarkness() {
  const hour = getHour();
  const gettingLight = (hour - (SUNRISE - 1)) / 2.5;
  const gettingDark = (hour - (SUNSET - 1.5)) / 2.5;
  const light = Math.min(1, Math.max(0, gettingLight)) - Math.min(1, Math.max(0, gettingDark));
  return 1 - light;
}

// Flowers close one by one as it gets dark, and open one by one in the morning
function getShape(flower) {
  const bedtime = 0.3 + scatter(flower.column + 70) * 0.5;
  const isAsleep = getDarkness() > bedtime;
  return (isAsleep && CLOSED_FLOWERS[flower.kind]) || FLOWERS[flower.kind];
}


/* ===== Setting up ===== */

function measure() {
  const ruler = document.createElement("span");
  ruler.textContent = "~".repeat(100);
  frontLayer.replaceChildren(ruler);
  const box = ruler.getBoundingClientRect();
  const lineHeight = parseFloat(getComputedStyle(frontLayer).lineHeight);
  frontLayer.textContent = "";

  characterWidth = box.width / 100;
  columns = Math.max(20, Math.floor((window.innerWidth - 16) / characterWidth));

  const room = window.innerHeight - message.getBoundingClientRect().bottom - 16;
  rows = Math.max(8, Math.min(MOST_ROWS, Math.floor(room / lineHeight)));
  ground = rows - 2;
}

function makeFlower(kind, column, height, layer, startsAt) {
  const headHeight = FLOWERS[kind].head.length;
  const tallest = Math.max(1, ground - headHeight - 1);
  return { kind, column, height: Math.min(height, tallest), layer, startsAt };
}

function growRow(pattern, layer) {
  const row = [];
  for (let offset = 0; offset < columns; offset += PATTERN_WIDTH) {
    pattern.forEach(([kind, place, height]) => {
      const column = place + offset;
      const { stem, head } = FLOWERS[kind];
      const width = Math.max(...head.map((line) => line.length));
      const fits = column - stem >= 0 && column - stem + width <= columns;
      if (!fits) return;
      const startsAt = 0.2 + scatter(column + (layer === "back" ? 500 : 0)) * PLANTING_SPREAD;
      row.push(makeFlower(kind, column, height, layer, startsAt));
    });
  }
  return row;
}

function setUp() {
  measure();
  flowers = [...growRow(BACK_ROW, "back"), ...growRow(FRONT_ROW, "front")];
  plantedFlowers = plantedFlowers.filter((flower) => flower.column < columns);

  // Fewer butterflies on short screens, like a phone on its side
  const mostButterflies = rows < 16 ? 4 : 12;
  const howMany = Math.max(3, Math.min(mostButterflies, Math.round(columns / 11)));
  butterflies = Array.from({ length: howMany }, (_, index) => {
    const comesFromLeft = index % 2 === 0;
    return {
      x: comesFromLeft ? -4 - index * 2 : columns + 4 + index * 2,
      y: randomBetween(0, ground * 0.5),
      speed: randomBetween(5, 8),
      wingOffset: index,
      bedtime: 0.25 + scatter(index + 30) * 0.4,
      waitsUntil: 2.5 + index * 0.35,
      restsUntil: 0,
      flower: null,
      target: null,
    };
  });

  petals = Array.from({ length: Math.round(columns / 11) }, (_, index) => ({
    x: scatter(index + 40) * columns,
    y: scatter(index + 80) * ground,
    speed: 0.5 + scatter(index + 120) * 0.7,
    character: "*'.,"[index % 4],
  }));

  stars = Array.from({ length: Math.round(columns * 0.4) }, (_, index) => ({
    x: Math.floor(scatter(index + 200) * columns),
    y: Math.floor(scatter(index + 340) * ground * 0.5),
    character: ".'*+."[index % 5],
    comesOutAt: 0.4 + scatter(index + 480) * 0.55,
    layer: index % 4 === 0 ? "front" : "back",
  }));

  fireflies = Array.from({ length: Math.max(4, Math.round(columns / 8)) }, (_, index) => ({
    x: scatter(index + 620) * columns,
    y: ground * (0.4 + scatter(index + 760) * 0.45),
    phase: scatter(index + 900) * 20,
    comesOutAt: 0.45 + scatter(index + 1040) * 0.5,
  }));

  snailColumn = null;

  // Without motion, everything is already in bloom and the butterflies are out
  if (lessMotion.matches) {
    time = 1000;
    butterflies.forEach((butterfly, index) => {
      butterfly.x = ((index + 0.5) / howMany) * columns;
      butterfly.y = Math.floor(scatter(index + 7) * Math.max(1, ground - 13));
    });
  }
}


/* ===== Drawing ===== */

let backGrid = [];
let frontGrid = [];

function clearGrids() {
  const emptyGrid = () => Array.from({ length: rows }, () => Array(columns).fill(" "));
  backGrid = emptyGrid();
  frontGrid = emptyGrid();
}

function drawCharacter(character, x, y, layer = "front") {
  if (x < 0 || x >= columns || y < 0 || y >= rows) return;
  if (layer === "back") {
    backGrid[y][x] = character;
    frontGrid[y][x] = " ";  // far flowers still hide the sun and moon
  } else {
    frontGrid[y][x] = character;
    backGrid[y][x] = " ";   // things in front hide what's behind them
  }
}

function drawText(text, x, y, layer) {
  const firstCharacter = text.search(/\S/);
  for (let index = firstCharacter; index < text.length; index++) {
    drawCharacter(text[index], x + index, y, layer);
  }
}

// How far the breeze pushes something: -1, 0 or 1 columns.
// The wave travels across the page, so flowers lean one after another.
function getBreeze(column) {
  if (lessMotion.matches) return 0;
  const wave = Math.sin(time * 0.9 - column * 0.09) + 0.4 * Math.sin(time * 0.37 + column * 0.05);
  if (wave > 0.85) return 1;
  if (wave < -1.05) return -1;
  return 0;
}

function getGrowth(flower) {
  return Math.min(1, Math.max(0, (time - flower.startsAt) / GROWING_TIME));
}

function getLean(flower) {
  const canLean = flower.height >= 3 && getGrowth(flower) === 1;
  return canLean ? getBreeze(flower.column) : 0;
}

function drawFlower(flower) {
  const { column, height, layer } = flower;
  const growth = getGrowth(flower);
  if (growth === 0) return;

  // The stem grows for the first 70% of the time, then the flower opens
  const stemHeight = Math.max(1, Math.round(height * Math.min(1, growth / 0.7)));
  const lean = getLean(flower);
  const bendsAt = Math.ceil(height / 2) + 1;

  for (let step = 1; step <= stemHeight; step++) {
    const y = ground - step;
    if (lean !== 0 && step === bendsAt) {
      drawCharacter(lean > 0 ? "/" : "\\", column + (lean > 0 ? 1 : 0) - (lean < 0 ? 1 : 0), y, layer);
    } else {
      drawCharacter("|", column + (step > bendsAt ? lean : 0), y, layer);
    }
  }

  // Leaves, from the bottom up
  if (stemHeight >= 2) {
    drawCharacter("\\", column - 1, ground - 1, layer);
    drawCharacter("/", column + 1, ground - 1, layer);
  }
  if (stemHeight >= 3) drawCharacter("/", column + 2, ground - 2, layer);
  if (stemHeight >= 4) drawCharacter("\\", column - 2, ground - 2, layer);
  if (stemHeight >= 6) {
    const isOnRight = column % 2 === 1;
    drawCharacter(isOnRight ? "/" : "\\", column + (isOnRight ? 1 : -1), ground - 4, layer);
  }

  const { stem, head } = getShape(flower);
  const topOfStem = ground - stemHeight - 1;

  if (growth < 0.7) {
    drawCharacter(".", column, topOfStem, layer);
  } else if (growth < 0.82) {
    drawCharacter("o", column, topOfStem, layer);
  } else if (growth < 0.94) {
    drawText("(o)", column - 1, topOfStem, layer);
  } else {
    head.forEach((line, index) => {
      drawText(line, column - stem + lean, topOfStem - head.length + 1 + index, layer);
    });
  }
}

function drawGround() {
  for (let x = 0; x < columns; x++) {
    drawCharacter(scatter(x) > 0.85 ? "^" : "~", x, ground);

    const soil = scatter(x + 900);
    if (soil < 0.2) drawCharacter(",'.`"[Math.floor(soil * 20)], x, ground + 1);

    // Blades of grass appear first, and bend in the breeze
    const hasGrass = scatter(x + 300) < 0.5 && time > scatter(x + 600) * 2;
    if (hasGrass) {
      const blade = ["\\", "|", "/"][1 + getBreeze(x)];
      const isShort = scatter(x + 1200) < 0.4;
      drawCharacter(isShort ? "," : blade, x, ground - 1);
    }
  }
}


/* ===== Sky ===== */

// The sun and moon rise on the left, arc over the garden and set on the right,
// sinking behind the flowers. "progress" is 0 at rising and 1 at setting.
function drawInSky(picture, progress) {
  const width = Math.max(...picture.map((line) => line.length));
  const horizon = ground - 2;
  const x = Math.round(progress * (columns - width));
  const y = Math.round(horizon * (1 - Math.sin(Math.PI * progress) ** 0.7));
  picture.forEach((line, index) => {
    if (y + index < ground) drawText(line, x, y + index);
  });
}

function drawSky() {
  const hour = getHour();
  const darkness = getDarkness();
  const isShort = rows < 16 || columns < 60;

  stars.forEach((star, index) => {
    const isTwinkling = !lessMotion.matches && Math.sin(time * 0.8 + index * 2.4) > 0.93;
    if (darkness < star.comesOutAt || isTwinkling) return;
    drawCharacter(star.character, star.x, star.y, star.layer);
  });

  if (hour >= SUNRISE && hour < SUNSET) {
    drawInSky(isShort ? SMALL_SUN : SUN, (hour - SUNRISE) / (SUNSET - SUNRISE));
  } else {
    const nightLength = 24 - SUNSET + SUNRISE;
    drawInSky(isShort ? SMALL_MOON : MOON, ((hour - SUNSET + 24) % 24) / nightLength);
  }
}


/* ===== Creatures ===== */

function getLandingSpot(flower) {
  const headHeight = getShape(flower).head.length;
  return {
    x: flower.column + getLean(flower),
    y: ground - flower.height - headHeight - 1,
  };
}

function chooseNextStop(butterfly) {
  // At night butterflies leave by the nearest side
  if (getDarkness() > butterfly.bedtime) {
    butterfly.flower = null;
    butterfly.target = { x: butterfly.x < columns / 2 ? -6 : columns + 6, y: butterfly.y };
    return;
  }

  const taken = butterflies.map((other) => other.flower);
  const openFlowers = [...flowers, ...plantedFlowers].filter(
    (flower) => flower.layer === "front" && getGrowth(flower) === 1 &&
      !taken.includes(flower) && getLandingSpot(flower).y >= 0
  );

  if (openFlowers.length > 0 && Math.random() < 0.45) {
    butterfly.flower = openFlowers[Math.floor(Math.random() * openFlowers.length)];
    butterfly.target = getLandingSpot(butterfly.flower);
  } else {
    butterfly.flower = null;
    butterfly.target = {
      x: randomBetween(3, columns - 3),
      y: randomBetween(0, Math.max(1, ground - 9)),
    };
  }
}

function moveButterfly(butterfly, seconds) {
  if (time < butterfly.waitsUntil) return;

  const isAway = butterfly.x < -3 || butterfly.x > columns + 3;
  const isBedtime = getDarkness() > butterfly.bedtime;
  if (isBedtime && isAway) {
    butterfly.target = null;
    butterfly.restsUntil = 0;
    return;
  }
  const isHeadingOff = butterfly.target && (butterfly.target.x < 0 || butterfly.target.x > columns);
  if (isBedtime !== Boolean(isHeadingOff)) {
    butterfly.target = null;
    butterfly.restsUntil = 0;
  }

  if (time < butterfly.restsUntil) {
    const spot = getLandingSpot(butterfly.flower);
    butterfly.x = spot.x;
    butterfly.y = spot.y;
    return;
  }

  const justFinishedResting = butterfly.restsUntil > 0;
  if (justFinishedResting) {
    butterfly.restsUntil = 0;
    butterfly.target = null;
  }
  if (!butterfly.target) chooseNextStop(butterfly);

  const acrossLeft = butterfly.target.x - butterfly.x;
  const downLeft = butterfly.target.y - butterfly.y;
  // Characters are about twice as tall as they are wide
  const distance = Math.hypot(acrossLeft, downLeft * 2);
  const step = butterfly.speed * seconds;

  if (distance <= step) {
    if (butterfly.flower) {
      butterfly.restsUntil = time + randomBetween(3, 7);
    } else {
      butterfly.target = null;
    }
    return;
  }

  butterfly.x += (acrossLeft / distance) * step;
  butterfly.y += (downLeft / distance) * step;
}

function drawButterfly(butterfly) {
  if (lessMotion.matches && getDarkness() > butterfly.bedtime) return;

  const isResting = time < butterfly.restsUntil;
  const flapsPerSecond = isResting ? 0.8 : 5;
  const wings = lessMotion.matches
    ? WINGS[butterfly.wingOffset % 2]
    : WINGS[Math.floor(time * flapsPerSecond + butterfly.wingOffset) % 2];
  const flutter = isResting || lessMotion.matches
    ? 0
    : Math.sin(time * 3 + butterfly.wingOffset * 2) * 0.8;

  const y = Math.max(0, Math.round(butterfly.y + flutter));
  drawText(wings, Math.round(butterfly.x) - 1, y);
}

function drawPetals(seconds) {
  petals.forEach((petal, index) => {
    petal.y += petal.speed * seconds;
    petal.x += (0.8 + Math.sin(time + petal.speed * 9)) * seconds;

    if (petal.y >= ground - 1) {
      petal.y = 0;
      petal.x = randomBetween(0, columns);
    }
    const isOut = time > 3.5 && getDarkness() < 0.3 + scatter(index) * 0.5;
    const x = Math.round(petal.x);
    const y = Math.floor(petal.y);
    const isFree = frontGrid[y]?.[x] === " ";
    if (isOut && isFree) drawCharacter(petal.character, x, y);
  });
}

function drawBug() {
  const flightTime = 9;
  const intoFlight = (time - 5) % BUG_EVERY;
  if (time < 5 || intoFlight > flightTime || lessMotion.matches) return;
  if (getDarkness() > 0.5) return;

  const distance = columns + BUG.length * 2;
  const x = Math.round((intoFlight / flightTime) * distance) - BUG.length;
  const y = Math.max(0, Math.round(ground * 0.3 + Math.sin(intoFlight * 1.8) * 1.5));
  drawText(BUG, x, y);
}

// The snail walks by day and sleeps where it is at night
function drawSnail(seconds) {
  const isAsleep = getDarkness() > 0.75;
  const isOffPage = snailColumn === null || snailColumn < 0;

  if (snailColumn === null) snailColumn = lessMotion.matches ? columns * 0.68 : -SNAIL.length;
  if (isAsleep && isOffPage) snailColumn = Math.floor(columns * 0.68);

  if (isAsleep) {
    const x = Math.floor(snailColumn);
    drawText(SLEEPING_SNAIL, x, ground - 1);
    const howManyZs = lessMotion.matches ? 3 : Math.floor(time * 0.9) % 4;
    ["z", "z", "Z"].slice(0, howManyZs).forEach((letter, index) => {
      drawCharacter(letter, x + 3 + index, ground - 2 - index);
    });
    return;
  }

  snailColumn += (columns / SNAIL_TIME) * seconds;
  if (snailColumn > columns) snailColumn = -SNAIL.length;
  drawText(SNAIL, Math.floor(snailColumn), ground - 1);
}

function drawFireflies() {
  const darkness = getDarkness();

  fireflies.forEach((firefly) => {
    if (darkness < firefly.comesOutAt) return;

    // Each one drifts in a slow loop and glows on and off
    const drift = lessMotion.matches ? 0 : time;
    const x = Math.round(firefly.x + Math.sin(drift * 0.35 + firefly.phase) * 5);
    const y = Math.round(firefly.y + Math.sin(drift * 0.5 + firefly.phase * 2) * 2);
    const glow = Math.sin(drift * 1.6 + firefly.phase * 3);

    if (glow > 0.6) drawText("(*)", x - 1, y);
    else if (glow > 0) drawCharacter("*", x, y);
    else if (glow > -0.35) drawCharacter(".", x, y);
  });
}


/* ===== Putting it together ===== */

function drawGarden(seconds) {
  clearGrids();
  drawSky();
  flowers.filter((flower) => flower.layer === "back").forEach(drawFlower);
  drawGround();
  flowers.filter((flower) => flower.layer === "front").forEach(drawFlower);
  plantedFlowers.forEach(drawFlower);
  drawPetals(seconds);
  drawFireflies();
  drawSnail(seconds);
  drawBug();
  butterflies.forEach((butterfly) => {
    if (!lessMotion.matches) moveButterfly(butterfly, seconds);
    drawButterfly(butterfly);
  });

  const toText = (grid) => grid.map((row) => row.join("")).join("\n");
  backLayer.textContent = toText(backGrid);
  frontLayer.textContent = toText(frontGrid);
}

let lastFrame = 0;

function animate(now) {
  if (lessMotion.matches) return;
  requestAnimationFrame(animate);

  const seconds = (now - lastFrame) / 1000;
  if (seconds < 1 / FRAMES_PER_SECOND) return;
  lastFrame = now;

  // After switching tabs, carry on from where the garden was
  const step = Math.min(seconds, 0.25);
  time += step;
  drawGarden(step);
}

function start() {
  setUp();
  drawGarden(0);
  lastFrame = performance.now();
  requestAnimationFrame(animate);
}

document.addEventListener("click", (event) => {
  if (event.target.closest("a")) return;

  const left = frontLayer.getBoundingClientRect().left;
  const column = Math.floor((event.clientX - left) / characterWidth);
  if (column < 0 || column >= columns) return;

  const kinds = Object.keys(FLOWERS);
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  const height = Math.round(randomBetween(2, 9));
  const startsAt = lessMotion.matches ? 0 : time;

  plantedFlowers.push(makeFlower(kind, column, height, "front", startsAt));
  if (plantedFlowers.length > MOST_PLANTED) plantedFlowers.shift();
  if (lessMotion.matches) drawGarden(0);
});

// Phones fire "resize" when the address bar hides, so only a new width replants
let lastWidth = window.innerWidth;
window.addEventListener("resize", () => {
  if (window.innerWidth === lastWidth) return;
  lastWidth = window.innerWidth;
  setUp();
  drawGarden(0);
});

lessMotion.addEventListener("change", start);

document.fonts.ready.then(start);
