// Gift art: 48x48 pixel scenes for the card faces. A scene is a list of layers (i, j) => colour, front to back;
// colours are palette letters or '#hex'. Solid pixels get outlined against whatever is behind them; soft ones
// (smoke, glow, sparkles) don't. Empty pixels show the backdrop: a dithered gradient, or rays for rare cards.
const PAL = {
  k: '#0a0a0c', w: '#ffffff', W: '#d8d8e4', g: '#a8a8b8', G: '#78788a', d: '#4e4e5c', D: '#2a2a32',
  r: '#ff2e4d', R: '#a8173a', o: '#ff8a1f', y: '#ffd27a', Y: '#ffb347', p: '#b44dff', P: '#4a2470',
  m: '#ff6ab4', b: '#4da6ff', B: '#1f4fa8', c: '#9af0ff', n: '#9a5a34', N: '#5a3018',
  t: '#f6c29a', T: '#d8946a', h: '#2a1a1e', H: '#8a4422', e: '#9ad84a', E: '#3f7a2a', f: '#2a8a4e', F: '#17502e',
  s: '#f4ecd8', S: '#cdbb94', a: '#c8603e', A: '#84362a',
  '~': '#c8c8d4', '-': '#6e6e7c', '*': '#ffffff', '+': '#ffd27a', '%': '#ff9ad0', u: '#ff8a1f', z: '#4dd8ff', q: '#ff2e4d',
};
const SOFT = '~-*+%uzq';
const DUSK = ['#2a1640', '#20112f', '#170c22', '#100818'];

const circ = (i, j, x, y, r) => (i - x) ** 2 + (j - y) ** 2 < r * r;
const box = (i, j, x0, y0, x1, y1) => i >= x0 && i <= x1 && j >= y0 && j <= y1;
const mix = (i, j) => B4[(j & 3) * 4 + (i & 3)] < 8;
const seg = (i, j, ax, ay, bx, by, w = .7) => {
  const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((i - ax) * dx + (j - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(i - ax - t * dx, j - ay - t * dy) < w;
};
const tri = (i, j, ax, ay, bx, by, cx, cy) => {
  const s = (x1, y1, x2, y2) => (i - x2) * (y1 - y2) - (x1 - x2) * (j - y2);
  const a = s(ax, ay, bx, by), b = s(bx, by, cx, cy), c = s(cx, cy, ax, ay);
  return (a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0);
};
// Rotate into an object's frame: u runs along angle a, v across it.
const turn = (i, j, x, y, a) => [(i - x) * Math.cos(a) + (j - y) * Math.sin(a), (j - y) * Math.cos(a) - (i - x) * Math.sin(a)];
const stamp = (x, y, rows, s = 1) => (i, j) => { const c = rows[Math.floor((j - y) / s)]?.[Math.floor((i - x) / s)]; return c !== '.' && c; };
const one = (...ls) => (i, j) => { for (const l of ls) { const k = l(i, j); if (k) return k; } };
const sparkles = pts => (i, j) => pts.some(([x, y]) => (i === x && Math.abs(j - y) < 3) || (j === y && Math.abs(i - x) < 3)) && '*';
const confetti = (i, j) => (i * 73 + j * 151) % 89 === 0 && '%+*'[(i + j) % 3];
const flip = rows => rows.map(r => [...r].reverse().join(''));
const FONT = {
  A: ['.w.', 'w.w', 'www', 'w.w', 'w.w'], B: ['ww.', 'w.w', 'ww.', 'w.w', 'ww.'], C: ['www', 'w..', 'w..', 'w..', 'www'],
  D: ['ww.', 'w.w', 'w.w', 'w.w', 'ww.'], E: ['www', 'w..', 'ww.', 'w..', 'www'], H: ['w.w', 'w.w', 'www', 'w.w', 'w.w'],
  I: ['www', '.w.', '.w.', '.w.', 'www'], L: ['w..', 'w..', 'w..', 'w..', 'www'], N: ['ww.', 'w.w', 'w.w', 'w.w', 'w.w'],
  O: ['www', 'w.w', 'w.w', 'w.w', 'www'], P: ['ww.', 'w.w', 'ww.', 'w..', 'w..'], S: ['.ww', 'w..', '.w.', '..w', 'ww.'],
  T: ['www', '.w.', '.w.', '.w.', '.w.'], U: ['w.w', 'w.w', 'w.w', 'w.w', 'www'], W: ['w.w', 'w.w', 'w.w', 'www', 'w.w'],
};
// 3x5 pixel text, 4px per letter.
const text = (x, y, str, c) => (i, j) => FONT[str[Math.floor((i - x) / 4)]]?.[j - y]?.[(i - x) % 4] === 'w' && c;

const JORDAN = ['..hhh..', '.hhhhh.', '.httth.', '.tktkt.', '.ttttt.', '..ttt..', '.ooooo.', 'ooooooo', 'ooooooo', 't.ooo.t', '.BBBBB.', '.BB.BB.', '.BB.BB.', '.dd.dd.'];
const HER = ['.HHHHH.', 'HHHHHHH', 'HHtttHH', 'HtbtbtH', 'HtttttH', 'HHtttHH', 'HpppppH', 'ppppppp', 'ppppppp', 't.ppp.t', '.ppppp.', 'ppppppp', '..t.t..', '..d.d..'];
const CUP = ['.EEEEEEEEE.', 'seeeeeeeees', 'sssssssssSS', '.ssssssssS.', '.ssssssssS.', '..sssssSS..', '...SSSSS...'];

const ART = {
  cigarette: { layers: [
    (i, j) => {
      const [u, v] = turn(i, j, 22, 31, -.35), t = (v + 2.7) / 5.4;
      if (Math.abs(u) > 19.5 || Math.abs(v) > 2.7) return;
      if (u < -8) return (i * 3 + j * 5) % 7 ? dither(['#ffd27a', '#ffb347', '#ff8a1f', '#b85a12'], t, i, j) : '#b85a12';
      if (u < -6.8) return 'y';
      if (u < 15) return dither(['#ffffff', '#f2f0f7', '#d8d8e4', '#a8a8b8'], t, i, j);
      if (u < 17.5) return dither(['#a8a8b8', '#78788a', '#4e4e5c'], t, i, j);
      return dither(['#fff6c8', '#ffd27a', '#ff8a1f', '#ff2e4d', '#a8173a'], (19.5 - u) / 4 + t / 2, i, j);
    },
    (i, j) => circ(i, j, 40.5, 24.3, 3.4) && '+',
    (i, j) => {
      const y = 21 - j, on = x => Math.abs(i - x) < .75;
      return y > 0 && y < 19 && (on(40 + 2.4 * Math.sin(y * .42) - y * .2) ? (y < 10 ? '~' : '-') : y > 3 && on(40 + 2.4 * Math.sin(y * .42 + 2.6) - y * .35) && '-');
    },
  ] },

  plane: { bg: ['#1a0533', '#2e0b58', '#5a1a8a', '#a82a9a', '#e0405a', '#ff7a33'], layers: [
    (i, j) => {
      const [u, v] = turn(i, j, 24, 21, -.18);
      if (((u - 1) / 3.4) ** 2 + ((v - 6.2) / 1.9) ** 2 < 1) return u > 3.4 ? 'd' : v > 7 ? 'g' : 'W';
      const nose = u > 14 && ((u - 14) / 4.5) ** 2 + (v / 3.2) ** 2 > 1, tail = u < -12 && v > 3.2 - (-12 - u) * .55;
      if (u > -18 && u < 18.5 && Math.abs(v) < 3.3 && !nose && !tail) {
        if (v > -1.8 && v < -.4 && u > 12.5 && u < 16.5) return 'B';
        if (v > -1.8 && v < -.4 && u > -11 && u < 11 && Math.round(u) % 3 === 0) return 'b';
        return v < .4 ? 'w' : v < 1.4 ? 'p' : v < 2.4 ? 'W' : 'g';
      }
      if (v < -3 && v > -11 && u > -18 && u < -13 + (v + 11) * .62) return v < -9.5 || u < -16.8 ? 'R' : 'r';
      if (v > 2 && v < 9.5 && u > -3 - (v - 2) * .9 && u < 7 - (v - 2) * 1.5) return v > 8 ? 'G' : 'g';
    },
    (i, j) => [[5, 41, 5], [11, 38, 6], [18, 42, 5], [25, 45, 4], [37, 9, 3], [41, 7, 4], [46, 10, 3.5]].some(([x, y, r]) => circ(i, j, x, y, r)) && '~',
  ] },

  bridge: { bg: ['#2e0b58', '#6a1a8a', '#c43a7a', '#ff8a4a', '#ffc06a'], layers: [
    one(stamp(25, 15, JORDAN), stamp(32, 15, HER)),
    (i, j) => {
      for (const x of [4, 14]) {
        if (j === 5 && i === x) return 'y';
        if (j >= 6 && j < 14 && Math.abs(i - x) <= (j - 6) * .45 + .5) return i > x ? 'D' : 'd';
        if (j >= 14 && j < 29 && Math.abs(i - x) < 3) return j > 16 && j < 19 && i === x ? 'D' : i > x + 1 ? 'g' : 'W';
      }
      if (box(i, j, 7, 18, 11, 28)) return j > 22 && i > 7 && i < 11 ? 'D' : 'W';
    },
    (i, j) => {
      if (j >= 29 && j <= 31) return j === 31 ? 'A' : 'a';
      if (j > 31 && j < 41) {
        const d = Math.min(...[9, 24, 39].map(x => Math.hypot(i - x, j - 38)));
        return d > 6.6 ? 'a' : d > 5.6 ? 'A' : null;
      }
    },
    (i, j) => j >= 37 && ((i * 2 + j * 5) % 11 ? dither(['#2a6ad0', '#1f4fa8', '#163a7a', '#0e2858'], (j - 37) / 11, i, j) : 'b'),
    (i, j) => box(i, j, 39, 15, 47, 24) && !(j === 15 && i % 2) && (j === 19 && i % 3 === 0 ? 'D' : 'A'),
    (i, j) => j > 21 + 3 * Math.sin(i * .25) + 2 * Math.sin(i * .6 + 1) && dither(['#2f5a2a', '#1e3f1e', '#142a16'], (j - 18) / 20, i, j),
  ] },

  pizza: { layers: [
    (i, j) => {
      const d = Math.hypot(i - 39, j - 9);
      if (d > 6.5) return;
      return d > 5.3 ? 'r' : (i === 39 && j > 4 && j <= 9) || (j === 9 && i >= 39 && i < 43) ? 'k' : 'w';
    },
    (i, j) => {
      const dx = i - 22, dy = j - 27, d = Math.hypot(dx, dy), q = Math.PI / 4, m = ((Math.atan2(dy, dx) % q) + q) % q;
      if (d > 17) return;
      if (d > 14.5) return dither(['#ffd27a', '#ffb347', '#d8782a', '#a85a14'], (d - 14.5) / 2.5, i, j);
      const pep = [[15, 21], [26, 18], [30, 29], [17, 33], [25, 38], [11, 28], [22, 27], [33, 22]].map(([x, y]) => Math.hypot(i - x, j - y)).find(e => e < 2.8);
      if (pep !== undefined) return pep > 2 ? 'R' : (i + j) % 5 ? 'r' : '#ff8a9a';
      if (d * Math.sin(Math.min(m, q - m)) < .6) return 'Y';
      if ((i * 7 + j * 3) % 23 === 0) return 'E';
      return dither(['#fff0b0', '#ffd27a', '#ffb347'], .35 + .25 * Math.sin(i * .8 + j * .5), i, j);
    },
  ] },

  bed: { layers: [
    sparkles([[7, 6], [40, 8], [24, 12]]),
    (i, j) => {
      const top = Math.round(i <= 23 ? 18 + (i - 6) * 14 / 17 : 32 - (i - 23) * 14 / 17);
      if (((i - 10.5) / 4) ** 2 + ((j - 18) / 2.3) ** 2 < 1) return j > 18 ? 'W' : 'w';
      if (i >= 6 && i <= 40 && j >= top && j <= top + 8) return 'ppPPwwWnN'[j - top];
      if (box(i, j, 1, 8, 5, 42) || circ(i, j, 3, 7.5, 2.2)) return i === 2 ? 'Y' : i === 5 ? 'N' : 'n';
      if (box(i, j, 41, 14, 44, 42) || circ(i, j, 42.5, 13.5, 1.8)) return i === 42 ? 'Y' : i === 44 ? 'N' : 'n';
    },
    stamp(19, 40, ['n.n..n.n', '.n.nn.n.']),
    (i, j) => [[16, 42, 2.5], [31, 42, 2.5], [13, 43, 1.8], [34, 43, 1.8]].some(([x, y, r]) => circ(i, j, x, y, r)) && '~',
    (i, j) => j >= 43 && ((i * 5 + (j >> 1) * 13) % 17 === 0 ? 'N' : j === 43 ? 'n' : '#6a3a1e'),
  ] },

  call: { layers: [
    (i, j) => circ(i, j, 23.5, 31, 1.8) && 'r',
    (i, j) => circ(i, j, 41, 8, 2.2) && (i === 41 && j === 8 ? 'w' : 'r'),
    stamp(7, 13, JORDAN.slice(0, 10), 2), stamp(26, 13, HER.slice(0, 10), 2),
    (i, j) => box(i, j, 5, 7, 42, 32) && (i === 23 ? 'D' : dither(i < 23 ? ['#24366e', '#1a2858', '#121c40'] : ['#4a2470', '#381a58', '#261040'], (j - 7) / 26, i, j)),
    (i, j) => box(i, j, 3, 5, 44, 34) && 'D',
    (i, j) => {
      const hw = 21 + (j - 35) * .7;
      return j >= 35 && j <= 40 && Math.abs(i - 23.5) <= hw && (j === 35 ? 'd' : j === 40 ? 'G' : box(i, j, 19, 39, 28, 39) ? 'W' : j < 39 && i % 2 && j % 2 ? 'G' : 'g');
    },
  ] },

  cake: { layers: [
    one(...[15, 23, 27].map(x => stamp(x, 7, ['.y', 'yy', 'wy', 'oo']))),
    (i, j) => [15, 19, 23, 27, 31].map((x, n) => box(i, j, x, 12, x + 1, 19) && ((i + j) % 3 ? 'bmeyp'[n] : 'w')).find(Boolean) || ([15, 19, 23, 27, 31].includes(i) && j === 11 && 'k'),
    (i, j) => [15, 23, 27].some(x => circ(i, j, x + .5, 9, 3.2)) && '+',
    (i, j) => j > 2 && j < 11 && [19, 31].some(x => Math.abs(i - (x + .5 + 1.2 * Math.sin(j * .8))) < .6) && (j > 6 ? '~' : '-'),
    (i, j) => box(i, j, 13, 20, 34, 28) && (j <= 21 + (i * 5) % 3 ? 'w' : (i * 7 + j * 11) % 13 === 0 ? 'y' : i > 32 ? '#c43a8a' : 'm'),
    (i, j) => box(i, j, 8, 29, 39, 40) && (j <= 30 + [0, 1, 2, 1, 0, 2, 1][i % 7] ? 'w' : j === 35 ? 'y' : (i * 5 + j * 7) % 11 === 0 ? 'c' : i > 37 ? 'P' : 'p'),
    (i, j) => box(i, j, 5, 41, 42, 42) && (j === 41 ? 'W' : 'g'),
    confetti,
  ] },

  acl: { bg: ['#102840', '#0c1f33', '#081626', '#050e1a'], layers: [
    sparkles([[24, 24]]),
    stamp(4, 4, ['c..', 'c..', 'c..', 'c..', 'ccc']),
    (i, j) => (seg(i, j, 26.5, 19.5, 25.3, 22.6, 1.1) || seg(i, j, 22.7, 26, 21.5, 29.5, 1.1)) && 'r',
    (i, j) => {
      const BONE = ['#ffffff', '#d8f6ff', '#a8e4f6', '#6ab8d8'], x = Math.abs(i - 24);
      if (j <= 20) { const hw = 5.5 + Math.max(0, j - 12) * .55; if (x < hw) return dither(BONE, 1 - x / hw, i, j); }
      for (const cx of [19.5, 28.5]) { const d = Math.hypot(i - cx, j - 21); if (d < 5.2 && !circ(i, j, 24, 25.5, 2.4)) return dither(BONE, d / 5.2 * .5 + .2, i, j); }
      if (j >= 28) { const hw = j < 31 ? 8.5 : Math.max(4.8, 8.5 - (j - 30) * .6); if (x < hw && !(j === 28 && x > 7.5)) return dither(BONE, 1 - x / hw, i, j); }
      if (box(i, j, 33, 33, 35, 47) || circ(i, j, 34.5, 31.5, 2.2)) return dither(BONE, .45, i, j);
    },
  ] },

  mouse: { layers: [
    stamp(22, 29, ['.RR.', '.rr.', 'rrrr', 'rrrr', '.rr.']),
    (i, j) => {
      if (((i - 23.5) / 10.5) ** 2 + ((j - 21) / 8.5) ** 2 >= 1) return;
      if (box(i, j, 18, 19, 19, 20) || box(i, j, 28, 19, 29, 20)) return (i === 18 || i === 28) && j === 19 ? 'w' : 'k';
      if (box(i, j, 23, 24, 24, 24)) return 'm';
      if (j === 23 && (i === 16 || i === 31)) return 'm';
      return i + j < 36 && mix(i, j) ? 'W' : 'g';
    },
    (i, j) => { for (const x of [13.5, 33.5]) { const d = Math.hypot(i - x, j - 11); if (d < 6.5) return d < 4 ? 'm' : 'g'; } },
    (i, j) => {
      if (((i - 19) / 3) ** 2 + ((j - 43) / 1.5) ** 2 < 1 || ((i - 28) / 3) ** 2 + ((j - 43) / 1.5) ** 2 < 1) return 'm';
      if (((i - 23.5) / 5.5) ** 2 + ((j - 36) / 6) ** 2 < 1) return 'W';
      if (((i - 23.5) / 9) ** 2 + ((j - 35) / 8) ** 2 < 1) return 'g';
    },
    (i, j) => i > 30 && i < 45 && Math.abs(j - (41 - 9 * Math.sin((i - 31) / 13 * Math.PI * .85))) < .9 && 'm',
    (i, j) => [[14, 22, 7, 20], [14, 24, 7, 25], [33, 22, 40, 20], [33, 24, 40, 25]].some(([a, b, c, d]) => seg(i, j, a, b, c, d, .5)) && '~',
  ] },

  coconut: { layers: [
    sparkles([[7, 9], [41, 28], [6, 37], [42, 7]]),
    text(13, 20, 'COCO', 'w'),
    (i, j) => {
      const s = (i - 28) * .45;
      if (box(i, j, 16, 6, 32, 8)) return j === 6 ? 'w' : 'W';
      if (box(i, j, 12, 17, 28, 42)) {
        if ((j >= 19 && j <= 25) || j >= 40) return 'b';
        if (box(i, j, 14, 27, 26, 38)) { const d = Math.hypot(i - 20, j - 32.5); return d < 5 ? (d > 3.9 ? 'N' : d > 2.4 ? 'w' : 's') : 'c'; }
        return 'w';
      }
      if (i > 28 && i <= 36 && j >= 17 - s && j <= 42 - s) return j >= 40 - s ? 'B' : mix(i, j) ? 'W' : 'g';
      if (j >= 9 && j < 17 && i >= 12 + (17 - j) * .5 && i <= 28 + (17 - j) * .5) return 'W';
      if (tri(i, j, 28.5, 17, 36, 13.4, 32.5, 9)) return 'G';
    },
  ] },

  temple: { bg: ['#12061f', '#1f0a33', '#2e0b58', '#4a1470'], layers: [
    (i, j) => {
      const x = Math.abs(i - 23.5);
      if (x < 1 && j >= 1 && j <= 7) return j % 2 ? 'Y' : 'y';
      if (j >= 43 && j <= 45 && x < 16) return j === 43 ? 'g' : 'G';
      for (let k = 0; k < 5; k++) {
        const b = 42 - 7 * k, bw = 8 - 1.2 * k, rw = 13 - 2 * k;
        if (j > b - 5 && j <= b && x < bw) return k === 0 && x < 2 && j > b - 4 ? 'D' : x > bw - 1.2 ? 'R' : 'r';
        if (j >= b - 6 && j <= b - 5 && x < rw) return j === b - 6 ? 'd' : 'D';
        if (j === b - 7 && x < rw && x >= rw - 1.5) return 'd';
      }
    },
    (i, j) => circ(i, j, 23.5, 19, 15) && dither(['#fff0b0', '#ffd27a', '#ffb347', '#ff8a1f'], (j - 4) / 30, i, j),
    (i, j) => (i * 37 + j * 91) % 61 === 0 && '%',
  ] },

  perreo: { bg: ['#12061f', '#1a0833', '#260b4a', '#33105e'], layers: [
    stamp(23, 18, HER, 2),
    stamp(12, 13, JORDAN, 2),
    stamp(5, 14, ['..pp', '..p.', '..p.', 'ppp.', 'pp..']),
    stamp(41, 20, ['.oo', '.o.', '.o.', 'oo.', 'oo.']),
    (i, j) => (j < 2 && i === 24) ? 'G' : circ(i, j, 24, 6, 4.5) && (i === 22 && j === 4 ? 'w' : (i + j) % 2 ? 'W' : 'g'),
    sparkles([[9, 4], [39, 7], [44, 31], [4, 30]]),
    (i, j) => j >= 44 && (((i >> 2) + (j >> 1)) % 2 ? '#5a1aa8' : '#c42fb8'),
  ] },

  matcha: { layers: [
    stamp(22, 29, ['.y.', 'yy.', '.y.', '.y.', 'yyy']),
    stamp(8, 35, ['WW.', '..W', '.W.', 'W..', 'WWW']),
    stamp(36, 38, ['oo.', '..o', '.o.', '..o', 'oo.']),
    one(stamp(4, 24, CUP), stamp(18, 18, CUP), stamp(32, 28, CUP)),
    (i, j) => box(i, j, 17, 25, 30, 44) && (j === 25 ? 'p' : 'P'),
    (i, j) => box(i, j, 3, 31, 16, 44) && (j === 31 ? 'p' : 'P'),
    (i, j) => box(i, j, 31, 35, 44, 44) && (j === 35 ? 'p' : 'P'),
    (i, j) => j > 8 && j < 17 && [21, 26].some(x => Math.abs(i - (x + 1.2 * Math.sin(j * .7 + x))) < .6) && (j > 12 ? '~' : '-'),
    sparkles([[23.5 | 0, 4], [8, 14], [40, 20]]),
  ] },

  felyx: { layers: [
    (i, j) => { for (const x of [11, 37]) { const d = Math.hypot(i - x, j - 38); if (d < 6.3) return d > 3.8 ? 'D' : d > 2.5 ? 'g' : 'G'; } },
    (i, j) => circ(i, j, 35.5, 17, 1.7) && 'y',
    (i, j) => {
      if (box(i, j, 5, 14, 12, 20)) return j < 16 ? 'f' : j === 17 ? 'e' : 'F';
      if (box(i, j, 8, 21, 25, 23)) return j === 21 ? 'd' : 'D';
      if (box(i, j, 29, 12, 39, 13)) return i > 36 ? 'd' : 'D';
      if (circ(i, j, 32, 7, 1.6)) return 'g';
      if (seg(i, j, 32, 8, 32, 11, .6)) return 'G';
      const xl = 27 + (35 - j) * .2, xr = 32 + (35 - j) * .14;
      if (j >= 14 && j <= 35 && i >= xl && i <= xr) return i > xr - 1.2 ? 'e' : 'f';
      if (box(i, j, 17, 32, 30, 35)) return 'F';
      if (((i - 16) / 12) ** 2 + ((j - 29) / 5.5) ** 2 < 1 && Math.hypot(i - 11, j - 38) > 7.5) return i < 6 && j < 30 ? 'r' : j === 28 ? 'e' : j > 32 ? 'F' : 'f';
      const d = Math.hypot(i - 37, j - 38);
      if (d > 6.8 && d < 8.4 && j < 37 && i > 30) return 'f';
      if (seg(i, j, 36.5, 38, 33.5, 15, .9)) return 'G';
    },
  ] },
  lentil: { layers: [
    (i, j) => [[6, 40], [41, 42], [43, 36]].some(([x, y]) => ((i - x) / 2.6) ** 2 + ((j - y) / 1.6) ** 2 < 1) && ((i + j) % 3 ? 'Y' : '#b85a12'),
    text(12, 11, 'LENTIL', 'y'), text(14, 17, 'CHIPS', 'w'),
    (i, j) => {
      const x = i - 23.5, hw = j < 9 || j > 40 ? 12 : 12 + 1.8 * Math.sin(Math.PI * (j - 9) / 31);
      if (j < 5 || j > 44 || Math.abs(x) > hw || ((j === 5 || j === 44) && i % 2)) return;
      if (j < 9 || j > 40) return i % 2 ? 'e' : 'E';
      if (j >= 9 && j <= 22) return 'E';
      const d = Math.hypot(x, j - 31);
      if (d < 8.5) {
        if (d > 7.5) return 'w';
        const chip = [[20, 29], [27, 32], [22, 35], [26, 27]].some(([cx, cy]) => ((i - cx) / 3) ** 2 + ((j - cy) / 2) ** 2 < 1);
        return chip ? ((i * 3 + j) % 5 ? 'Y' : '#b85a12') : 's';
      }
      return x > -9 && x < -7 ? '#c8f08a' : Math.abs(x) > hw - 1.5 ? 'E' : 'e';
    },
  ] },

  sweaters: { layers: [
    stamp(21, 3, ['...y.', 'yyyyy', '...y.', '.....', '.o...', 'ooooo', '.o...']),
    ...[[12, 'g', 'G', true], [36, 'w', 'W', false]].map(([cx, c, k, hood]) => (i, j) => {
      const x = i - cx, ax = Math.abs(x), rib = i % 2 ? c : k;
      if (!hood && ((x / 3.4) ** 2 + ((j - 11.5) / 2.4) ** 2 < 1)) return k;
      if (!hood && ((x / 4.4) ** 2 + ((j - 11.5) / 3.2) ** 2 < 1)) return rib;
      if (ax <= 6.5 && j >= 12 && j <= 36) {
        if (j > 33) return rib;
        if (hood && (ax === 2) && j < 20) return 'w';
        if (hood && j >= 26 && j <= 31 && ax <= 4.5 && (j === 26 || ax > 3.6)) return k;
        return c;
      }
      if (seg(i, j, cx - 7, 15, cx - 9.5, 32, 2.2) || seg(i, j, cx + 7, 15, cx + 9.5, 32, 2.2)) return j > 30 ? rib : c;
      if (hood && (x / 5.5) ** 2 + ((j - 10) / 4.5) ** 2 < 1) return (x / 3.2) ** 2 + ((j - 11) / 2.6) ** 2 < 1 ? k : c;
    }),
  ] },

  kindle: { layers: [
    stamp(39, 4, ['.yy.', 'y..y', '..y.', '....', '..y.']),
    stamp(4, 11, ['.cc.', 'c..c', '..c.', '....', '..c.']),
    (i, j) => {
      if (!box(i, j, 11, 4, 36, 44) || ((i === 11 || i === 36) && (j === 4 || j === 44))) return;
      if (box(i, j, 14, 7, 33, 37)) return j % 3 === 1 && j > 9 && j < 36 && i > 15 && i < 32 - (j * 7) % 5 * 2 ? 'G' : '#e8e6dc';
      if (j === 41 && i > 20 && i < 27) return 'd';
      return i === 12 || j === 5 ? 'd' : 'D';
    },
  ] },

  eyes: { layers: [
    sparkles([[4, 22], [43, 20]]),
    (i, j) => {
      const x = i - 23.5;
      for (const cx of [14, 33]) {
        const dx = i - cx, dy = j - 25, e = (dx / 7) ** 2 + (dy / 3.6) ** 2, d = Math.hypot(dx, dy + .3);
        if (e < 1) {
          if (d < 1.6) return 'k';
          if (dx > -2.6 && dx < -1 && dy < -.5 && dy > -2.6) return 'w';
          return d < 3.7 ? dither(['#d8faff', '#4dd8ff', '#2a8aff', '#1f4fa8'], d / 3.7, i, j) : 'w';
        }
        if (e < 1.6 && dy < 0) return 'h';
        if (dy === -5 && Math.abs(dx) > 2 && Math.abs(dx) < 7 && i % 2) return 'h';
        if ((dy === -9 && Math.abs(dx) < 4) || (dy === -8 && Math.abs(dx) >= 4 && Math.abs(dx) < 6.5)) return 'H';
      }
      const face = (x / 20) ** 2 + ((j - 30) / 24) ** 2 < 1;
      if (face && j > 13 + 2 * Math.sin(i * .6)) {
        if ((j === 33 && (i === 22 || i === 25)) || (j === 34 && i > 21 && i < 26 && i !== 23 && i !== 24)) return 'T';
        if ((j === 40 && Math.abs(x) < 3.5) || (j === 39 && Math.abs(x) > 3 && Math.abs(x) < 5)) return 'R';
        if ((circ(i, j, 10, 34, 2.6) || circ(i, j, 37, 34, 2.6)) && mix(i, j)) return 'm';
        return x > 14 && mix(i, j) ? 'T' : 't';
      }
      if ((x / 24) ** 2 + ((j - 28) / 32) ** 2 < 1) return (i * 3 + j) % 7 ? 'H' : '#6a3018';
    },
  ] },

  present: { layers: [
    stamp(31, 3, ['r...........', 'rr..........', 'rwwwwwwwwww.', '.wbwbwbwbwww', '..WWWWWWWWw.', '....gg......']),
    (i, j) => box(i, j, 22, 13, 25, 16) ? 'y' : [[18, 13], [29, 13]].some(([x, y]) => circ(i, j, x, y, 4.2) && !circ(i, j, x + (x < 24 ? .5 : -.5), y + .5, 1.8)) && 'Y',
    (i, j) => box(i, j, 8, 17, 39, 23) && (box(i, j, 22, 17, 25, 23) ? 'y' : j === 23 ? 'P' : 'p'),
    (i, j) => box(i, j, 10, 24, 37, 43) && (box(i, j, 22, 24, 25, 43) ? (i === 25 ? 'Y' : 'y') : i > 34 ? 'P' : (i * 3 + j * 5) % 11 === 0 ? 'm' : 'p'),
    confetti,
  ] },

  ramen: { layers: [
    (i, j) => (seg(i, j, 47, 1, 24, 14, .8) || seg(i, j, 47, 5, 25, 16, .8)) && (i < 28 ? 'N' : 'n'),
    (i, j) => j > 14 && j < 22 && [0, 1, 2, 3].some(k => Math.abs(i - (23 + k * 1.3 + .7 * Math.sin(j * 1.3 + k * 2))) < .5) && 'y',
    (i, j) => {
      if (((i - 14.5) / 3.6) ** 2 + ((j - 19.5) / 2.6) ** 2 < 1) return circ(i, j, 15, 19.5, 1.5) ? 'o' : 'w';
      const c = Math.hypot(i - 32, j - 20.5);
      if (c < 3.3) return c > 2.4 ? 'n' : '#e89a8a';
      if (circ(i, j, 21, 23, 2)) return (i === 21 && j === 23) || (i === 22 && j === 22) ? 'm' : 'w';
    },
    (i, j) => box(i, j, 35, 11, 39, 21) && (i === 37 ? 'E' : 'F'),
    (i, j) => {
      if (((i - 23.5) / 18) ** 2 + ((j - 22) / 3.8) ** 2 < 1) return (i * 5 + j * 7) % 19 === 0 ? 'e' : dither(['#ffd27a', '#ffb347', '#e8952e'], (j - 18) / 8, i, j);
      if (((i - 23.5) / 19.5) ** 2 + ((j - 22) / 4.6) ** 2 < 1) return 'w';
      const x = Math.abs(i - 23.5);
      if (j > 22 && j <= 38 && x < 19.5 * Math.sqrt(1 - ((j - 22) / 17) ** 2)) return j >= 27 && j <= 29 ? ((i + j) % 4 ? 'w' : 'r') : j > 34 ? 'R' : 'r';
      if (j > 38 && j <= 40 && x < 7) return 'R';
    },
    (i, j) => j > 1 && j < 12 && [17, 30].some(x => Math.abs(i - (x + 1.2 * Math.sin(j * .7 + x))) < .6) && (j > 6 ? '~' : '-'),
  ] },

  furnace: { bg: ['#2a0a14', '#200810', '#18060c', '#10040a'], layers: [
    (i, j) => {
      if (circ(i, j, 41, 26, 2.8)) return 'r';
      if (box(i, j, 40, 4, 42, 24)) return i === 41 && j > 4 ? 'r' : 'w';
      if (i === 44 && j % 4 === 0 && j > 4 && j < 24) return 'w';
    },
    (i, j) => {
      if (((i - 8) / 4.2) ** 2 + ((j - 31) / 2.4) ** 2 < 1) return j > 31 ? 'W' : 'w';
      const top = 31 - 6 * Math.exp(-(((i - 17) / 5.5) ** 2)) - 7 * Math.exp(-(((i - 30) / 6) ** 2));
      if (i >= 5 && i <= 42 && j >= top && j <= 33) return dither(['#ffd27a', '#ff8a1f', '#ff2e4d', '#c41f45', '#a8173a'], (j - top) / 7, i, j);
      if (box(i, j, 3, 34, 43, 35)) return j === 34 ? 'w' : 'W';
      if (box(i, j, 2, 36, 44, 38)) return 'n';
      if (box(i, j, 1, 22, 3, 38)) return 'n';
      if (box(i, j, 3, 39, 4, 42) || box(i, j, 42, 39, 43, 42)) return 'N';
    },
    (i, j) => { for (const [x, k] of [[13, 0], [22, 1], [31, 2]]) if (j > 2 && j < 22 && Math.abs(i - (x + 1.6 * Math.sin(j * .55 + k * 2))) < .7) return j < 9 ? '+' : j < 15 ? 'u' : 'q'; },
  ] },

  kodak: { layers: [
    sparkles([[44, 8], [3, 40], [22, 44]]),
    ...[[4, 19, 'o', '#b85a12'], [25, 26, 'e', 'E']].map(([x, y, c, k]) => (i, j) => {
      if (j === y - 1 && i >= x + 14 && i <= x + 16) return 'r';
      const ring = Math.hypot(i - x - 3, j - y + 5);
      if (ring >= 2 && ring < 3.1) return 'g';
      if (i === x + 3 && j >= y - 2 && j < y) return 'D';
      if (!box(i, j, x, y, x + 18, y + 12) || ((i === x || i === x + 18) && (j === y || j === y + 12))) return;
      const d = Math.hypot(i - x - 12, j - y - 6.5);
      if (d < 4.4) return d > 3.3 ? 'D' : d > 2 ? 'B' : i < x + 12 && j < y + 6 ? 'w' : '#0a1a3a';
      if (box(i, j, x + 2, y + 2, x + 6, y + 4)) return 'W';
      if (box(i, j, x + 2, y + 7, x + 4, y + 9)) return 'D';
      if (j === y + 11) return 'y';
      return j > y + 9 || i === x + 18 ? k : c;
    }),
  ] },

  wordle: { layers: [
    (i, j) => {
      const x = i - 4, c = Math.floor(x / 8), r = Math.floor(j / 8), lx = x % 8, ly = j % 8;
      if (x < 0 || c > 4 || r > 5 || lx === 7 || ly === 7) return;
      const row = [['ADIEU', 'ggyyy'], ['CUTIE', 'GGGGG']][r];
      if (!row) return lx === 0 || ly === 0 || lx === 6 || ly === 6 ? 'd' : '#16161c';
      return FONT[row[0][c]][ly - 1]?.[lx - 2] === 'w' ? 'w' : { g: '#4e4e5c', y: '#d8b03a', G: '#5ab45a' }[row[1][c]];
    },
  ] },

  flowers: { layers: [
    (i, j) => box(i, j, 23, 35, 25, 37) ? 'R' : [18.5, 29.5].some(x => ((i - x) / 4.5) ** 2 + ((j - 35) / 2) ** 2 < 1 && ((i - x) / 2.5) ** 2 + ((j - 35) / .8) ** 2 >= 1) ? 'r' : (seg(i, j, 23, 38, 20, 44, .7) || seg(i, j, 25, 38, 28, 44, .7)) && 'r',
    (i, j) => tri(i, j, 9, 27, 39, 27, 24, 47) && (seg(i, j, 24, 47, 17, 27, .5) || seg(i, j, 24, 47, 31, 27, .5) ? '#d8a8c0' : '#f6d6e6'),
    ...[[24, 22, 4.2, 'r'], [16, 21, 3.8, 'm'], [32, 21, 3.8, 'p'], [11, 15, 3.6, 'o'], [37, 15, 3.6, 'm'], [20, 14, 4, 'w'], [28, 14, 4, 'y'],
      [24, 7, 3.8, 'p'], [15, 8, 3.4, 'r'], [33, 8, 3.4, 'o'], [8, 23, 3, 'w'], [40, 23, 3, 'y'], [24, 15, 3, 'm']].map(([x, y, r, c]) => (i, j) => {
      const d = Math.hypot(i - x, j - y);
      if (d >= r) return;
      const [l, m, k] = { r: ['#ff7a8a', '#ff2e4d', '#a8173a'], m: ['#ffb0d8', '#ff6ab4', '#c43a8a'], p: ['#e0a0ff', '#b44dff', '#6a2aa8'],
        w: ['#ffffff', '#f0eef8', '#c8c8d4'], o: ['#ffc080', '#ff8a1f', '#b85a12'], y: ['#fff0b0', '#ffd27a', '#d8a030'] }[c];
      const p = Math.cos(Math.atan2(j - y, i - x) * 5);
      return d < r * .32 ? (c === 'y' ? 'n' : 'y') : d > r - 1 && p < 0 ? k : p > .3 && d > r * .5 ? l : m;
    }),
    (i, j) => [[7, 10], [41, 9], [3, 19], [45, 20], [15, 1], [33, 1]].some(([x, y]) => seg(i, j, 24, 22, x, y, 1.8)) && ([[7, 10], [41, 9], [3, 19], [45, 20], [15, 1], [33, 1]].some(([x, y]) => seg(i, j, 24, 22, x, y, .5)) ? 'e' : 'E'),
    (i, j) => tri(i, j, 5, 21, 43, 21, 24, 47) && '#d8a8c0',
    (i, j) => j < 30 && (i * 31 + j * 17) % 37 === 0 && '*',
  ] },

  kiss: { layers: [
    (i, j) => {
      if (box(i, j, 13, 38, 47, 39) || box(i, j, 13, 31, 47, 32) || box(i, j, 13, 34, 47, 35)) return j === 39 ? 'N' : 'n';
      if ((i === 14 || i === 46) && j > 30 && j < 45) return 'N';
    },
    stamp(16, 12, ['..hhhh..', '.hhhhhhh', 'hhhhhhtt', 'hhhhtttt', 'hhhthhtt', '.hhttttt', '..tttttR', '..ttttt.', '...tt...', '.ooooo..', 'ooooooo.', 'oooooooo'], 2),
    stamp(32, 12, flip(['..HHHH..', '.HHHHHHH', 'HHHHHHtt', 'HHHHtttt', 'HHHthhtt', 'HHHttttt', 'HHHttttR', 'HHHtttt.', 'HH.tt...', 'Hppppp..', 'ppppppp.', 'pppppppp']), 2),
    text(26, 3, 'CLUB', 'm'),
    one(
      stamp(1, 21, ['w.....', 'ww....', 'wwwwww', '.wwwww', '.w...w']),
      stamp(7, 26, ['m.....', 'mm....', 'mmmmmm', '.mmmmm', '.m...m']),
      stamp(13, 22, ['c...', 'cc..', 'cccc', '.ccc', '.c.c'])),
    (i, j) => {
      if (tri(i, j, 0, 14, 17, 14, 8.5, 3)) return Math.floor((i - 8.5) / (j - 2) * 4 + 10) % 2 ? 'r' : 'w';
      if (j === 15 && i <= 17) return i % 2 ? 'y' : 'R';
      if ([2, 8, 14].includes(i) && j > 15 && j < 39) return 'y';
      if (box(i, j, 0, 39, 17, 41)) return j === 40 && i % 3 === 0 ? 'y' : 'R';
    },
    (i, j) => box(i, j, 18, 0, 47, 41) && (j === 10 ? 'p' : j % 4 === 0 || (i + (Math.floor(j / 4) % 2) * 4) % 8 === 0 ? '#1a1224' : '#2a1e38'),
    (i, j) => j > 41 && (j === 42 ? 'd' : '#1c1824'),
  ] },

  pool: { layers: [
    (i, j) => seg(i, j, 11.8, 25, -2, 31, .9) && (i > 10 ? 'c' : i < 3 ? 'N' : 'Y'),
    ...[[14, 24, 'w'], [29, 24, 'y'], [32, 22.5, 'B'], [32, 25.5, 'r'], [35, 21, 'p'], [35, 24, 'D'], [35, 27, 'o']].map(([x, y, c]) => (i, j) =>
      circ(i, j, x, y, 1.7) && (i === Math.floor(x - .5) && j === Math.floor(y - .5) && c !== 'w' ? 'w' : c)),
    (i, j) => {
      if (!box(i, j, 3, 9, 44, 39)) return;
      if ([[5, 11], [42, 11], [5, 37], [42, 37], [23.5, 10], [23.5, 38]].some(([x, y]) => circ(i, j, x, y, 2))) return 'k';
      if (!box(i, j, 6, 12, 41, 36)) return (j === 10 || j === 38) && (i - 3) % 6 === 0 ? 'y' : i === 3 || i === 44 || j === 9 || j === 39 ? 'N' : 'n';
      return dither(['#3aa860', '#2a8a4e', '#1f6e3c'], Math.hypot(i - 23.5, j - 24) / 22, i, j);
    },
  ] },

  train: { layers: [
    ...[[6, 5, 'm'], [16, 9, 'c'], [30, 3, 'y'], [40, 8, 'm'], [23, 0, 'p']].map(([x, y, c]) => stamp(x, y, ['k...k', '.k.k.', c + c + 'k' + c + c, c + c + 'k' + c + c, '.' + c + 'k' + c + '.', c + c + '.' + c + c])),
    stamp(19, 21, ['.hhh..HHH.', '.ttt.HtttH', '.ttt.HtttH', 'ooooo.ppp.', 'oooooppppp']),
    (i, j) => {
      if (box(i, j, 2, 16, 45, 32) && !(i > 42 && j < 19) && !(i === 2 && (j === 16 || j === 32))) {
        if (j < 18) return 'W';
        if ([[5, 13], [18, 28], [32, 39]].some(([a, b]) => i >= a && i <= b && j >= 20 && j <= 27)) return j === 20 ? 'w' : 'c';
        if (j === 29) return 'y';
        return j > 30 ? 'R' : 'r';
      }
      for (const x of [8, 16, 31, 39]) { const d = Math.hypot(i - x, j - 33); if (d < 2.6) return d < 1 ? 'g' : 'D'; }
      if (j === 36) return 'g';
      if (j === 37 && i % 4 < 2) return 'n';
    },
    (i, j) => j > 30 + 3 * Math.sin(i * .2) + 2 * Math.sin(i * .5 + 1) && dither(['#2f5a2a', '#1e3f1e', '#142a16'], (j - 28) / 20, i, j),
  ] },

  club: { layers: [
    (i, j) => j > 40 + 2 * Math.cos(i * .9) && ((i * 7) % 5 ? '#1a1028' : '#241838'),
    text(5, 4, 'WC', 'c'),
    (i, j) => box(i, j, 3, 2, 13, 10) && 'D',
    stamp(9, 15, JORDAN, 2), stamp(25, 15, HER, 2),
    (i, j) => seg(i, j, 0, 0, 47, 40, .6) ? 'z' : seg(i, j, 47, 0, 0, 44, .6) ? 'q' : seg(i, j, 24, 0, 47, 30, .6) ? '%' : seg(i, j, 24, 0, 0, 28, .6) && 'z',
  ] },

  restaurant: { layers: [
    stamp(23, 3, ['.y', 'yy', 'wy', 'oo']),
    (i, j) => box(i, j, 23, 8, 24, 15) ? (i === 24 ? 'W' : 'w') : box(i, j, 21, 16, 26, 17) && 'y',
    (i, j) => circ(i, j, 23.5, 5, 3.4) && '+',
    ...[6, 41].map(x => (i, j) => {
      if (((i - x) / 3.4) ** 2 + ((j - 7) / 3.6) ** 2 < 1 && j >= 4) return j >= 7 ? 'R' : 'W';
      if (i === x && j > 10 && j < 15) return 'W';
      if (j === 15 && Math.abs(i - x) < 3) return 'W';
    }),
    (i, j) => { const [u, v] = turn(i, j, 13, 28, -.4); return (u / 6.5) ** 2 + (v / 4) ** 2 < 1 && (v > 2.4 ? '#e89a8a' : Math.abs((u + v * 1.2 + 30) % 3) < .9 ? 'N' : 'n'); },
    (i, j) => { const [u, v] = turn(i, j, 35, 27, .3); return (u / 5) ** 2 + (v / 2.2) ** 2 < 1 && (v < -.8 ? 'Y' : '#fff0e8'); },
    (i, j) => circ(i, j, 35, 29, 6.5) && ((i * 5 + j * 3) % 7 === 0 ? 'e' : (i * 5 + j * 3) % 4 === 0 ? 'S' : 's'),
    (i, j) => { for (const x of [13, 35]) { const d = Math.hypot(i - x, j - 28); if (d < 10.5) return x === 13 && Math.abs(d - 8.2) < .6 && (i + j) % 3 === 0 ? 'R' : d > 8.8 ? 'W' : 'w'; } },
  ] },

  girl: { layers: [
    sparkles([[6, 8], [41, 6], [4, 30], [43, 27], [10, 42], [38, 43]]),
    stamp(13, 3, HER, 3),
    (i, j) => ((i - 23.5) / 13) ** 2 + ((j - 45) / 2.2) ** 2 < 1 && (mix(i, j) ? '%' : '+'),
  ] },

  minecraft: { layers: [
    stamp(17, 32, ['yy', 'nn', 'nn', 'nn']), stamp(29, 32, ['yy', 'nn', 'nn', 'nn']),
    stamp(6, 40, ['r.y', 'e.e', 'e.e', 'e.e']), stamp(39, 40, ['y.r', 'e.e', 'e.e', 'e.e']),
    (i, j) => {
      const bx = Math.floor((i - 4) / 4), by = Math.floor(j / 4), lx = (i - 4) & 3, ly = j & 3, n = (i * 7 + j * 13) % 9 === 0;
      const plank = ly === 3 || (lx === 0 && by % 2) ? '#8a6a3a' : n ? '#a0804a' : '#b8945a';
      const glass = lx === 0 || ly === 0 ? '#c8c8d4' : lx === ly ? 'w' : 'c';
      if (by === 11) return ly === 0 ? (mix(i, j) ? '#5ab43c' : '#4a9a30') : n ? '#5a3a20' : '#7a5034';
      if (by === 10) return bx >= 0 && bx <= 9 && ((i * 3 + j * 7) % 5 < 2 ? '#8a8a92' : (i * 5 + j * 3) % 7 === 0 ? '#5a5a62' : '#a8a8b0');
      if (by >= 6 && bx >= 0 && bx <= 9) {
        if (bx === 0 || bx === 9) return lx % 2 ? '#5a3a1e' : '#6a4a2a';
        if ((bx === 4 || bx === 5) && by >= 8) return bx === 4 && lx === 3 && by === 9 && ly === 1 ? 'k' : by === 8 && ly > 0 && lx > 0 && lx < 3 ? 'c' : lx === 0 ? '#6a4a2a' : '#8a6a3a';
        if ([1, 2, 7, 8].includes(bx) && by <= 7) return glass;
        return plank;
      }
      if (by <= 5) {
        const r = 5 - by;
        if (bx === r - 1 || bx === 10 - r) return ly === 3 ? '#4a3018' : '#6a4a2a';
        if (bx > r - 1 && bx < 10 - r) return by === 3 && (bx === 4 || bx === 5) ? glass : plank;
      }
    },
  ] },
};

function drawArt(a, rare) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), N = 48, L = a.layers;
  c.width = c.height = N;
  const at = (i, j) => {
    if (i < 0 || j < 0 || i >= N || j >= N) return [];
    for (let n = 0; n < L.length; n++) { const k = L[n](i, j); if (k) return [k, n]; }
    return [];
  };
  const rays = { epic: EPIC.slice(2), legendary: GOLD.slice(2) }[rare];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const [k, n = L.length] = at(i, j), dx = i - 23.5, dy = j - 23.5;
    const edge = !SOFT.includes(k) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => { const [q, m] = at(i + u, j + v); return q && m < n && !SOFT.includes(q); });
    x.fillStyle = edge ? PAL.k : k ? PAL[k] || k
      : rays || rare === 'infinity' ? ((s, v) => dither(s % 2 ? rays || [HUES[s >> 1], HUES[s >> 1], RAYS[0]] : RAYS, v, i, j))(Math.atan2(dy, dx) / Math.PI * 6 + 6 | 0, Math.hypot(dx, dy) / (rays ? 34 : 48))
      : dither(a.bg || DUSK, j / N, i, j);
    x.fillRect(i, j, 1, 1);
  }
  return c.toDataURL();
}
