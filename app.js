const YEAR = 2026;
const PREVIEW = new URLSearchParams(location.search).has('preview');

const NEON = ['#05d9e8', '#ff2a6d', '#f9f002', '#b026ff'];
const PAL = { k: '#05d9e8', r: '#2b0f54', o: '#b026ff', y: '#ff2a6d', p: '#ff2a6d', w: '#d1f7ff' };
const LID = [
  '..yy....yy..',
  '.y..y..y..y.',
  '...yyyyyy...',
  'kkkkkyykkkkk',
  'korrryyrrrok',
  'kkkkkyykkkkk',
];
const BOX = [
  '.korryyrrok.',
  '.krrryyrrrk.',
  '.krrryyrrrk.',
  '.krrryyrrrk.',
  '.krrryyrrrk.',
  '.kkkkkkkkkk.',
];
const HEART = [
  '.kkk...kkk.',
  'kpppk.kpppk',
  'kpwppkppppk',
  'kpwpppppppk',
  'kpppppppppk',
  '.kpppppppk.',
  '..kpppppk..',
  '...kpppk...',
  '....kpk....',
  '.....k.....',
];
const sprite = rows => {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = rows[0].length; c.height = rows.length;
  rows.forEach((r, j) => [...r].forEach((ch, i) => PAL[ch] && (x.fillStyle = PAL[ch], x.fillRect(i, j, 1, 1))));
  return c.toDataURL();
};
const SRC = { lid: sprite(LID), box: sprite(BOX), gift: sprite([...LID, ...BOX]), heart: sprite(HEART) };
document.body.style.setProperty('--heart', `url(${SRC.heart})`);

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
    if (!(i % 3)) e.src = SRC.heart;
    e.style.cssText = `--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r}px;background:${i % 3 ? NEON[i % 4] : 'none'}`;
    e.onanimationend = () => e.remove();
    modal.append(e);
  }
}

// Neon pixel rain, drawn at 1/4 resolution and scaled up.
const cv = $('#rain'), cx = cv.getContext('2d');
let drops = [];
const resize = () => {
  cv.width = innerWidth / 4 | 0; cv.height = innerHeight / 4 | 0;
  drops = Array.from({ length: 50 }, (_, i) => [Math.random() * cv.width | 0, Math.random() * cv.height, Math.random() * 0.6 + 0.2, NEON[i % 2]]);
};
resize();
addEventListener('resize', resize);
(function tick() {
  cx.clearRect(0, 0, cv.width, cv.height);
  for (const f of drops) {
    f[1] = (f[1] + f[2]) % cv.height;
    cx.fillStyle = f[3];
    cx.fillRect(f[0], f[1] | 0, 1, 3);
  }
  requestAnimationFrame(tick);
})();
