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

// Synthwave scene: banded sky, stars, striped sun, city skyline, scrolling grid floor. Drawn at 1/3 resolution.
const bg = $('#bg'), g = bg.getContext('2d'), rnd = n => Math.random() * n;
const SKY = ['#0d0221', '#130431', '#1a0640', '#24094f', '#300c5c', '#420f66', '#5a126c', '#78166f'];
const SUN = ['#f9f002', '#fdc43f', '#ff9a52', '#ff6a63', '#ff2a6d'];
let W, H, HZ, stars, city, comet;
const resize = () => {
  W = bg.width = innerWidth / 3 | 0; H = bg.height = innerHeight / 3 | 0; HZ = H * .64 | 0;
  stars = Array.from({ length: W / 3 | 0 }, () => [rnd(W) | 0, rnd(HZ * .75) | 0, rnd(7)]);
  city = [];
  for (let x = 0; x < W; x += 1 + rnd(3) | 0) {
    const w = 5 + rnd(12) | 0, h = 6 + rnd(HZ * (Math.abs(x - W / 2) < W / 6 ? .18 : .36)) | 0;
    city.push([x, w, h]);
    x += w;
  }
};
resize();
addEventListener('resize', resize);
(function tick(t) {
  SKY.forEach((c, k) => (g.fillStyle = c, g.fillRect(0, HZ * k / 8 | 0, W, HZ / 8 + 1 | 0)));
  for (const [x, y, p] of stars) g.fillStyle = Math.sin(t / 600 + p) > .6 ? '#fff' : '#5a3d8a', g.fillRect(x, y, 1, 1);
  if (!comet && Math.random() < .004) comet = [rnd(W), 0];
  if (comet) {
    comet[0] -= 2; comet[1] += 1;
    for (let k = 0; k < 8; k++) g.fillStyle = k ? '#05d9e8' : '#fff', g.fillRect(comet[0] + k * 2 | 0, comet[1] - k | 0, 2, 1);
    if (comet[1] > HZ * .7) comet = null;
  }
  const r = H * .24, cy = HZ - r * .35;
  for (let y = cy - r | 0; y < HZ; y++) {
    const f = (y - cy + r) / (2 * r), hw = Math.sqrt(r * r - (y - cy) ** 2);
    if (f > .45 && (y - (t / 120 | 0)) % 7 < (f - .45) * 12) continue;
    g.fillStyle = SUN[Math.min(4, f * 5 | 0)];
    g.fillRect(W / 2 - hw | 0, y, 2 * hw | 0, 1);
  }
  for (const [x, w, h] of city) {
    g.fillStyle = '#0a0118';
    g.fillRect(x, HZ - h, w, h);
    for (let wy = HZ - h + 2; wy < HZ - 2; wy += 3) for (let wx = x + 1; wx < x + w - 1; wx += 2) {
      const n = (wx * 31 + wy * 17 + (t / 4000 | 0) * (x % 3)) % 13;
      if (n < 3) g.fillStyle = NEON[n], g.fillRect(wx, wy, 1, 1);
    }
  }
  g.fillStyle = '#0d0221';
  g.fillRect(0, HZ, W, H - HZ);
  g.fillStyle = '#7a1675';
  const gx = (k, y) => W / 2 + k * (4 + (y - HZ) * W / 2400) | 0;
  for (let k = -30; k <= 30; k++) for (let y = HZ; y < H; y++) {
    const a = gx(k, y), b = gx(k, y + 1);
    g.fillRect(Math.min(a, b), y, Math.abs(b - a) || 1, 1);
  }
  for (let k = 0; k < 10; k++) {
    const z = ((k + t / 1200 % 1) / 10) ** 2;
    g.fillStyle = z < .1 ? '#7a1675' : '#ff2a6d';
    g.fillRect(0, HZ + z * (H - HZ) | 0, W, 1);
  }
  g.fillStyle = '#ff2a6d';
  g.fillRect(0, HZ, W, 1);
  requestAnimationFrame(tick);
})(0);
