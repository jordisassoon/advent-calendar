// Gift art: 48x48 pixel scenes for the card faces. A scene is a list of layers (i, j) => colour, front to back;
// colours are palette letters or '#hex'. Solid pixels get outlined against whatever is behind them; soft ones
// (smoke, glow, sparkles) don't. Empty pixels show the backdrop: a dithered gradient, or rays for rare cards.
const PAL = {
  k: '#0a0a0c', w: '#ffffff', W: '#d8d8e4', g: '#a8a8b8', G: '#78788a', d: '#4e4e5c', D: '#2a2a32',
  r: '#ff2e4d', R: '#a8173a', o: '#ff8a1f', y: '#ffd27a', Y: '#ffb347', p: '#b44dff', P: '#4a2470',
  m: '#ff6ab4', b: '#4da6ff', B: '#1f4fa8', c: '#9af0ff', n: '#9a5a34', N: '#5a3018',
  t: '#f6c29a', h: '#2a1a1e', H: '#8a4422', e: '#9ad84a', E: '#3f7a2a', f: '#2a8a4e', F: '#17502e',
  s: '#f4ecd8', S: '#cdbb94', a: '#c8603e', A: '#84362a',
  '~': '#c8c8d4', '-': '#6e6e7c', '*': '#ffffff', '+': '#ffd27a', '%': '#ff9ad0',
};
const SOFT = '~-*+%';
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

const JORDAN = ['..hhh..', '.hhhhh.', '.httth.', '.tktkt.', '.ttttt.', '..ttt..', '.ooooo.', 'ooooooo', 'ooooooo', 't.ooo.t', '.BBBBB.', '.BB.BB.', '.BB.BB.', '.dd.dd.'];
const HER = ['.HHHHH.', 'HHHHHHH', 'HHtttHH', 'HtktktH', 'HtttttH', 'HHtttHH', 'HpppppH', 'ppppppp', 'ppppppp', 't.ppp.t', '.ppppp.', 'ppppppp', '..t.t..', '..d.d..'];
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
    stamp(13, 20, ['www.www.www.www', 'w...w.w.w...w.w', 'w...w.w.w...w.w', 'w...w.w.w...w.w', 'www.www.www.www']),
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
};

function drawArt(a, rare) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), N = 48, L = a.layers;
  c.width = c.height = N;
  const at = (i, j) => {
    if (i < 0 || j < 0 || i >= N || j >= N) return [];
    for (let n = 0; n < L.length; n++) { const k = L[n](i, j); if (k) return [k, n]; }
    return [];
  };
  const rays = { legendary: GOLD.slice(2), shiny: FOIL.slice(3) }[rare];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const [k, n = L.length] = at(i, j), dx = i - 23.5, dy = j - 23.5;
    const edge = !SOFT.includes(k) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => { const [q, m] = at(i + u, j + v); return q && m < n && !SOFT.includes(q); });
    x.fillStyle = edge ? PAL.k : k ? PAL[k] || k
      : rays ? dither((Math.atan2(dy, dx) / Math.PI * 6 + 6 | 0) % 2 ? rays : RAYS, Math.hypot(dx, dy) / 34, i, j)
      : dither(a.bg || DUSK, j / N, i, j);
    x.fillRect(i, j, 1, 1);
  }
  return c.toDataURL();
}
