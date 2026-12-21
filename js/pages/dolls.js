// dolls.js: builds a doll from interchangeable parts.
// The doll is drawn with its feet at (0, 0) and is about 400 units tall.
// Use place(doll({...}), x, groundY, scale) to put it on a page.
import { region, part, line, dot, g, moving, rect, circle, ellipse, poly, smooth, star, capsule, scallop, leaf, heart, ellipseHSlice, wedge } from './svg.js';

const SHOULDER_Y = -228;
const SHOULDER_X = 34;

// ---------- hair ----------

function backHair(style) {
  switch (style) {
    case 'bob': return region(rect(-58, -354, 116, 112, 46));
    case 'long': return region(smooth([[-56, -330], [-30, -358], [30, -358], [56, -330], [62, -260], [70, -190], [40, -200], [0, -208], [-40, -200], [-70, -190], [-62, -260]]));
    case 'pigtails': return region(ellipse(-68, -298, 22, 34)) + region(ellipse(68, -298, 22, 34)) +
      region(circle(-50, -322, 8)) + region(circle(50, -322, 8));
    case 'bun': return region(circle(0, -360, 27)) + region(ellipse(0, -338, 18, 7));
    case 'curly': return region(scallop(0, -305, 66, 68, 13));
    case 'braids': return braid(-52) + braid(52);
    case 'ponytail': return moving(region(leaf(44, -338, 110, 24, 70)) + region(circle(44, -336, 8)),
      'swing', { cx: 44, cy: -336, amp: 10, speed: 1.2 });
    default: return '';
  }
}

function braid(x) {
  let b = '';
  for (let i = 0; i < 4; i++) b += region(ellipse(x + (x > 0 ? 6 : -6), -290 + i * 26, 13, 15));
  return b + region(rect(x + (x > 0 ? -2 : -10), -190, 12, 10, 3));
}

function bangs(style) {
  if (style === 'curly') return region(scallop(0, -334, 48, 22, 9));
  if (style === 'short') {
    return region('M-48 -296C-52 -350 -20 -356 0 -356C20 -356 52 -350 48 -296L40 -318L28 -306L18 -324L6 -310L-6 -326L-18 -310L-30 -324L-40 -306Z');
  }
  return region('M-47 -298C-50 -346 -20 -354 0 -354C20 -354 50 -346 47 -298Q32 -320 16 -314Q0 -328 -16 -314Q-32 -320 -47 -298Z');
}

// ---------- hats ----------

function hat(type) {
  switch (type) {
    case 'crown': return part('crown', region(poly([[-34, -334], [-40, -382], [-20, -358], [0, -394], [20, -358], [40, -382], [34, -334]])) +
      part('jewel|gem', region(circle(0, -348, 6)) + region(circle(-22, -344, 5)) + region(circle(22, -344, 5))));
    case 'bow': return part('bow', region(poly([[32, -342], [8, -366], [8, -320]])) + region(poly([[32, -342], [58, -366], [58, -320]])) + region(circle(32, -342, 8)));
    case 'sunhat': return part('hat|sun hat', part('brim', region(ellipse(0, -334, 88, 18))) + region('M-46 -338A46 42 0 0 1 46 -338Z') +
      part('ribbon|band', region(ellipseHSlice(0, -338, 46, 42, -358, -340))) + part('button', region(circle(36, -352, 9))));
    case 'beanie': return part('hat|beanie', region('M-50 -316A50 54 0 0 1 50 -316Z') + part('brim', region(rect(-53, -322, 106, 20, 8))) + part('pom pom|pompom', region(scallop(0, -372, 15, 15, 7))));
    case 'headband': return part('headband', region('M-47 -322Q0 -366 47 -322L44 -312Q0 -352 -44 -312Z') + part('heart', region(heart(30, -342, 10))));
    case 'party': return part('hat|party hat', region(poly([[-26, -340], [0, -414], [26, -340]])) + line('M-16 -368L12 -380M-20 -352L20 -368') + part('pom pom|pompom', region(scallop(0, -418, 11, 11, 6))));
    case 'flower': {
      let f = '';
      for (let i = 0; i < 5; i++) f += region(circle(36 + 11 * Math.cos(i * 1.2566), -338 + 11 * Math.sin(i * 1.2566), 8));
      return part('flower', part('petal', f) + part('middle|center', region(circle(36, -338, 6))));
    }
    default: return '';
  }
}

// ---------- outfits ----------

function pattern(kind, pts) {
  if (kind === 'dots') return part('dot|spot', pts.map(([x, y]) => region(circle(x, y, 6))).join(''));
  if (kind === 'hearts') return part('heart', pts.map(([x, y]) => region(heart(x, y, 8))).join(''));
  if (kind === 'stars') return part('star', pts.map(([x, y]) => region(star(x, y, 9, 4))).join(''));
  return '';
}

function outfit(type, pat) {
  const shirt = (bottom) => part('shirt|top', region(`M-32 -244Q0 -234 32 -244L36 ${bottom}H-36Z`));
  switch (type) {
    case 'tutu':
      return part('top|shirt', region('M-30 -244Q0 -234 30 -244L34 -168H-34Z')) + part('tutu|skirt', region(scallop(0, -158, 92, 28, 14)) +
        region(scallop(0, -162, 70, 20, 11))) + pattern(pat, [[0, -210], [-16, -192], [16, -192]]);
    case 'gown':
      return part('dress|gown', region('M-30 -244Q0 -234 30 -244L34 -176L102 -12Q0 8 -102 -12L-34 -176Z') +
        part('hem', region('M-86 -52Q0 -32 86 -52L102 -12Q0 8 -102 -12Z'))) + part('belt', region(rect(-37, -184, 74, 14, 4))) +
        pattern(pat, [[-30, -120], [24, -110], [-50, -80], [50, -78], [0, -90]]);
    case 'overalls':
      return shirt(-150) + part('overalls|shorts', region('M-38 -162H38L42 -96H5L0 -122L-5 -96H-42Z') + region(rect(-24, -206, 48, 52, 4))) +
        line('M-22 -206L-28 -240M22 -206L28 -240') + dot(-15, -196, 3.5) + dot(15, -196, 3.5) + part('pocket', region(rect(-12, -190, 24, 18, 3)));
    case 'skirt':
      return shirt(-166) + part('skirt', region('M-36 -172H36L64 -106H-64Z')) + line('M-12 -172L-22 -106M12 -172L22 -106') +
        pattern(pat, [[0, -214], [-44, -122], [44, -122]]);
    case 'pants':
      return shirt(-166) + part('pants|trousers', region('M-36 -172H36L42 -14H6L0 -118L-6 -14H-42Z')) + part('belt', region(rect(-37, -178, 74, 12, 3))) +
        pattern(pat, [[-14, -214], [14, -200]]);
    case 'raincoat':
      return part('raincoat|coat', region('M-32 -244Q0 -234 32 -244L50 -92H-50Z') + part('collar', region(poly([[-32, -244], [0, -224], [-14, -212]])) +
        region(poly([[32, -244], [0, -224], [14, -212]]))) + line('M0 -224V-92') + dot(-8, -196, 3.5) + dot(-8, -166, 3.5) +
        dot(-8, -136, 3.5) + part('pocket', region(rect(16, -150, 24, 20, 3))));
    default: // dress
      return part('dress', region('M-30 -244Q0 -234 30 -244L36 -176L74 -100Q0 -82 -74 -100L-36 -176Z') +
        part('hem', region('M-74 -100Q0 -82 74 -100L78 -88Q0 -68 -78 -88Z'))) + part('belt', region(rect(-37, -184, 74, 12, 3))) +
        pattern(pat, [[-34, -136], [0, -126], [34, -136], [-18, -152], [18, -152]]);
  }
}

// ---------- props (drawn upright at the hand position hx, hy) ----------

function prop(type, hx, hy) {
  switch (type) {
    case 'balloon':
      return line(`M${hx} ${hy}Q${hx - 8} ${hy - 70} ${hx} ${hy - 132}`) + part('balloon', region(ellipse(hx, hy - 172, 34, 42)) +
        region(poly([[hx, hy - 132], [hx - 7, hy - 122], [hx + 7, hy - 122]])));
    case 'wand':
      return part('wand', part('stick', region(capsule(hx, hy + 8, hx, hy - 70, 4))) + part('star', region(star(hx, hy - 92, 26, 11))));
    case 'flower':
      return line(`M${hx} ${hy}V${hy - 62}`) + part('flower', part('leaf', region(leaf(hx, hy - 28, 26, 9, -40))) +
        part('petal', [0, 72, 144, 216, 288].map((a) => region(circle(hx + 13 * Math.cos((a - 90) * Math.PI / 180), hy - 78 + 13 * Math.sin((a - 90) * Math.PI / 180), 9))).join('')) +
        part('middle|center', region(circle(hx, hy - 78, 7))));
    case 'umbrella':
      return line(`M${hx} ${hy - 150}V${hy + 18}Q${hx} ${hy + 34} ${hx - 14} ${hy + 30}`) +
        part('umbrella', region(wedge(hx, hy - 140, 95, 180, 240)) + region(wedge(hx, hy - 140, 95, 240, 300)) + region(wedge(hx, hy - 140, 95, 300, 360)) +
        region(circle(hx, hy - 236, 6)));
    case 'icecream':
      return part('ice cream', part('cone', region(poly([[hx - 17, hy - 22], [hx + 17, hy - 22], [hx, hy + 20]]))) + line(`M${hx - 10} ${hy - 12}L${hx + 6} ${hy - 22}M${hx - 6} ${hy}L${hx + 12} ${hy - 16}`) +
        part('scoop', region(circle(hx, hy - 36, 18)) + region(circle(hx, hy - 64, 15))) + part('cherry', region(circle(hx + 4, hy - 82, 6))));
    case 'bag':
      return line(`M${hx - 16} ${hy + 26}Q${hx} ${hy - 14} ${hx + 16} ${hy + 26}`) + part('bag|purse', region(rect(hx - 28, hy + 24, 56, 46, 6)) +
        part('pocket', region(rect(hx - 10, hy + 34, 20, 12, 3))));
    case 'lollipop':
      return part('lollipop', part('stick', region(capsule(hx, hy + 8, hx, hy - 60, 4))) + part('candy', region(circle(hx, hy - 88, 28)))) +
        line(`M${hx} ${hy - 88}m-4 0a4 4 0 1 1 8 0a10 10 0 1 1 -18 0a16 16 0 1 1 30 0`);
    default: return '';
  }
}

// ---------- arm ----------

// side: 1 = right side of the page, -1 = left. raise: degrees away from hanging down.
function arm(side, raise, propType, anim, phase = 0) {
  const sx = side * SHOULDER_X, sy = SHOULDER_Y;
  const hx = sx, hy = sy + 110;
  const angle = -side * raise;
  let a = part('arm|skin', region(capsule(sx, sy + 10, sx, sy + 98, 9))) + part('hand|skin', region(circle(hx, hy, 12))) + part('sleeve|shoulder', region(ellipse(sx, sy + 14, 16, 20)));
  if (propType) a += g(prop(propType, hx, hy), `rotate(${-angle} ${hx} ${hy})`);
  if (anim) a = moving(a, 'swing', { cx: sx, cy: sy, amp: anim === 'wave' ? 22 : 14, speed: anim === 'wave' ? 1.4 : 1, phase });
  return g(a, `rotate(${angle} ${sx} ${sy})`);
}

// ---------- the doll ----------

export function doll(o = {}) {
  const {
    hair = 'bob', outfit: dress = 'dress', pattern: pat = 'none', hat: hatType = null,
    armL = 15, armR = 15, prop: propType = null, propHand = 'R', anim = 'wave', shoes = 'shoes',
  } = o;
  let d = part('hair', backHair(hair));
  d += part('neck|skin', region(rect(-9, -264, 18, 30)));
  if (dress !== 'pants' && dress !== 'gown') {
    d += part('leg|skin', region(capsule(-14, -110, -16, -16, 9)) + region(capsule(14, -110, 16, -16, 9)));
  }
  if (dress !== 'gown') {
    d += shoes === 'boots'
      ? part('boot|shoe', region(rect(-34, -46, 30, 46, 6)) + region(rect(4, -46, 30, 46, 6)))
      : part('shoe', region(ellipse(-20, -8, 18, 10)) + region(ellipse(20, -8, 18, 10)));
  }
  d += part('clothes|outfit', outfit(dress, pat));
  // anim: 'wave' (right arm), 'waveL' (left arm), 'both', 'dance' (whole body), 'hop'
  const armAnim = (side) => {
    if (anim === 'dance') return 'dance';
    if (anim === 'both') return 'wave';
    if (anim === 'wave' && side === 1) return 'wave';
    if (anim === 'waveL' && side === -1) return 'wave';
    return null;
  };
  d += arm(-1, armL, propHand === 'L' ? propType : null, armAnim(-1), 1);
  d += arm(1, armR, propHand === 'R' ? propType : null, armAnim(1));
  // head and face
  d += part('face|head|skin', region(circle(0, -300, 46)));
  d += part('cheek', region(circle(-28, -284, 7)) + region(circle(28, -284, 7)));
  d += dot(-16, -300, 5) + dot(16, -300, 5);
  d += line('M-22 -306L-27 -311M22 -306L27 -311');
  d += line('M-13 -280Q0 -268 13 -280');
  d += part('hair', bangs(hair));
  d += hat(hatType);
  if (anim === 'dance') return moving(d, 'dance', { cx: 0, cy: 0, amp: 6, speed: 1 });
  if (anim === 'hop') return moving(d, 'hop', { amp: 22, speed: 1.2 });
  return d;
}
