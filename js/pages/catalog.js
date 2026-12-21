// catalog.js: the list of all coloring pages.
// Each page names the parts it uses, so every page is the same every time it opens.
import { startPage, page, region, part, line, dot, moving, rect, circle, ellipse, poly, smooth, star, heart, scallop, leaf, tube, polar, wavyTop, place } from './svg.js';
import * as Scenery from './scenery.js';
import * as Animals from './animals.js';
import * as Flowers from './flowers.js';
import * as Dolls from './dolls.js';

// ---------- names for voice coloring ----------
// Every drawing helper names what it draws, so "color the house red" works on every page.
// The name comes from the function's name (hotAirBalloon -> "hot air balloon") unless it is
// listed below. null means "don't name it" (its insides are named instead, or it isn't a picture).
function nameAll(mod, names = {}) {
  return Object.fromEntries(Object.entries(mod).map(([key, fn]) => {
    if (typeof fn !== 'function' || names[key] === null) return [key, fn];
    const name = names[key] || key.replace(/[A-Z]/g, (c) => ' ' + c.toLowerCase());
    return [key, (...args) => part(name, fn(...args))];
  }));
}
const S = nameAll(Scenery, {
  petal: null, moonAndStars: null, grassTufts: null, ground: 'ground|grass', backHill: 'hill', palm: 'palm tree|tree',
  smallFlower: 'flower', campfire: 'campfire', sea: 'sea|water|ocean', sand: 'sand|beach', boat: 'boat|sailboat',
  bubbles: 'bubble', hotAirBalloon: 'hot air balloon', bunting: 'flag|bunting', windowFrame: 'window', snowflakes: 'snowflake',
  swingSet: 'swing', beachBall: 'beach ball|ball', umbrellaBeach: 'umbrella', heartShape: 'heart', cake: 'cake|birthday cake',
  lighthouse: 'lighthouse', rainbow: 'rainbow', tent: 'tent', seaweed: 'seaweed', starfish: 'starfish|star fish',
});
const A = nameAll(Animals, {
  cat: 'cat|kitty|kitten', dog: 'dog|puppy', fish: 'fish|goldfish', bunny: 'bunny|rabbit', seaStar: 'starfish',
  yarn: 'yarn|ball of yarn', ballToy: 'ball', carrotPatch: 'carrot', branch: null,
});
const F = nameAll(Flowers, {
  daisy: 'daisy|flower', sunflower: 'sunflower|flower', tulip: 'tulip|flower', rose: 'rose|flower', bell: 'bluebell|bell|flower',
  lotus: 'lotus|flower', fivePetal: 'flower', stemFlower: null, leafPair: 'leaf', ribbon: 'ribbon|bow', wateringCan: 'watering can|can',
  windowBox: 'window box|box|planter', basket: 'basket', pot: 'pot|flower pot', vase: 'vase',
});
const { doll } = nameAll(Dolls, { doll: 'doll|girl' });

// ---------- backgrounds used by several pages ----------

const park = (o = {}) => S.sky() + (o.sun === false ? '' : S.sun(90, 90, 36)) + S.cloud(330, 80, 0.8) + S.cloud(640, 120, 0.7, 2) +
  S.ground(470) + (o.tree === false ? '' : S.tree(o.treeX ?? 680, 500, 0.9)) + S.grassTufts(560, [80, 160, 520, 740]);
const room = () => S.wall(450) + S.floor(450) + S.windowFrame(530, 90, 180, 150) + S.rug(400, 540, 420);
const night = () => S.sky() + S.moonAndStars() + S.ground(480);
const beach = () => S.sky() + S.sun(700, 80, 34) + S.sea(330) + S.sand(440);
const snowy = () => S.sky() + S.cloud(150, 90, 0.8) + part('snow|ground', region(wavyTop(-20, 820, 470, 4, 14, 620))) +
  S.tree(90, 500, 0.8, 'pine') + S.tree(720, 500, 0.9, 'pine', 1) +
  S.snowflakes([[200, 200, 12], [600, 160, 14], [320, 120, 10], [500, 260, 11], [700, 300, 10], [120, 330, 12]]);
const stage = () => S.wall(470) + part('stage|floor', S.floor(470)) + line('M-10 520H810M-10 570H810') +
  part('curtain', moving(region(smooth([[-20, -20], [150, -20], [110, 200], [140, 480], [-20, 480]])), 'swing', { cx: 60, cy: -20, amp: 1.5, speed: 0.5 }) +
  moving(region(smooth([[820, -20], [650, -20], [690, 200], [660, 480], [820, 480]])), 'swing', { cx: 740, cy: -20, amp: 1.5, speed: 0.5, phase: 1 }) +
  region('M-10 -10H810V60' + wavyBottom()));
function wavyBottom() {
  let d = '';
  for (let x = 810; x > -10; x -= 82) d += `Q${x - 41} 100 ${x - 82} 60`;
  return d + 'Z';
}
const garden = () => S.sky() + S.sun(700, 80, 32) + S.ground(470, 10) + S.fence(500) +
  F.stemFlower(60, 590, 110, (x, y) => F.daisy(x, y, 26, 10), { leaves: 1 }) +
  F.stemFlower(740, 590, 120, (x, y) => F.tulip(x, y, 0.6), { leaves: 1, phase: 1 });
const rainy = () => S.sky() + S.cloud(160, 70, 1.1) + S.cloud(520, 60, 1.2, 1) + S.ground(480, 10) +
  part('raindrop|rain|drop', [[100, 200], [250, 160], [600, 180], [700, 260], [150, 330], [660, 380], [320, 250]].map(([x, y], i) =>
    moving(region(`M${x} ${y - 16}C${x + 8} ${y - 4} ${x + 10} ${y + 2} ${x + 10} ${y + 6}A10 10 0 0 1 ${x - 10} ${y + 6}C${x - 10} ${y + 2} ${x - 8} ${y - 4} ${x} ${y - 16}Z`),
      'bob', { amp: 10, speed: 1.2, phase: i })).join('')) +
  part('puddle', region(ellipse(170, 545, 90, 18)) + region(ellipse(640, 560, 80, 16)));
const party = () => S.wall(470) + S.floor(470) + S.bunting(20, 780, 40, 9);
const heartsBg = () => S.sky() + S.floor(500) +
  part('heart', [[90, 100, 30], [700, 120, 34], [130, 330, 24], [690, 360, 26], [250, 60, 18], [560, 70, 20]].map(([x, y, s], i) =>
    moving(region(heart(x, y, s)), 'pulse', { cx: x, cy: y, amp: 0.12, speed: 1.2, phase: i })).join(''));
const water = () => part('water|sea|ocean', S.sky()) + part('sand|sea floor|ground', region(wavyTop(-20, 820, 520, 6, 14, 620))) +
  S.seaweed(70, 560, 180) + S.seaweed(110, 560, 130, 1) + S.seaweed(700, 560, 170, 2) + S.seaweed(740, 560, 110, 3);

const D = (o, x = 400, gy = 545, s = 1) => place(doll(o), x, gy, s);

// ---------- the pages ----------

const PAGES = [
  // ===== Dolls =====
  { id: 'doll-balloon', title: 'Doll with a Balloon', cat: 'Dolls',
    draw: () => park() + D({ hair: 'bob', pattern: 'dots', prop: 'balloon', propHand: 'L', armL: 25, armR: 150 }) },
  { id: 'ballerina', title: 'Ballerina', cat: 'Dolls',
    draw: () => stage() + D({ hair: 'bun', outfit: 'tutu', pattern: 'stars', armL: 150, armR: 150, anim: 'dance' }) },
  { id: 'princess', title: 'Princess and Castle', cat: 'Dolls',
    draw: () => S.sky() + S.cloud(130, 90, 0.8) + S.ground(480, 20) + S.castle(600, 500, 0.62) +
      D({ hair: 'long', outfit: 'gown', pattern: 'hearts', hat: 'crown', prop: 'wand', armR: 70 }, 290) },
  { id: 'rainy-day', title: 'Rainy Day', cat: 'Dolls',
    draw: () => rainy() + D({ hair: 'short', outfit: 'raincoat', shoes: 'boots', prop: 'umbrella', propHand: 'L', armL: 115, armR: 20, anim: 'hop' }, 440) },
  { id: 'birthday-girl', title: 'Birthday Party', cat: 'Dolls',
    draw: () => party() + S.cake(600, 540, 0.62) +
      D({ hair: 'curly', pattern: 'stars', hat: 'party', prop: 'balloon', propHand: 'L', armL: 30, armR: 140, anim: 'dance' }, 290) },
  { id: 'ice-cream', title: 'Ice Cream at the Beach', cat: 'Dolls',
    draw: () => beach() + D({ hair: 'pigtails', outfit: 'skirt', pattern: 'dots', hat: 'sunhat', prop: 'icecream', armR: 70, armL: 15, anim: 'hop' }, 400, 560) },
  { id: 'garden-girl', title: 'Little Gardener', cat: 'Dolls',
    draw: () => garden() + D({ hair: 'braids', outfit: 'overalls', hat: 'flower', prop: 'flower', armR: 60, armL: 20 }, 400, 560) },
  { id: 'winter-doll', title: 'Hello Winter', cat: 'Dolls',
    draw: () => snowy() + S.snowman(640, 560, 0.62) + D({ hair: 'long', outfit: 'pants', hat: 'beanie', shoes: 'boots', armL: 30, armR: 140 }, 330, 560) },
  { id: 'shopping', title: 'Shopping Day', cat: 'Dolls',
    draw: () => S.sky() + S.sun(90, 90, 30) + S.ground(480, 10) + S.house(640, 500, 0.75, { smoke: false, door: 'square' }) +
      D({ hair: 'ponytail', outfit: 'skirt', pattern: 'hearts', prop: 'bag', propHand: 'L', armL: 10, armR: 150 }, 330, 560) },
  { id: 'lollipop', title: 'Sweet Lollipop', cat: 'Dolls',
    draw: () => heartsBg() + D({ hair: 'bob', pattern: 'hearts', hat: 'bow', prop: 'lollipop', armR: 80, anim: 'hop' }) },
  { id: 'best-friends', title: 'Best Friends', cat: 'Dolls',
    draw: () => park({ tree: false }) +
      D({ hair: 'pigtails', pattern: 'dots', armR: 68, armL: 140, anim: 'waveL' }, 290, 560, 0.85) +
      D({ hair: 'short', outfit: 'overalls', armL: 68, armR: 140, anim: 'wave' }, 512, 560, 0.85) },
  { id: 'living-room-dance', title: 'Dancing at Home', cat: 'Dolls',
    draw: () => room() + D({ hair: 'curly', outfit: 'gown', pattern: 'dots', hat: 'headband', armL: 80, armR: 80, anim: 'dance' }, 330, 560) },
  { id: 'star-wand', title: 'Star Wand Night', cat: 'Dolls',
    draw: () => night() + D({ hair: 'long', outfit: 'tutu', hat: 'crown', prop: 'wand', armR: 140, armL: 20 }, 360, 560) },
  { id: 'kite-flyer', title: 'Windy Day', cat: 'Dolls',
    draw: () => S.sky() + S.cloud(150, 80, 0.8) + S.ground(460, 40) + S.kite(620, 140, 0.9) +
      D({ hair: 'ponytail', outfit: 'overalls', armR: 150, armL: 30, anim: 'hop' }, 330, 560) },
  { id: 'beach-doll', title: 'Sandcastle Builder', cat: 'Dolls',
    draw: () => beach() + S.sandcastle(620, 560, 0.7) + S.bucket(150, 570, 0.8) +
      D({ hair: 'pigtails', pattern: 'stars', hat: 'sunhat', armL: 20, armR: 120 }, 360, 560) },
  { id: 'flower-girl', title: 'Flower Girl', cat: 'Dolls',
    draw: () => garden() + D({ hair: 'bun', outfit: 'gown', hat: 'flower', prop: 'flower', propHand: 'L', armL: 40, armR: 140 }, 400, 565) },
  { id: 'picnic-doll', title: 'Picnic in the Park', cat: 'Dolls',
    draw: () => park({ treeX: 120 }) + S.picnic(560, 500) + D({ hair: 'short', outfit: 'pants', prop: 'icecream', armR: 60, armL: 20, anim: 'hop' }, 330, 560) },
  { id: 'balloon-party', title: 'Balloon Party', cat: 'Dolls',
    draw: () => party() + S.balloon(110, 180) + S.balloon(190, 240, 1) + S.balloon(620, 200, 2) + S.balloon(700, 160, 3) +
      D({ hair: 'bun', outfit: 'tutu', pattern: 'dots', hat: 'party', armL: 130, armR: 130, anim: 'dance' }) },
  { id: 'school-day', title: 'Off to School', cat: 'Dolls',
    draw: () => S.sky() + S.sun(700, 80, 30) + S.ground(480, 10) + S.fence(520) +
      D({ hair: 'braids', outfit: 'skirt', prop: 'bag', armR: 10, armL: 140, anim: 'waveL' }, 400, 565) },
  { id: 'snow-day', title: 'Snow Dance', cat: 'Dolls',
    draw: () => snowy() + D({ hair: 'curly', outfit: 'raincoat', hat: 'beanie', shoes: 'boots', armL: 60, armR: 60, anim: 'dance' }, 400, 560) },
  { id: 'stage-singer', title: 'Star of the Show', cat: 'Dolls',
    draw: () => stage() + D({ hair: 'long', outfit: 'skirt', pattern: 'stars', hat: 'headband', armL: 100, armR: 100, anim: 'dance' }) },
  { id: 'rainbow-doll', title: 'Rainbow Jump', cat: 'Dolls',
    draw: () => S.sky() + S.rainbow(400, 470, 330) + S.cloud(110, 430, 0.9) + S.cloud(690, 430, 0.9, 1) + S.ground(500, 10) +
      D({ hair: 'bob', outfit: 'tutu', pattern: 'hearts', armL: 150, armR: 150, anim: 'hop' }, 400, 570, 0.9) },
  { id: 'good-night', title: 'Good Night', cat: 'Dolls',
    draw: () => S.wall(450) + S.floor(450) + part('window|night sky', region(rect(120, 80, 200, 160, 4))) + part('moon', region('M260 110A34 34 0 1 0 260 178A26 34 0 1 1 260 110Z')) +
      line('M220 80V240M120 160H320') + part('window sill|sill', region(rect(108, 240, 224, 14, 3))) +
      D({ hair: 'long', outfit: 'gown', pattern: 'stars', armL: 15, armR: 30 }, 560, 565) },
  { id: 'twins', title: 'Dancing Twins', cat: 'Dolls',
    draw: () => stage() + D({ hair: 'pigtails', outfit: 'tutu', armL: 140, armR: 40, anim: 'dance' }, 270, 560, 0.85) +
      D({ hair: 'pigtails', outfit: 'tutu', pattern: 'dots', armL: 40, armR: 140, anim: 'dance' }, 530, 560, 0.85) },
  { id: 'camp-doll', title: 'Camping Trip', cat: 'Dolls',
    draw: () => night() + S.tent(610, 520, 0.75) + S.campfire(170, 560, 0.7) + D({ hair: 'ponytail', outfit: 'pants', hat: 'beanie', armR: 140 }, 380, 565) },

  // ===== Animals =====
  { id: 'cat', title: 'Sitting Cat', cat: 'Animals',
    draw: () => room() + place(A.cat(), 330, 540, 1.35) },
  { id: 'cat-yarn', title: 'Cat and Yarn', cat: 'Animals',
    draw: () => S.wall(430) + S.floor(430) + place(A.cat({ stripes: true, collar: false }), 300, 540, 1.3) + A.yarn(580, 500) },
  { id: 'puppy', title: 'Happy Puppy', cat: 'Animals',
    draw: () => park() + place(A.dog(), 380, 550, 1.3) },
  { id: 'puppy-ball', title: 'Puppy and Ball', cat: 'Animals',
    draw: () => S.sky() + S.cloud(600, 90) + S.ground(450, 10) + S.bush(100, 470) + place(A.dog({ spot: false }), 320, 550, 1.25) + A.ballToy(590, 500, 36) },
  { id: 'goldfish', title: 'Goldfish', cat: 'Animals',
    draw: () => water() + place(A.fish({ spots: true }), 380, 280, 1.7) + S.bubbles([[620, 160, 14], [660, 100, 10], [600, 60, 8]]) + S.shell(250, 560, 0.8) },
  { id: 'fish-friends', title: 'Fish Friends', cat: 'Animals',
    draw: () => water() + place(A.fish(), 250, 170, 0.9, true) + place(A.fish({ stripes: false, spots: true }), 510, 290, 1.1) +
      place(A.fish(), 290, 420, 0.75) + S.bubbles([[660, 120, 12], [690, 70, 8]]) + S.starfish(560, 560, 0.7) },
  { id: 'bird-branch', title: 'Bird on a Branch', cat: 'Animals',
    draw: () => S.sky() + S.sun(700, 90, 34) + S.cloud(180, 110) + A.branch(-10, 560, 350) + place(A.bird(), 360, 260, 1.3) },
  { id: 'flying-birds', title: 'Birds in the Sky', cat: 'Animals',
    draw: () => S.sky() + S.sun(90, 90, 34) + S.cloud(400, 90, 0.9) + S.cloud(680, 200, 0.7, 2) + S.backHill(440) + S.ground(500, 20) +
      place(A.bird({ flying: true }), 260, 260, 1) + place(A.bird({ flying: true }), 540, 330, 0.8) + place(A.bird({ flying: true }), 620, 140, 0.6) },
  { id: 'butterfly', title: 'Big Butterfly', cat: 'Animals',
    draw: () => S.sky() + S.ground(500, 10) + place(A.butterfly(), 400, 270, 1.6) +
      F.fivePetal(110, 540) + F.fivePetal(200, 560, 12) + F.fivePetal(610, 550) + F.fivePetal(700, 530, 12) },
  { id: 'butterfly-garden', title: 'Butterfly Garden', cat: 'Animals',
    draw: () => S.sky() + S.ground(500, 10) +
      F.stemFlower(180, 590, 220, (x, y) => F.daisy(x, y, 44)) + F.stemFlower(420, 590, 170, (x, y) => F.tulip(x, y, 0.9), { phase: 1 }) +
      F.stemFlower(640, 590, 240, (x, y) => F.rose(x, y, 44), { phase: 2 }) +
      place(A.butterfly(), 310, 130, 0.7) + place(A.butterfly(), 560, 200, 0.55) },
  { id: 'turtle', title: 'Slow Turtle', cat: 'Animals',
    draw: () => park({ tree: false }) + S.bush(680, 480) + place(A.turtle(), 360, 470, 1.5) },
  { id: 'owl-night', title: 'Owl at Night', cat: 'Animals',
    draw: () => S.sky() + S.moonAndStars(1) + A.branch(-10, 640, 470) + place(A.owl(), 330, 470, 1.25) },
  { id: 'bunny', title: 'Bunny', cat: 'Animals',
    draw: () => park() + place(A.bunny(), 360, 550, 1.3) + F.fivePetal(560, 560) + F.fivePetal(130, 540, 12) },
  { id: 'bunny-carrot', title: 'Bunny and Carrots', cat: 'Animals',
    draw: () => S.sky() + S.sun(90, 90, 30) + S.ground(450, 10) + place(A.bunny({ carrot: true }), 300, 550, 1.25) +
      A.carrotPatch(540, 500) + A.carrotPatch(620, 520) + A.carrotPatch(700, 495) },
  { id: 'elephant', title: 'Elephant', cat: 'Animals',
    draw: () => S.sky() + S.sun(690, 90, 36) + S.ground(470, 10) + S.palm(90, 520, 0.9) + place(A.elephant(), 440, 520, 1.3) },
  { id: 'frog-pond', title: 'Frog on a Lily Pad', cat: 'Animals',
    draw: () => S.sky() + S.cloud(600, 80) + S.sea(330) + S.lilyPad(150, 450, 0.9) + S.lilyPad(640, 400, 0.8) +
      place(part('lily pad', region('M0 0L60 -20A90 40 0 1 1 45 18Z')), 330, 490) + place(A.frog(), 400, 480, 1.05) + F.lotus(640, 380, 0.8) },
  { id: 'snail', title: 'Snail and Mushrooms', cat: 'Animals',
    draw: () => S.sky() + S.cloud(200, 80) + S.ground(460, 10) + F.mushroom(620, 520, 1.2) + F.mushroom(700, 540, 0.8) + place(A.snail(), 330, 520, 1.5) },
  { id: 'bee', title: 'Busy Bee', cat: 'Animals',
    draw: () => S.sky() + S.sun(90, 90, 30) + S.ground(500, 10) + F.stemFlower(200, 590, 150, (x, y) => F.daisy(x, y, 40)) +
      F.stemFlower(620, 590, 180, (x, y) => F.daisy(x, y, 46, 14), { phase: 1 }) + place(A.bee(), 420, 220, 1.4) },
  { id: 'ladybug', title: 'Ladybug on a Leaf', cat: 'Animals',
    draw: () => S.sky() + part('leaf', region(leaf(60, 520, 700, 220, -28))) + line('M60 520L680 190M250 420L260 300M380 350L400 240M500 290L530 200M250 420L350 470M380 350L490 400M500 290L590 330') +
      place(A.ladybug(), 400, 330, 1.3) },
  { id: 'whale', title: 'Happy Whale', cat: 'Animals',
    draw: () => S.sky() + S.sun(690, 90, 34) + S.cloud(150, 90) + S.sea(330) + place(A.whale(), 380, 380, 1.4) },
  { id: 'lion', title: 'Lion', cat: 'Animals',
    draw: () => S.sky() + S.sun(90, 90, 34) + S.ground(470, 20) + S.bush(690, 480) + place(A.lion(), 400, 550, 1.2) },
  { id: 'duck-pond', title: 'Duck Family', cat: 'Animals',
    draw: () => S.sky() + S.sun(700, 90, 30) + S.ground(330, 10) + S.sea(380) + place(A.duck(), 280, 420, 1.3) +
      place(A.duck(), 500, 470, 0.6) + place(A.duck(), 620, 455, 0.55) + part('cattail|reed', region(rect(80, 300, 10, 120, 4)) + region(ellipse(85, 290, 11, 30))) },
  { id: 'penguin', title: 'Dancing Penguin', cat: 'Animals',
    draw: () => S.sky() + part('mountain|iceberg', region(poly([[480, 470], [560, 260], [620, 300], [700, 200], [810, 470]]))) + part('snow|ice|ground', region(wavyTop(-20, 820, 470, 4, 12, 620))) +
      S.snowflakes([[120, 120, 12], [300, 80, 10], [640, 90, 12], [220, 260, 9]]) + place(A.penguin(), 330, 550, 1.3) },
  { id: 'mouse-cheese', title: 'Mouse and Cheese', cat: 'Animals',
    draw: () => S.wall(420) + S.floor(420) + part('mouse hole|hole', region('M560 420V340A40 40 0 0 1 640 340V420Z')) + place(A.mouse(), 260, 520, 1.35) },
  { id: 'cat-dog', title: 'Cat and Dog Friends', cat: 'Animals',
    draw: () => park({ tree: false }) + place(A.cat(), 260, 550, 0.95) + place(A.dog(), 540, 550, 0.95) },

  // ===== Flowers =====
  { id: 'daisy-pot', title: 'Daisy in a Pot', cat: 'Flowers',
    draw: () => S.wall(470) + S.floor(470) + F.stemFlower(400, 440, 230, (x, y) => F.daisy(x, y, 70, 14)) + F.pot(400, 540, 170, 140) },
  { id: 'tulip-vase', title: 'Three Tulips', cat: 'Flowers',
    draw: () => S.wall(480) + S.floor(480) + F.stemFlower(400, 380, 180, (x, y) => F.tulip(x, y, 1.1), { lean: -90, leaves: 0 }) +
      F.stemFlower(400, 380, 220, (x, y) => F.tulip(x, y, 1.1), { leaves: 0, phase: 1 }) +
      F.stemFlower(400, 380, 180, (x, y) => F.tulip(x, y, 1.1), { lean: 90, leaves: 0, phase: 2 }) + F.vase(400, 560, 1.1) },
  { id: 'sunflower', title: 'Tall Sunflower', cat: 'Flowers',
    draw: () => S.sky() + S.cloud(130, 90) + S.cloud(660, 140, 0.8, 1) + S.ground(500, 10) + F.stemFlower(400, 580, 360, (x, y) => F.sunflower(x, y, 82)) },
  { id: 'rose', title: 'A Single Rose', cat: 'Flowers',
    draw: () => S.sky() + F.stemFlower(400, 600, 350, (x, y) => F.rose(x, y, 90)) + place(A.bee(), 640, 160, 0.6) },
  { id: 'garden-row', title: 'Flower Garden', cat: 'Flowers',
    draw: () => S.sky() + S.sun(700, 80, 34) + S.ground(450, 10) + S.fence(470) +
      F.stemFlower(110, 590, 200, (x, y) => F.daisy(x, y, 40)) + F.stemFlower(260, 590, 240, (x, y) => F.tulip(x, y), { phase: 1 }) +
      F.stemFlower(410, 590, 210, (x, y) => F.rose(x, y, 46), { phase: 2 }) + F.stemFlower(560, 590, 250, (x, y) => F.sunflower(x, y, 48), { phase: 3 }) +
      F.stemFlower(700, 590, 190, (x, y) => F.daisy(x, y, 36, 10), { phase: 4 }) },
  { id: 'bouquet', title: 'Bouquet with a Ribbon', cat: 'Flowers',
    draw: () => S.sky() +
      [[-150, 300, (x, y) => F.daisy(x, y, 44)], [-60, 360, (x, y) => F.rose(x, y, 48)], [40, 380, (x, y) => F.tulip(x, y, 1.1)],
        [130, 320, (x, y) => F.daisy(x, y, 40, 10)], [0, 270, (x, y) => F.rose(x, y, 40)]].map(([dx, h, head], i) =>
        moving(part('stem', region(tube([[400, 590], [400 + dx * 0.3, 590 - h * 0.5], [400 + dx, 590 - h]], 5, 4))) + head(400 + dx, 590 - h),
          'swing', { cx: 400, cy: 590, amp: 3, speed: 0.6, phase: i })).join('') + F.ribbon(400, 470) },
  { id: 'wreath', title: 'Flower Wreath', cat: 'Flowers',
    draw: () => {
      let w = '';
      for (let i = 0; i < 16; i++) w += part('leaf', region(leaf(...polar(400, 300, 160, i * 22.5), 60, 18, i * 22.5 + 100)));
      for (let i = 0; i < 8; i++) {
        const [x, y] = polar(400, 300, 165, i * 45 + 10);
        w += i % 2 ? F.fivePetal(x, y, 20) : F.rose(x, y, 30);
      }
      return S.sky() + moving(w, 'spin', { cx: 400, cy: 300, speed: 0.06 }) + F.ribbon(400, 470);
    } },
  { id: 'cactus', title: 'Cactus Pot', cat: 'Flowers',
    draw: () => S.wall(470) + S.floor(470) + S.windowFrame(70, 80, 160, 140) + F.cactus(430, 450, 1.05) + F.pot(430, 545, 180, 130) },
  { id: 'window-box', title: 'Window Box', cat: 'Flowers',
    draw: () => S.sky() + part('wall', region(rect(-10, -10, 820, 620))) + part('window|glass', region(rect(220, 80, 360, 260, 4))) + line('M400 80V340M220 210H580') +
      [260, 330, 400, 470, 540].map((x, i) => F.stemFlower(x, 470, 120 + (i % 2) * 30,
        i % 2 ? (cx, cy) => F.tulip(cx, cy, 0.7) : (cx, cy) => F.daisy(cx, cy, 30, 10), { leaves: 1, phase: i })).join('') +
      F.windowBox(400, 500, 400) },
  { id: 'flower-basket', title: 'Flower Basket', cat: 'Flowers',
    draw: () => S.sky() + S.floor(480) +
      moving(F.rose(310, 390, 44) + F.fivePetal(250, 420, 22), 'swing', { cx: 330, cy: 470, amp: 4, speed: 0.7 }) +
      moving(F.daisy(400, 370, 50), 'swing', { cx: 400, cy: 470, amp: 4, speed: 0.7, phase: 1 }) +
      moving(F.rose(490, 390, 44) + F.fivePetal(550, 420, 22), 'swing', { cx: 470, cy: 470, amp: 4, speed: 0.7, phase: 2 }) +
      F.basket(400, 560, 320) + place(A.butterfly(), 640, 160, 0.5) },
  { id: 'sunflower-field', title: 'Sunflower Field', cat: 'Flowers',
    draw: () => S.sky() + S.sun(90, 80, 34) + S.backHill(380) + S.ground(470, 10) +
      [[150, 260, 50], [300, 320, 60], [470, 280, 56], [630, 330, 62], [760, 250, 46]].map(([x, h, r], i) =>
        F.stemFlower(x, 600, h, (cx, cy) => F.sunflower(cx, cy, r), { phase: i })).join('') },
  { id: 'tulip-field', title: 'Tulips and Windmill', cat: 'Flowers',
    draw: () => S.sky() + S.cloud(150, 80) + S.ground(400, 10) + S.windmill(620, 420, 0.8) +
      [80, 190, 300, 410, 520, 630, 740].map((x, i) => F.stemFlower(x, 600, 140 + (i % 3) * 20, (cx, cy) => F.tulip(cx, cy, 0.8), { leaves: 1, phase: i })).join('') },
  { id: 'meadow', title: 'Daisy Meadow', cat: 'Flowers',
    draw: () => S.sky() + S.sun(700, 90, 34) + S.ground(380, 30) +
      [[90, 480], [200, 540], [330, 470], [450, 550], [560, 480], [690, 540], [140, 410], [610, 410], [380, 400]].map(([x, y], i) =>
        F.daisy(x, y, 30 + (i % 3) * 6, 10)).join('') + place(A.butterfly(), 250, 220, 0.6) + place(A.butterfly(), 520, 160, 0.5) },
  { id: 'lotus-pond', title: 'Lotus Pond', cat: 'Flowers',
    draw: () => S.sky() + S.cloud(160, 80) + S.ground(300, 10) + S.sea(340) + S.lilyPad(140, 470) + S.lilyPad(620, 520, 0.9) +
      S.lilyPad(420, 420, 0.7) + F.lotus(220, 450, 1.2) + F.lotus(560, 500, 1) + F.lotus(430, 410, 0.7) },
  { id: 'bluebells', title: 'Bluebells', cat: 'Flowers',
    draw: () => S.sky() + S.ground(460, 10) +
      [[200, 0], [400, 1], [600, 2]].map(([x, ph]) => moving(
        part('stem', region(tube([[x, 590], [x, 330], [x + 30, 250], [x + 90, 240]], 4, 3))) +
        F.bell(x + 2, 290, 1.1) + F.bell(x + 30, 262, 1) + F.bell(x + 70, 262, 0.9) + F.bell(x - 2, 350, 1.2) +
        part('leaf', region(leaf(x, 590, 130, 20, -100)) + region(leaf(x, 590, 110, 18, -70))),
        'swing', { cx: x, cy: 590, amp: 3, speed: 0.6, phase: ph })).join('') + F.mushroom(690, 560, 0.8) },
  { id: 'potted-trio', title: 'Three Little Pots', cat: 'Flowers',
    draw: () => S.wall(470) + S.floor(470) + part('shelf', region(rect(60, 470, 680, 24, 4))) +
      F.stemFlower(180, 380, 140, (x, y) => F.daisy(x, y, 40), { leaves: 1 }) + F.pot(180, 470, 130, 100) +
      F.stemFlower(400, 380, 160, (x, y) => F.tulip(x, y), { leaves: 1, phase: 1 }) + F.pot(400, 470, 130, 100) +
      F.cactus(620, 390, 0.5) + F.pot(620, 470, 130, 100) },
  { id: 'flower-heart', title: 'Heart of Flowers', cat: 'Flowers',
    draw: () => {
      let h = '';
      for (let i = 0; i < 20; i++) {
        const t = (i / 20) * Math.PI * 2;
        const x = 400 + 13 * 16 * Math.sin(t) ** 3;
        const y = 290 - 13 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        h += i % 2 ? F.fivePetal(x, y, 18) : F.rose(x, y, 26);
      }
      return S.sky() + moving(h, 'pulse', { cx: 400, cy: 290, amp: 0.05, speed: 1.2 }) + part('heart', region(heart(400, 300, 70)));
    } },
  { id: 'sunny-face', title: 'Smiling Sunflower', cat: 'Flowers',
    draw: () => S.wall(470) + S.floor(470) + F.stemFlower(400, 440, 260, (x, y) => F.sunflower(x, y, 90, true)) + F.pot(400, 545, 170, 120) },
  { id: 'blossom-tree', title: 'Spring Tree', cat: 'Flowers',
    draw: () => S.sky() + S.sun(90, 80, 30) + S.ground(470, 20) + S.tree(400, 520, 1.6, 'blossom') +
      F.fivePetal(120, 540) + F.fivePetal(680, 550) + F.fivePetal(600, 520, 12) },
  { id: 'hanging-basket', title: 'Hanging Basket', cat: 'Flowers',
    draw: () => S.sky() + part('ceiling|beam', region(rect(-10, -10, 820, 40))) + moving(
      line('M400 30L280 300M400 30L520 300M400 30V300') +
      [[300, 300], [360, 280], [440, 280], [500, 300]].map(([x, y], i) => F.fivePetal(x, y, 22)).join('') +
      part('stem', region(tube([[290, 330], [270, 400], [280, 470]], 5, 3))) + F.fivePetal(280, 480, 16) +
      part('stem', region(tube([[510, 330], [530, 400], [520, 470]], 5, 3))) + F.fivePetal(520, 480, 16) +
      part('basket', region('M260 300H540Q540 420 400 420Q260 420 260 300Z') + part('rim', region(rect(250, 292, 300, 20, 6)))),
      'swing', { cx: 400, cy: 30, amp: 3, speed: 0.5 }) + S.cloud(150, 150) + S.cloud(650, 200, 0.8, 1) },
  { id: 'mixed-vase', title: 'Mixed Flowers', cat: 'Flowers',
    draw: () => S.wall(480) + S.floor(480) + F.stemFlower(400, 380, 200, (x, y) => F.rose(x, y, 50), { lean: -100, leaves: 1 }) +
      F.stemFlower(400, 380, 240, (x, y) => F.daisy(x, y, 54), { leaves: 0, phase: 1 }) +
      F.stemFlower(400, 380, 190, (x, y) => F.tulip(x, y, 1.1), { lean: 100, leaves: 1, phase: 2 }) + F.vase(400, 565, 1.1) },
  { id: 'bee-garden', title: 'Flowers and Bees', cat: 'Flowers',
    draw: () => S.sky() + S.ground(480, 10) + F.stemFlower(190, 590, 230, (x, y) => F.sunflower(x, y, 60)) +
      F.stemFlower(420, 590, 190, (x, y) => F.daisy(x, y, 50), { phase: 1 }) + F.stemFlower(630, 590, 250, (x, y) => F.rose(x, y, 50), { phase: 2 }) +
      place(A.bee(), 330, 120, 0.6) + place(A.bee(), 560, 220, 0.5) },
  { id: 'watering-can', title: 'Watering the Flowers', cat: 'Flowers',
    draw: () => S.sky() + S.ground(480, 10) + F.wateringCan(560, 330, 1.1) +
      part('water drop|drop|water', [[260, 410], [290, 440], [230, 450]].map(([x, y], i) => moving(region(`M${x} ${y - 14}C${x + 7} ${y - 4} ${x + 9} ${y} ${x + 9} ${y + 5}A9 9 0 0 1 ${x - 9} ${y + 5}C${x - 9} ${y} ${x - 7} ${y - 4} ${x} ${y - 14}Z`),
        'bob', { amp: 10, speed: 1.2, phase: i })).join('')) +
      F.stemFlower(180, 590, 90, (x, y) => F.fivePetal(x, y, 16), { leaves: 1 }) + F.stemFlower(270, 590, 110, (x, y) => F.daisy(x, y, 26, 10), { leaves: 1, phase: 1 }) +
      F.stemFlower(350, 590, 80, (x, y) => F.tulip(x, y, 0.6), { leaves: 1, phase: 2 }) },
  { id: 'toadstools', title: 'Toadstools and Flowers', cat: 'Flowers',
    draw: () => S.sky() + S.tree(110, 470, 1, 'round') + S.ground(470, 10) + F.mushroom(330, 560, 1.6) + F.mushroom(480, 560, 1) +
      F.stemFlower(620, 590, 140, (x, y) => F.daisy(x, y, 34)) + F.stemFlower(720, 590, 110, (x, y) => F.fivePetal(x, y, 18), { phase: 1 }) +
      place(A.snail(), 180, 570, 0.5) },
  { id: 'garden-path', title: 'Garden Path', cat: 'Flowers',
    draw: () => S.sky() + S.sun(400, 80, 34) + S.ground(320, 10) + part('path|road', region('M370 320H430L620 610H180Z')) +
      line('M380 360H420M350 420H450M310 490H490M260 560H540') +
      [[120, 520, 30], [220, 420, 22], [300, 360, 16], [680, 520, 30], [580, 420, 22], [500, 360, 16]].map(([x, y, r], i) =>
        F.stemFlower(x, y + r * 2, r * 3, (cx, cy) => (i % 2 ? F.tulip(cx, cy, r / 40) : F.daisy(cx, cy, r)), { leaves: 1, phase: i })).join('') },

  // ===== Scenes =====
  { id: 'house-hill', title: 'House on a Hill', cat: 'Scenes',
    draw: () => S.sky() + S.sun(90, 90, 36) + S.cloud(560, 80, 0.8) + S.ground(450, 40) + S.tree(130, 500, 0.9) + S.tree(690, 510, 0.8, 'apple', 1) +
      S.house(400, 500, 1) + S.grassTufts(560, [100, 250, 560, 720]) },
  { id: 'cottage-night', title: 'Cottage at Night', cat: 'Scenes',
    draw: () => S.sky() + S.moonAndStars(2) + S.ground(470, 20) + S.tree(110, 500, 0.9, 'pine') + S.tree(700, 500, 1, 'pine', 1) + S.house(400, 510, 0.95) },
  { id: 'castle', title: 'The Castle', cat: 'Scenes',
    draw: () => S.sky() + S.cloud(140, 90, 0.8) + S.cloud(680, 70, 0.7, 2) + S.ground(500, 10) + S.castle(400, 540, 1) },
  { id: 'sailboat', title: 'Sailboat', cat: 'Scenes',
    draw: () => S.sky() + S.sun(100, 90, 34) + S.cloud(600, 90, 0.8) + S.sea(370) + S.boat(420, 400, 1) },
  { id: 'rocket', title: 'Rocket to the Stars', cat: 'Scenes',
    draw: () => S.sky() + S.moonAndStars(3) + S.planet(150, 450, 60, true) + S.planet(660, 420, 40) + S.rocket(400, 320, 1.15) },
  { id: 'hot-air', title: 'Hot Air Balloons', cat: 'Scenes',
    draw: () => S.sky() + S.cloud(130, 70, 0.8) + S.backHill(470) + S.ground(520, 10) + S.hotAirBalloon(280, 220, 1.1) +
      S.hotAirBalloon(580, 160, 0.75, 1) + S.cloud(660, 360, 0.6, 2) },
  { id: 'road-trip', title: 'Car Trip', cat: 'Scenes',
    draw: () => S.sky() + S.sun(700, 80, 34) + S.cloud(200, 90) + S.backHill(380) + S.ground(430, 10) + S.tree(120, 440, 0.6) + S.tree(640, 440, 0.6, 'round', 1) +
      part('road|street', region(rect(-10, 470, 820, 100))) + line('M40 520H120M200 520H280M360 520H440M520 520H600M680 520H760') + S.car(400, 540, 1) },
  { id: 'windmill-farm', title: 'Windmill', cat: 'Scenes',
    draw: () => S.sky() + S.sun(100, 90, 34) + S.cloud(640, 80, 0.8) + S.ground(460, 20) + S.windmill(400, 520, 1.05) + S.fence(560, -10, 260) + S.bush(680, 540) },
  { id: 'lighthouse', title: 'Lighthouse', cat: 'Scenes',
    draw: () => S.sky() + S.cloud(150, 90) + S.sea(380) + S.rock(560, 480, 300, 90) + S.lighthouse(560, 440, 0.95) + S.boat(170, 430, 0.45) +
      line('M220 160q14 -14 28 0q14 -14 28 0M320 220q10 -10 20 0q10 -10 20 0') },
  { id: 'under-sea', title: 'Under the Sea', cat: 'Scenes',
    draw: () => water() + S.rock(330, 560, 160, 70) + place(A.fish(), 280, 200, 0.9) + place(A.fish({ spots: true, stripes: false }), 540, 330, 0.8, true) +
      S.starfish(470, 560, 0.7) + S.shell(600, 560, 0.7) + S.bubbles([[200, 380, 12], [230, 320, 8], [620, 130, 12]]) },
  { id: 'beach-day', title: 'Beach Day', cat: 'Scenes',
    draw: () => beach() + S.umbrellaBeach(220, 560, 1) + S.sandcastle(560, 560, 0.8) + S.bucket(700, 570, 0.7) + S.beachBall(380, 530, 34) + S.starfish(110, 570, 0.5) },
  { id: 'snowman', title: 'Snowman', cat: 'Scenes',
    draw: () => snowy() + S.snowman(400, 560, 1.05) },
  { id: 'birthday-cake', title: 'Birthday Cake', cat: 'Scenes',
    draw: () => party() + S.balloon(110, 200) + S.balloon(690, 220, 2) + S.cake(400, 540, 1.1) },
  { id: 'playground', title: 'Playground Swing', cat: 'Scenes',
    draw: () => S.sky() + S.sun(700, 80, 34) + S.cloud(200, 80) + S.ground(470, 10) + S.tree(120, 500, 0.9) + S.swingSet(450, 560, 1.05) },
  { id: 'kite-day', title: 'Kite Day', cat: 'Scenes',
    draw: () => S.sky() + S.cloud(130, 300, 0.7) + S.cloud(650, 330, 0.8, 1) + S.ground(460, 50) + S.kite(260, 110, 0.9) + S.kite(540, 150, 0.7) + S.bush(640, 520) },
  { id: 'camping', title: 'Camping Night', cat: 'Scenes',
    draw: () => night() + S.tree(80, 500, 0.9, 'pine') + S.tree(720, 500, 0.8, 'pine', 1) + S.tent(330, 520, 1) + S.campfire(590, 545, 0.9) },
  { id: 'little-train', title: 'Little Train', cat: 'Scenes',
    draw: () => S.sky() + S.cloud(600, 80) + S.backHill(400) + S.ground(450, 10) + part('track|rail', region(rect(-10, 520, 820, 14))) +
      line('M20 534V550M80 534V550M140 534V550M200 534V550M260 534V550M320 534V550M380 534V550M440 534V550M500 534V550M560 534V550M620 534V550M680 534V550M740 534V550') +
      S.train(380, 520, 1) },
  { id: 'farm', title: 'Red Barn Farm', cat: 'Scenes',
    draw: () => S.sky() + S.sun(90, 90, 34) + S.cloud(600, 80) + S.ground(450, 10) + S.barn(400, 500, 1) + S.fence(570) + S.tree(700, 480, 0.7, 'apple') },
  { id: 'palm-island', title: 'Palm Island', cat: 'Scenes',
    draw: () => S.sky() + S.sun(680, 90, 36) + S.cloud(200, 80, 0.8) + S.sea(400) + part('island|sand', region('M150 470Q400 380 650 470Z')) + S.palm(380, 455, 1) },
  { id: 'rainbow-sky', title: 'Rainbow', cat: 'Scenes',
    draw: () => S.sky() + S.rainbow(400, 450, 340) + S.cloud(110, 430, 1) + S.cloud(690, 430, 1, 1) + S.ground(500, 30) + S.sun(400, 100, 26, false) },
  { id: 'village', title: 'Little Village', cat: 'Scenes',
    draw: () => S.sky() + S.sun(100, 80, 30) + S.cloud(620, 80, 0.8) + S.ground(470, 10) +
      S.house(180, 500, 0.6, { smoke: false, door: 'square' }) + S.house(420, 520, 0.85) + S.house(660, 500, 0.6, { smoke: false }) + S.tree(300, 500, 0.6) },
  { id: 'winter-cabin', title: 'Winter Cabin', cat: 'Scenes',
    draw: () => S.sky() + S.moonAndStars(4) + part('snow|ground', region(wavyTop(-20, 820, 470, 4, 12, 620))) + S.tree(110, 500, 1, 'pine') + S.tree(710, 500, 0.9, 'pine', 1) +
      S.house(400, 510, 0.9) + S.snowflakes([[250, 250, 10], [560, 280, 12], [180, 330, 9]]) },
  { id: 'space-planets', title: 'Planets', cat: 'Scenes',
    draw: () => S.sky() + S.moonAndStars(5) + S.planet(220, 330, 90, true) + S.planet(560, 420, 60) + S.planet(600, 200, 30) + S.rocket(700, 470, 0.4) },
  { id: 'harbor', title: 'Harbor', cat: 'Scenes',
    draw: () => S.sky() + S.cloud(400, 80) + S.sea(360) + S.boat(220, 400, 0.65) + S.boat(560, 430, 0.8, 1) + S.rock(730, 400, 140, 60) + S.lighthouse(730, 370, 0.5) +
      line('M330 160q12 -12 24 0q12 -12 24 0') },
  { id: 'picnic-park', title: 'Picnic Day', cat: 'Scenes',
    draw: () => S.sky() + S.sun(90, 90, 34) + S.cloud(420, 70, 0.8) + S.ground(440, 10) + S.tree(620, 470, 1.1, 'apple') + S.picnic(320, 500) + S.bunting(-10, 400, 60, 5) },
];

export const CATEGORIES = ['Dolls', 'Animals', 'Flowers', 'Scenes'];
export const pages = PAGES.map(({ id, title, cat }) => ({ id, title, cat }));

const cache = new Map();
// Returns the SVG markup for a page.
export function buildPage(id) {
  if (cache.has(id)) return cache.get(id);
  const entry = PAGES.find((p) => p.id === id);
  if (!entry) throw new Error(`No page called ${id}`);
  startPage(id);
  const svg = page(id, entry.draw());
  cache.set(id, svg);
  return svg;
}
