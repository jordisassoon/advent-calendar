const YEAR = 2026;
const PREVIEW = new URLSearchParams(location.search).has('preview');

const PAL = { k: '#1a1c2c', r: '#b13e53', o: '#ef7d57', y: '#ffcd75', p: '#ff6b97', w: '#f4f4f4', g: '#38b764', d: '#257179', b: '#5d275d' };
const TREE = [
  '....y....',
  '...yyy...',
  '....g....',
  '...gwg...',
  '..ggggd..',
  '...ggd...',
  '..gwggd..',
  '.ggggggd.',
  '..ggggd..',
  '.gwggggd.',
  'gggggggdd',
  '....b....',
  '....b....',
];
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
const SRC = { lid: sprite(LID), box: sprite(BOX), gift: sprite([...LID, ...BOX]), heart: sprite(HEART), tree: sprite(TREE) };
document.body.style.setProperty('--heart', `url(${SRC.heart})`);

const $ = s => document.querySelector(s);
const opened = new Set(JSON.parse(localStorage.opened || '[]'));
const unlocked = d => PREVIEW || new Date() >= new Date(YEAR, 11, d);
const isToday = d => new Date().toDateString() === new Date(YEAR, 11, d).toDateString();

// Roadmap: nodes wind down the page, joined by pixel footsteps.
const STEP = 130, map = $('#map'), nodes = [];
const pos = i => [50 + 30 * Math.sin(i * Math.PI / 2), 90 + i * STEP];
map.style.height = 31 * STEP + 60 + 'px';

for (let d = 1; d <= 31; d++) {
  const [x, y] = pos(d - 1);
  [x > 50 ? 9 : 91, -10 - d * 37 % 60, 110 + d * 53 % 60].forEach((left, j) => {
    const tree = document.createElement('img');
    tree.className = 'tree';
    tree.src = SRC.tree;
    tree.style.cssText = `left:${left}%;top:${y + (j ? d * j * 41 % 80 - 40 : 0)}px;width:${36 + (d + j) % 3 * 12}px`;
    map.append(tree);
  });
  if (d > 1) {
    const [px, py] = pos(d - 2);
    for (let k = 1; k <= 4; k++) {
      const dot = document.createElement('i');
      dot.className = 'dot';
      dot.dataset.d = d;
      dot.style.cssText = `left:${px + (x - px) * k / 5}%;top:${py + (y - py) * k / 5}px`;
      map.append(dot);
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
(document.querySelector('.today') || nodes[0]).scrollIntoView({ block: 'center' });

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
    e.style.cssText = `--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r}px;background:${i % 3 ? Object.values(PAL)[1 + i % 5] : 'none'}`;
    e.onanimationend = () => e.remove();
    modal.append(e);
  }
}

// Chunky pixel snow, drawn at 1/4 resolution and scaled up.
const cv = $('#snow'), cx = cv.getContext('2d');
let flakes = [];
const resize = () => {
  cv.width = innerWidth / 4 | 0; cv.height = innerHeight / 4 | 0;
  flakes = Array.from({ length: 70 }, () => [Math.random() * cv.width, Math.random() * cv.height, Math.random() * 0.25 + 0.08]);
};
resize();
addEventListener('resize', resize);
(function tick() {
  cx.clearRect(0, 0, cv.width, cv.height);
  cx.fillStyle = '#f4f4f4';
  for (const f of flakes) {
    f[1] = (f[1] + f[2]) % cv.height;
    f[0] = (f[0] + Math.sin(f[1] / 8) * 0.1 + cv.width) % cv.width;
    cx.fillRect(f[0] | 0, f[1] | 0, 1, 1);
  }
  requestAnimationFrame(tick);
})();
