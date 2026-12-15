const YEAR = 2026;
const PREVIEW = new URLSearchParams(location.search).has('preview');

// Sprites are shape functions (x, y) => colour, with ordered dithering between tones and an automatic outline.
const NEON = ['#ff2e4d', '#ff8a1f', '#b44dff', '#ffffff'];
const FOIL = ['#ffd27a', '#ffb347', '#ff8a1f', '#ff5a33', '#ff2e4d', '#e0217a', '#c42fb8', '#b44dff', '#8a2fe0', '#5a1aa8'];
const RAYS = ['#3a0f6e', '#2e0b58', '#240845', '#1a0533'];
const METAL = ['#ffffff', '#d8d8e4', '#a8a8b8', '#78788a', '#4e4e5c'];
const GREY = ['#7a7a84', '#686872', '#585861', '#4a4a52', '#3e3e45', '#333339'];
const DARK = ['#2a2433', '#1c1824', '#121016', '#0a090c'];
const GOLD = ['#fff6c8', '#ffe7a0', '#ffd27a', '#ffc04a', '#ffb347', '#e8952e', '#c8761f', '#a85a14', '#7a3e0c'];
const EPIC = ['#f6dcff', '#e8b0ff', '#d48aff', '#c06aff', '#b44dff', '#9a3ae8', '#7a2ad0', '#5a1aa8', '#3e1080'];
const PRISM = ['#ffffff', '#ffd27a', '#ff8a1f', '#ff2e4d', '#ff4dd8', '#b44dff', '#7a8aff', '#4dd8ff', '#5ae0a0'];
const HUES = ['#ff2e4d', '#ff8a1f', '#ffd27a', '#5ae0a0', '#4dd8ff', '#b44dff'];
const SPARK = ['#ffffff', '#fff6c8', '#ffd27a', '#ffb347', '#ff8a1f'];
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dither = (t, v, i, j) => t[Math.max(0, Math.min(t.length - 1, v * (t.length - 1) + B4[(j & 3) * 4 + (i & 3)] / 16 | 0))];
const sprite = (w, h, f, out = '#0a0a0c') => {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = w + 2; c.height = h + 2;
  const at = (i, j) => i >= 0 && j >= 0 && i < w && j < h && f(i, j);
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
    const col = at(i, j) || ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => at(i + a, j + b)) && out);
    if (col) x.fillStyle = col, x.fillRect(i + 1, j + 1, 1, 1);
  }
  return c.toDataURL();
};
const sparkle = (dx, dy, r, i, j) => Math.abs(dx) ** .65 + Math.abs(dy) ** .65 < r ** .65 && dither(SPARK, Math.hypot(dx, dy) / r, i, j);
const Q = ['.#####.', '##...##', '##...##', '....##.', '...##..', '...##..', '.......', '...##..', '...##..'];

// Pack: 30x42, serrated metal seals, beveled holo foil with streaks, metal-ringed badge, name band.
const pack = (foil, mark, holo) => (i, j) => {
  if (j < 4 || j > 37) {
    if ((j === 0 || j === 41) && i % 2) return null;
    return j === 3 || j === 38 ? METAL[4] : METAL[[0, 1, 2][i % 3] + (j > 37)];
  }
  if (i === 0) return foil[0];
  if (i === 29) return foil[foil.length - 1];
  const dx = i - 14.5, dy = j - 17, d = Math.hypot(dx, dy);
  if (d < 9) return d >= 7.6 ? dither(METAL, (dy + 9) / 18, i, j) : mark(dx, dy, i, j) || dither(DARK, d / 7.6, i, j);
  if (j > 29 && j < 35) return j === 32 && i > 6 && i < 23 && i % 4 ? METAL[1] : DARK[2];
  if (holo && ((i + j * .6) % 13 < 1.3 || (i + j * .6) % 13 > 12.4)) return '#fff';
  return dither(foil, (i / 29 + (j - 4) / 33) / 2, i, j);
};
const shiny = pack(FOIL, (dx, dy, i, j) => sparkle(dx, dy, 7.4, i, j) || sparkle(dx + 3.5, dy + 3.5, 1.6, i, j), true);
const grey = pack(GREY, (dx, dy, i, j) => Q[j - 13]?.[i - 11] === '#' && '#c0c0cc');
const torn = (i, j) => j < 7 + i % 2;

// Card: 26x36, metallic frame, name bar, holo art with rays and sparkle, text box, rarity gem.
const mini = pal => (i, j) => {
  if ((i < 1 || i > 24) && (j < 1 || j > 34)) return null;
  if (i < 2 || i > 23 || j < 2 || j > 33) return dither(pal, (i / 25 + j / 35) / 2, i, j);
  if (j < 5) return j === 3 && i > 4 && i < 17 && i % 4 ? '#f2f0f7' : DARK[1];
  if (j < 21) {
    if (i < 3 || i > 22 || j === 5 || j === 20) return DARK[3];
    const dx = i - 12.5, dy = j - 12.5;
    return sparkle(dx, dy, 5.5, i, j) || dither((Math.atan2(dy, dx) / Math.PI * 6 + 6 | 0) % 2 ? pal.slice(2) : RAYS, Math.hypot(dx, dy) / 11, i, j);
  }
  if (j > 28 && j < 32 && i > 18 && i < 22) return sparkle(i - 20, j - 30, 2.5, i, j) || '#e8e6f0';
  return j % 3 === 0 && j < 30 && i > 3 && i < (j % 6 ? 21 : 15) ? '#8a8a96' : j < 23 ? DARK[1] : '#e8e6f0';
};

// Big card (any size): rounded corners, dithered metallic frame. The back has a lattice and badge; the face is blank paper under a name bar.
const edge = (w, h, i, j) => Math.min(i, w - 1 - i, j, h - 1 - j);
const corner = (w, h, i, j) => Math.min(i, w - 1 - i) + Math.min(j, h - 1 - j) < 2;
const frame = (w, h, inner, pal = FOIL) => (i, j) => {
  if (corner(w, h, i, j)) return null;
  const e = edge(w, h, i, j), b = Math.max(2, w / 22 | 0);
  return e < b ? dither(pal, (i / w + j / h) / 2, i, j) : e === b ? DARK[3] : inner(i, j);
};
const back = (w, h) => frame(w, h, (i, j) => {
  const dx = i - (w - 1) / 2, dy = j - (h - 1) / 2, d = Math.hypot(dx, dy), r = w * .28, p = Math.max(4, w / 8 | 0);
  if (d < r) return d > r * .8 ? dither(METAL, (dy + r) / (2 * r), i, j) : sparkle(dx, dy, r * .75, i, j) || dither(DARK, d / r, i, j);
  return (i + j) % p === 0 || (i - j + 999 * p) % p === 0 ? '#4a1a80' : dither(['#24123a', '#1a0d2c', '#11081e'], j / h, i, j);
});
const face = (w, h, pal) => frame(w, h, (i, j) => j < 15 ? DARK[1] : '#efedf5', pal);

const SRC = {
  pack: sprite(30, 42, shiny), locked: sprite(30, 42, grey, '#1c1c20'),
  lid: sprite(30, 42, (i, j) => torn(i, j) && shiny(i, j)),
  box: sprite(30, 42, (i, j) => !torn(i, j) && shiny(i, j)),
  peek: sprite(26, 36, back(26, 36)), back: sprite(88, 124, back(88, 124)),
  spark: sprite(11, 11, (i, j) => sparkle(i - 5, j - 5, 5.5, i, j), null),
};
for (const [r, p] of Object.entries({ common: FOIL, epic: EPIC, legendary: GOLD, infinity: PRISM })) {
  SRC['card_' + r] = sprite(26, 36, mini(p));
  SRC['face_' + r] = sprite(88, 124, face(88, 124, p));
}
document.body.style.setProperty('--pack', `url(${SRC.pack})`);

const $ = s => document.querySelector(s);
const opened = new Set(JSON.parse(localStorage.opened || '[]'));
const unlocked = d => PREVIEW || new Date() >= new Date(YEAR, 11, d);
const isToday = d => new Date().toDateString() === new Date(YEAR, 11, d).toDateString();

// Roadmap: a snake of rows, left-to-right then right-to-left, joined by curved turns.
const COLS = 8, ROW = 150, map = $('#map'), nodes = [];
const pos = i => {
  const r = i / COLS | 0, c = r % 2 ? COLS - 1 - i % COLS : i % COLS;
  return [10 + c * 80 / (COLS - 1), 75 + r * ROW + 12 * Math.sin(c * 1.4)];
};
map.style.height = Math.ceil(31 / COLS - 1) * ROW + 150 + "px";
const dot = (d, left, top) => {
  const e = document.createElement('i');
  e.className = 'dot';
  e.dataset.d = d;
  e.style.cssText = `left:${left};top:${top}px`;
  map.append(e);
};

for (let d = 1; d <= 31; d++) {
  const [x, y] = pos(d - 1);
  if (d > 1) {
    const [px, py] = pos(d - 2);
    if (px !== x) for (const t of [.35, .5, .65]) dot(d, `${px + (x - px) * t}%`, py + (y - py) * t);
    else for (let k = 1; k < 8; k++) {
      const a = Math.PI * (k / 8 - .5);
      dot(d, `calc(${x}% + ${(x > 50 ? 1 : -1) * ROW / 2 * Math.cos(a)}px)`, py + ROW / 2 * (1 + Math.sin(a)));
    }
  }
  const b = document.createElement('button');
  b.innerHTML = `<img alt=""><span>${d}</span>`;
  b.style.cssText = `left:${x}%;top:${y}px;--i:${d}`;
  b.onclick = () => unlocked(d) ? openGift(d, b) : locked(b, d);
  map.append(b);
  nodes.push(b);
}

function paint() {
  nodes.forEach((b, i) => {
    const d = i + 1, s = opened.has(d) ? 'opened' : unlocked(d) ? 'ready' : 'locked', rare = GIFTS[i]?.rare || 'common';
    b.className = `node ${s}${isToday(d) ? ' today' : ''}${s === 'opened' ? ' ' + rare : ''}`;
    b.firstChild.src = s === 'opened' ? SRC['card_' + rare] : SRC[s === 'ready' ? 'pack' : 'locked'];
  });
  document.querySelectorAll('.dot').forEach(e => e.classList.toggle('lit', unlocked(+e.dataset.d)));
}
paint();
setInterval(paint, 60000);

let toastTimer;
function locked(b, d) {
  const n = Math.ceil((new Date(YEAR, 11, d) - new Date()) / 864e5);
  b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
  $('#toast').textContent = `Locked! ${n} day${n > 1 ? 's' : ''} to go`;
  $('#toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('on'), 1800);
}

// Opening sequence: sealed pack drops in; click rips the top, the card slides out face down,
// whirls to the centre, a starburst goes off, and the card flips to show the gift on its face.
const modal = $('#modal'), gift = $('#gift');
$('#lid').src = SRC.lid; $('#box').src = SRC.box; $('#peek').src = SRC.peek; $('#card .back').src = SRC.back;
$('#close').onclick = () => modal.hidden = true;
modal.onclick = e => e.target === modal && (modal.hidden = true);

function openGift(d, b) {
  const g = GIFTS[d - 1] || {}, img = $('#card .art');
  $('#card h2').textContent = g.name || `December ${d}`;
  $('#card footer b').textContent = g.rare || '';
  $('#card footer span').textContent = `Dec ${d}`;
  $('#card p').textContent = '';
  $('#card p').hidden = !g.text;
  img.hidden = !(g.art || g.img);
  if (!img.hidden) img.src = g.art ? drawArt(ART[g.art], g.rare) : g.img;
  img.classList.toggle('px', !!g.art);
  modal.className = g.rare || '';
  modal.style.setProperty('--face', `url(${SRC['face_' + (g.rare || 'common')]})`);
  modal.hidden = false;
  if (opened.has(d)) return reveal(g);
  modal.classList.add('wrapped');
  gift.onclick = () => {
    gift.onclick = null;
    opened.add(d);
    localStorage.opened = JSON.stringify([...opened]);
    paint();
    if (g.rare === 'infinity') {
      modal.classList.add('charge');
      setTimeout(() => (flash(), rings(), modal.classList.add('blast')), 1900);
      setTimeout(() => (burst(g.rare), flash(), reveal(g)), 4700);
      return;
    }
    modal.classList.add('pop');
    setTimeout(() => modal.classList.add('spin'), 1600);
    setTimeout(() => (burst(g.rare), flash(), reveal(g)), 3400);
  };
}

let typer;
function reveal(g) {
  modal.classList.add('revealed');
  const p = $('#card p'), s = g.text || '';
  let i = 0;
  clearInterval(typer);
  typer = setInterval(() => (p.textContent = s.slice(0, ++i), i >= s.length && clearInterval(typer)), 30);
}

function flash() {
  modal.classList.remove('flash');
  void modal.offsetWidth;
  modal.classList.add('flash');
}

function rings() {
  for (let k = 0; k < 3; k++) {
    const e = document.createElement('i');
    e.className = 'ring';
    e.style.animationDelay = k * .18 + 's';
    e.onanimationend = () => e.remove();
    modal.append(e);
  }
}

function burst(rare) {
  const cols = { legendary: ['#fff6c8', '#ffd27a', '#ffb347', '#ffffff'], infinity: HUES }[rare] || NEON;
  const n = { legendary: 96, infinity: 130 }[rare] || 56;
  for (let i = 0; i < n; i++) {
    const e = document.createElement(i % 2 ? 'i' : 'img'), a = Math.random() * 6.28, r = 160 + Math.random() * 260;
    e.className = 'p';
    if (!(i % 2)) e.src = SRC.spark, e.style.width = 16 + Math.random() * 28 + 'px';
    e.style.cssText += `;--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r}px;background:${i % 2 ? cols[i % cols.length] : 'none'}`;
    e.onanimationend = () => e.remove();
    modal.append(e);
  }
}

// Night sky: banded gradient with slowly twinkling stars, drawn at 1/3 resolution.
const bg = $('#bg'), g = bg.getContext('2d'), rnd = n => Math.random() * n;
const SKY = ['#060607', '#09090b', '#0c0c0f', '#0f0f13', '#121217', '#15151b', '#18181f', '#1c1b24'];
let W, H, stars;
const resize = () => {
  W = bg.width = innerWidth / 3 | 0; H = bg.height = innerHeight / 3 | 0;
  stars = Array.from({ length: W * H / 400 | 0 }, () => [rnd(W) | 0, rnd(H) | 0, rnd(7), Math.random() < .08]);
};
resize();
addEventListener('resize', resize);
(function tick(t) {
  SKY.forEach((c, k) => (g.fillStyle = c, g.fillRect(0, H * k / 8 | 0, W, H / 8 + 1 | 0)));
  for (const [x, y, p, big] of stars) {
    const s = Math.sin(t / 1500 + p);
    g.fillStyle = s > .5 ? '#fff' : s > -.3 ? '#7a7a88' : '#33333c';
    g.fillRect(x, y, 1, 1);
    if (big && s > 0) g.fillRect(x - 1, y, 3, 1), g.fillRect(x, y - 1, 1, 3);
  }
  requestAnimationFrame(tick);
})(0);
