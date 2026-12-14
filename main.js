(() => {
  const $ = (s) => document.querySelector(s);
  const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- best take (stored on this device only) ---------- */
  let best = 0;
  try { best = +localStorage.getItem('vabank-best') || 0; } catch (e) {}
  const bestEl = $('#best');
  bestEl.textContent = money(best);

  /* ---------- radio ---------- */
  const radio = $('#radio'), track = $('#track');
  track.volume = 0.6;
  const sync = () => {
    const on = !track.paused;
    radio.classList.toggle('on', on); radio.setAttribute('aria-pressed', String(on));
    $('#radioLbl').textContent = on ? 'RADIO ON' : 'RADIO OFF';
  };
  track.addEventListener('play', sync); track.addEventListener('pause', sync);
  radio.addEventListener('click', () => { if (track.paused) track.play().catch(() => {}); else track.pause(); });

  /* ---------- district HUD + reveals ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const t = e.target;
    if (t.dataset.d) { $('#dist').textContent = t.dataset.d; $('#distName').textContent = t.dataset.n; }
    else t.classList.add('in');
  }), { threshold: 0.25 });
  document.querySelectorAll('[data-d], .reveal, .comic').forEach((el) => io.observe(el));

  /* ---------- floating dice in hero ---------- */
  const hero = $('.hero');
  [[8, 18, -20, 0], [86, 22, 15, -1.5], [14, 70, 30, -3], [80, 66, -35, -4.5]].forEach(([x, y, r, d]) => {
    const die = document.createElement('div');
    die.className = 'die floaty';
    die.dataset.v = 1 + Math.floor(Math.random() * 6);
    die.style.cssText = `left:${x}%;top:${y}%;--r:${r}deg;animation-delay:${d}s;--s:56px;cursor:default`;
    die.innerHTML = '<i></i>'.repeat(9);
    die.setAttribute('aria-hidden', 'true');
    hero.appendChild(die);
  });

  /* ---------- story driver pick ---------- */
  const comic = $('#comic');
  document.querySelectorAll('.pick button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.pick button').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    comic.style.setProperty('--sheet', `url(img/${b.dataset.who}.webp)`);
    comic.classList.toggle('rocco', b.dataset.who === 'rocco');
    comic.classList.remove('in'); void comic.offsetWidth; comic.classList.add('in');
  }));

  /* ---------- pocket heist ---------- */
  const tray = $('#tray'), vault = $('#vault'), car = $('#car');
  const rollBtn = $('#roll'), scoreBtn = $('#score'), rrEl = $('#rr');
  let dice = [], rerolls = 0, phase = 'idle'; // idle | play

  const face = () => 1 + Math.floor(Math.random() * 6);
  const counts = (vals) => { const c = {}; vals.forEach((v) => (c[v] = (c[v] || 0) + 1)); return Object.values(c).sort((a, b) => b - a); };
  const runLen = (vals) => { const s = [...new Set(vals)].sort((a, b) => a - b); let best = s.length ? 1 : 0, cur = 1; for (let i = 1; i < s.length; i++) { cur = s[i] === s[i - 1] + 1 ? cur + 1 : 1; best = Math.max(best, cur); } return best; };

  function vaultScore(vals) {
    if (!vals.length) return { name: 'EMPTY', cash: 0 };
    const c = counts(vals), run = runLen(vals), sum = vals.reduce((a, b) => a + b, 0) * 100;
    const opts = [['HIGH DIE', 500]];
    if (c[0] >= 2) opts.push(['PAIR', 2000]);
    if (c[0] >= 2 && c[1] >= 2) opts.push(['TWO PAIR', 4000]);
    if (c[0] >= 3) opts.push(['THREE OF A KIND', 6000]);
    if (run >= 4) opts.push(['STRAIGHT', 8000]);
    if (c[0] >= 3 && c[1] >= 2) opts.push(['FULL HOUSE', 10000]);
    if (run >= 5) opts.push(['BIG STRAIGHT', 12000]);
    if (c[0] >= 4) opts.push(['FOUR OF A KIND', 15000]);
    if (c[0] >= 5) opts.push(['FIVE OF A KIND', 30000]);
    const [name, base] = opts[opts.length - 1];
    return { name, cash: base + sum };
  }
  function carMult(vals) {
    if (!vals.length) return { name: 'NO GAS', mult: 1 };
    const c = counts(vals);
    if (c[0] >= 4) return { name: 'FOUR MATCH', mult: 6 };
    if (c[0] >= 3) return { name: 'THREE MATCH', mult: 4 };
    if (c[0] >= 2 && c[1] >= 2) return { name: 'TWO PAIRS', mult: 3 };
    if (c[0] >= 2) return { name: 'PAIR', mult: 2 };
    return { name: 'LOOSE', mult: 1 };
  }

  function makeDie(d) {
    const b = document.createElement('button');
    b.className = 'die';
    b.dataset.v = d.v;
    b.innerHTML = '<i></i>'.repeat(9);
    b.setAttribute('aria-label', `Die showing ${d.v}, in ${d.zone}. Tap to move.`);
    b.addEventListener('click', () => {
      if (phase !== 'play') return;
      d.zone = d.zone === 'tray' ? 'vault' : d.zone === 'vault' ? 'car' : 'tray';
      render();
    });
    return b;
  }

  function render(rolledIdx = []) {
    [tray, vault, car].forEach((z) => (z.innerHTML = ''));
    dice.forEach((d, i) => {
      const el = makeDie(d);
      if (rolledIdx.includes(i) && !reduce) el.classList.add('rolling');
      ({ tray, vault, car })[d.zone].appendChild(el);
    });
    const v = vaultScore(dice.filter((d) => d.zone === 'vault').map((d) => d.v));
    const c = carMult(dice.filter((d) => d.zone === 'car').map((d) => d.v));
    $('#vRead').textContent = v.cash ? `${v.name} · ${money(v.cash)}` : '—';
    $('#cRead').textContent = `${c.name} · ×${c.mult}`;
    $('#zVault').classList.toggle('hot', v.cash > 0);
    $('#zCar').classList.toggle('hot', c.mult > 1);
    if (phase === 'play') $('#eq').innerHTML = `<b>${money(v.cash)}</b> × <u>${c.mult}</u>`;
    const loose = dice.filter((d) => d.zone === 'tray').length;
    rollBtn.textContent = phase === 'play' ? `🎲 REROLL (${rerolls})` : '🎲 ROLL';
    rollBtn.disabled = phase === 'play' && (rerolls === 0 || loose === 0);
    scoreBtn.disabled = phase !== 'play' || v.cash === 0;
    rrEl.textContent = phase === 'play' ? (loose ? `${loose} loose` : 'all placed') : '';
  }

  rollBtn.addEventListener('click', () => {
    if (phase !== 'play') {
      dice = Array.from({ length: 7 }, () => ({ v: face(), zone: 'tray' }));
      rerolls = 2; phase = 'play';
      $('#big').textContent = '$0';
      render(dice.map((_, i) => i));
      return;
    }
    const idx = [];
    dice.forEach((d, i) => { if (d.zone === 'tray') { d.v = face(); idx.push(i); } });
    rerolls--;
    render(idx);
  });

  scoreBtn.addEventListener('click', () => {
    const v = vaultScore(dice.filter((d) => d.zone === 'vault').map((d) => d.v));
    const c = carMult(dice.filter((d) => d.zone === 'car').map((d) => d.v));
    const total = v.cash * c.mult;
    phase = 'idle';
    render();
    $('#eq').innerHTML = `<b>${v.name}</b> ${money(v.cash)} × <u>${c.mult}</u>`;
    const big = $('#big');
    const t0 = performance.now(), dur = reduce ? 1 : 900;
    const tick = (t) => { const k = Math.min(1, (t - t0) / dur); big.textContent = money(total * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    big.classList.remove('pop'); void big.offsetWidth; big.classList.add('pop');
    if (total >= 30000 && !reduce) { const t = $('#table'); t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake'); }
    burst(big, Math.min(24, 4 + Math.floor(total / 8000)));
    if (total > best) {
      best = total; bestEl.textContent = money(best);
      try { localStorage.setItem('vabank-best', String(best)); } catch (e) {}
      $('#eq').innerHTML += ' · <b>NEW BEST!</b>';
    }
    rollBtn.textContent = '🎲 ROLL AGAIN';
  });

  function burst(el, n) {
    if (reduce) return;
    const r = el.getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.className = 'coin'; s.textContent = '$';
      s.style.left = r.left + r.width / 2 + 'px'; s.style.top = r.top + r.height / 2 + 'px';
      const a = Math.random() * Math.PI * 2, d = 80 + Math.random() * 160;
      s.style.setProperty('--dx', Math.cos(a) * d + 'px'); s.style.setProperty('--dy', Math.sin(a) * d - 60 + 'px'); s.style.setProperty('--dr', (Math.random() * 720 - 360) + 'deg');
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 1000);
    }
  }
  render();

  /* ---------- crew hand ---------- */
  const crew = [
    ['pink-slip', 'Pink Slip', 'com', 'Common', '+5 mult if both getaway dice are odd.'],
    ['nine-lives', 'Nine Lives', 'com', 'Common', '+5 mult when the same number scores in both pedals.'],
    ['phoenix', 'Phoenix', 'rare', 'Rare', 'Quadruple the multiplier after a bust or with no rerolls left.'],
    ['kingpin', 'Kingpin', 'legend', 'Legendary', 'Triple any multiplier of 14 or more.'],
    ['eight-arms', 'Eight Arms', 'com', 'Common', '+2 mult for every loose die, up to 8.'],
    ['lucky-seven', 'Lucky Seven', 'unc', 'Uncommon', 'Triple mult when two getaway dice add up to seven.'],
    ['cherries', 'Cherries', 'com', 'Common', '+4 mult for a scoring 1 in the car.'],
  ];
  const hand = $('#hand');
  const mid = (crew.length - 1) / 2;
  crew.forEach(([id, name, cls, rar, rule], i) => {
    const off = i - mid;
    const c = document.createElement('div');
    c.className = 'card ' + cls;
    c.tabIndex = 0;
    c.style.cssText = `--img:url(img/crew-${id}.webp);--a:${off * 6}deg;--y:${Math.abs(off) * Math.abs(off) * 5}px;z-index:${i}`;
    c.innerHTML = `<div class="art"></div><div class="rule">${rule}</div><div class="plate"><b>${name}</b><small>${rar}</small></div>`;
    c.setAttribute('aria-label', `${name}, ${rar}. ${rule}`);
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--sx', (100 - ((e.clientX - r.left) / r.width) * 100) + '%');
    });
    c.addEventListener('click', () => { const on = c.classList.contains('lift'); hand.querySelectorAll('.card').forEach((x) => x.classList.remove('lift')); if (!on) c.classList.add('lift'); });
    hand.appendChild(c);
  });

  /* ---------- districts road ---------- */
  const names = ['Neon Mile', 'Old Harbor', 'Theater Row', 'High Rise', 'The Exchange', 'Salt Flats', 'Midnight Pass', 'Dawn Bridge', 'Freight Yard', 'Wind Farm', 'Redwood Run', 'Glacier Lake', 'Ember Works', 'Skyport', 'Signal Ridge', 'Beacon Point'];
  $('#districts').innerHTML = names.map((n, i) => `<li class="${i === 15 ? 'boss' : ''}"><span>DISTRICT ${String(i + 1).padStart(2, '0')}</span><b>${n.toUpperCase()}</b></li>`).join('');
  hero.dataset.n = 'NEON MILE';

  /* ---------- TV ---------- */
  const shots = [['2-boss-ahead', 'BOSS AHEAD'], ['3-night-market', 'NIGHT MARKET'], ['4-crew-pack', 'CREW PACK'], ['5-skins', 'CUPS & DICE'], ['6-menu', 'THE BRIDGE'], ['7-career', 'CAREER']];
  let ch = 0;
  const tune = (d) => {
    ch = (ch + d + shots.length) % shots.length;
    $('#shot').src = `img/${shots[ch][0]}.jpg`;
    $('#lbl').textContent = shots[ch][1];
    $('#ch').textContent = 'CH ' + (ch + 1);
    const s = $('#screen'); s.classList.remove('static'); void s.offsetWidth; s.classList.add('static');
  };
  $('#prev').addEventListener('click', () => tune(-1));
  $('#next').addEventListener('click', () => tune(1));
})();
