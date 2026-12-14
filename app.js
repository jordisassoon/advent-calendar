const YEAR = 2026;
const PREVIEW = new URLSearchParams(location.search).has('preview');

const NEON = ['#05d9e8', '#ff2a6d', '#f9f002', '#b026ff'];
// Sprites are shape functions (x, y) => colour, posterized into tone bands and outlined automatically.
const BOX = ['#7b3fd6', '#5a26a8', '#42197f', '#2e0f5e'];
const RIB = ['#ffc2d6', '#ff6b9a', '#ff2a6d', '#c4124f'];
const tone = (t, i, j, w, h) => t[Math.min(t.length - 1, (i / w + j / h) * t.length / 2 | 0)];
const sprite = (w, h, f, oy = 0) => {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = w + 2; c.height = h + 2;
  const at = (i, j) => i >= 0 && j >= 0 && i < w && j < h && f(i, j + oy);
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
    const col = at(i, j) || ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => at(i + a, j + b)) && NEON[0]);
    if (col) x.fillStyle = col, x.fillRect(i + 1, j + 1, 1, 1);
  }
  return c.toDataURL();
};
const present = (i, j) => {
  const c = Math.abs(i - 11.5);
  if (j < 7) {
    const d = Math.hypot((c - 5) / 4, (j - 4) / 3);
    return (d < 1 && (d > .45 || j > 5)) || (c < 2 && j > 3) ? tone(RIB, i, j, 24, 12) : null;
  }
  if (j > 10 && (i < 2 || i > 21)) return null;
  if (c < 2.5) return tone(RIB, i, j, 24, 24);
  if (j === 10) return BOX[3];
  if (j === 7 || i === (j > 10 ? 2 : 0)) return BOX[0];
  return tone(BOX, i, j, 24, 24);
};
const heart = (w, h) => (i, j) => {
  const x = (i + .5) / w * 2.5 - 1.25, y = 1.25 - (j + .5) / h * 2.4;
  if ((x * x + y * y - 1) ** 3 - x * x * y ** 3 > 0) return null;
  return (i - w * .3) ** 2 + (j - h * .3) ** 2 < w * h / 60 ? '#fff' : tone(RIB.slice(1), i, j, w, h);
};
const SRC = {
  lid: sprite(24, 11, present), box: sprite(24, 13, present, 11), gift: sprite(24, 24, present),
  heart: sprite(24, 22, heart(24, 22)), mini: sprite(12, 11, heart(12, 11)),
};
document.body.style.setProperty('--heart', `url(${SRC.mini})`);

const $ = s => document.querySelector(s);
const opened = new Set(JSON.parse(localStorage.opened || '[]'));
const unlocked = d => PREVIEW || new Date() >= new Date(YEAR, 11, d);
const isToday = d => new Date().toDateString() === new Date(YEAR, 11, d).toDateString();

// Roadmap: a snake of rows, left-to-right then right-to-left, joined by curved turns.
const COLS = 8, ROW = 150, map = $('#map'), nodes = [];
const pos = i => {
  const r = i / COLS | 0, c = r % 2 ? COLS - 1 - i % COLS : i % COLS;
  return [10 + c * 80 / (COLS - 1), 80 + r * ROW + 18 * Math.sin(c * 1.4)];
};
map.style.height = Math.ceil(31 / COLS) * ROW + 'px';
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
  b.style.cssText = `left:${x}%;top:${y}px`;
  b.onclick = () => unlocked(d) ? openGift(d, b) : locked(b, d);
  map.append(b);
  nodes.push(b);
}

function paint() {
  nodes.forEach((b, i) => {
    const d = i + 1, s = opened.has(d) ? 'opened' : unlocked(d) ? 'ready' : 'locked';
    b.className = `node ${s}${isToday(d) ? ' today' : ''}`;
    b.firstChild.src = s === 'opened' ? SRC.heart : SRC.gift;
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

// Opening sequence: drop in, tap, shake, lid pops, hearts burst, card rises.
const modal = $('#modal'), gift = $('#gift');
$('#lid').src = SRC.lid; $('#box').src = SRC.box;
$('#close').onclick = () => modal.hidden = true;
modal.onclick = e => e.target === modal && (modal.hidden = true);

function openGift(d, b) {
  const g = GIFTS[d - 1] || {}, img = $('#card img');
  $('#card h2').textContent = `December ${d}`;
  $('#card p').textContent = '';
  img.hidden = !g.img;
  if (g.img) img.src = g.img;
  modal.className = '';
  modal.hidden = false;
  if (opened.has(d)) return reveal(g);
  modal.classList.add('wrapped');
  gift.onclick = () => {
    gift.onclick = null;
    modal.classList.add('shake');
    setTimeout(() => {
      modal.classList.add('pop');
      burst();
      setTimeout(() => reveal(g), 600);
    }, 900);
    opened.add(d);
    localStorage.opened = JSON.stringify([...opened]);
    paint();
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

function burst() {
  for (let i = 0; i < 28; i++) {
    const e = document.createElement(i % 3 ? 'i' : 'img'), a = Math.random() * 6.28, r = 90 + Math.random() * 140;
    e.className = 'p';
    if (!(i % 3)) e.src = SRC.mini;
    e.style.cssText = `--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r}px;background:${i % 3 ? NEON[i % 4] : 'none'}`;
    e.onanimationend = () => e.remove();
    modal.append(e);
  }
}

// Night sky: banded gradient with slowly twinkling stars, drawn at 1/3 resolution.
const bg = $('#bg'), g = bg.getContext('2d'), rnd = n => Math.random() * n;
const SKY = ['#0d0221', '#110329', '#150431', '#1a0539', '#200741', '#270949', '#2f0b50', '#380d56'];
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
    g.fillStyle = s > .5 ? '#fff' : s > -.3 ? '#9a86c8' : '#4a3a78';
    g.fillRect(x, y, 1, 1);
    if (big && s > 0) g.fillRect(x - 1, y, 3, 1), g.fillRect(x, y - 1, 1, 3);
  }
  requestAnimationFrame(tick);
})(0);
