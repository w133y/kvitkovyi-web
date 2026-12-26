// Fills a wiki section's lists (dishes, brews, crafts…) and wires up its search,
// filters and the recipe dialog. Everything stays inside `root`.
import D from "./data.json";

export function initSection(root, slug) {
  const $ = s => root.querySelector(s);
  const TOOL = {cooking_pot:'Казан', mixing_bowl:'Миска', cutting_board:'Дошка й ніж', stove:'Плита', distiller:'Дистилятор'};
  const SEC = {staple:'Основи', snacks:'Закуски й напої', light:'Легкі страви', hearty:'Ситні страви', feasts:'Бенкети', desserts:'Десерти'};
  const nm = id => D.name[id] || id;
  const src = id => D.src[id] || '';
  function ico(id, big) {
    const n = D.icon[id] ?? 0, c = n % D.cols, r = Math.floor(n / D.cols);
    return `<span class="i${big ? ' b' : ''}" style="background-size:${D.cols * 100}% ${D.rows * 100}%;background-position:${c / (D.cols - 1) * 100}% ${r / (D.rows - 1) * 100}%" aria-hidden="true"></span>`;
  }
  const slot = id => id ? `<span class="sl" title="${nm(id)}">${ico(id)}</span>` : '<span class="sl"></span>';
  const named = (id, n) => `<span>${ico(id)}${nm(id)}${n > 1 ? ' ×' + n : ''}</span>`;
  const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;

  // recipe index for the step-by-step view
  const R = {};
  D.wines.forEach(w => R[w.i] = {i: w.i, t: 'distiller', g: w.g});
  D.secret.forEach(s => R[s.i] = s);
  D.dishes.forEach(d => R[d.i] = d);

  function tally(g) { const m = new Map(); g.forEach(x => m.set(x, (m.get(x) || 0) + 1)); return [...m]; }
  function dishCard(d) {
    return `<button class="dish" data-d="${d.i}"><span class="top">${ico(d.i, 1)}<span><b>${nm(d.i)}</b>${D.gloss[d.i] ? `<small>${D.gloss[d.i]}</small>` : ''}</span></span><span class="sls">${d.g.map(slot).join('')}</span><small>${TOOL[d.t]}${d.n ? `, ситість ${d.n}` : ''}${d.x ? ', виходить 2' : ''}</small></button>`;
  }
  let sec = '';
  const hay = d => [nm(d.i), D.gloss[d.i] || '', TOOL[d.t], ...d.g.map(x => nm(x) + ' ' + (x.startsWith('any_') ? src(x) : ''))].join(' ').toLowerCase().replace(/[’']/g, '');
  function drawDishes() {
    const q = $('#q').value.trim().toLowerCase().replace(/[’']/g, '');
    const l = D.dishes.filter(d => (!sec || d.s === sec) && q.split(/\s+/).every(w => hay(d).includes(w)));
    $('#cnt').textContent = l.length ? `${l.length} ${plural(l.length, 'рецепт', 'рецепти', 'рецептів')}` : 'Нічого не знайшлося. Спробуйте коротше слово.';
    $('#dishes').innerHTML = Object.keys(SEC).map(s => { const x = l.filter(d => d.s === s); return x.length ? `<h3 class="sub">${SEC[s]}</h3><div class="grid">${x.map(dishCard).join('')}</div>` : ''; }).join('');
  }
  function chips(el, items, cur, cb) {
    el.innerHTML = items.map(([k, t]) => `<button class="chip" data-k="${k}" aria-pressed="${k === cur}">${t}</button>`).join('');
    el.onclick = e => { const b = e.target.closest('.chip'); if (!b) return; el.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c === b)); cb(b.dataset.k); };
  }
  if (slug === 'stravy') {
    chips($('#secs'), [['', 'Усе'], ...Object.entries(SEC)], '', k => { sec = k; drawDishes(); });
    $('#q').oninput = drawDishes; drawDishes();
    $('#secret').innerHTML = D.secret.map(dishCard).join('');
    $('#dlg').onclick = e => { if (e.target === e.currentTarget) e.currentTarget.close(); };
    root.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) openDish(b.dataset.d); });
  }

  function openDish(id) {
    const steps = [], raw = [], seen = new Set();
    (function walk(x) {
      if (seen.has(x)) return; seen.add(x);
      const r = R[x]; if (!r) { raw.push(x); return; }
      r.g.forEach(walk); steps.push(r);
    })(id);
    const d = R[id];
    $('#dlg').innerHTML = `<div class="dh">${ico(id, 1)}<div><h3 id="dt">${nm(id)}</h3><small>${D.gloss[id] ? D.gloss[id] + '. ' : ''}${d.n ? `Ситість ${d.n}, насичення ${String(d.a).replace('.', ',')}. ` : ''}${d.p ? 'Гарно виглядає на тарілці.' : ''}</small></div><button class="chip" id="cl">Закрити</button></div>
    <div class="db"><h3>Що зібрати</h3>${raw.map(x => `<div class="step"><span class="sl">${ico(x)}</span><div><span class="nm">${nm(x)}</span>${src(x) ? `<small>${src(x)}</small>` : ''}</div></div>`).join('')}
    <h3 style="margin-top:26px">Як готувати</h3>${steps.map(s => `<div class="step"><span class="sl">${ico(s.i)}</span><div><span class="nm">${nm(s.i)}</span><small>${TOOL[s.t]}${s.x ? ', виходить 2 порції' : ''}${s.d ? '. ' + s.d : ''}</small><div class="ing">${tally(s.g).map(([x, n]) => named(x, n)).join('')}</div></div></div>`).join('')}</div>`;
    const g = $('#dlg'); if (!g.open) g.showModal(); g.scrollTop = 0; $('#cl').onclick = () => g.close();
  }

  if (slug === 'hriadky') $('#crops').innerHTML = [
    ['tomato', 'Томат', 'Насіння випадає, коли ламаєте траву.'], ['corn', 'Кукурудза', 'Насіння з трави. Виростає заввишки у два блоки, з неї ж роблять попкорн.'],
    ['lettuce', 'Латук', 'Насіння з трави. Росте низько, достигає за чотири стадії.'], ['rice', 'Рис', 'Насіння з трави. Садіть у воду завглибшки рівно один блок.'],
    ['grape', 'Виноград', 'Насіння в скринях із припасами на затонулих кораблях.'], ['coffee', 'Кава', 'Ягоди в скринях храмів у джунглях або в мандрівного торговця за 15 смарагдів.'],
    ['chili_pepper', 'Перець чилі', 'Лежить у скринях фортець Незеру. Доки Незер закритий, знайти його ніде.']
  ].map(c => `<article class="fig"><img src="/guide/img/crop_${c[0]}.png" alt="${c[1]}: молода, середня й достигла рослина" loading="lazy"><div><h3>${c[1]}</h3><p style="margin:6px 0 0">${c[2]}</p></div></article>`).join('');

  if (slug === 'vyno') $('#wines').innerHTML = D.wines.map(w => `<div class="li">${ico(w.i, 1)}<b>${nm(w.i)}</b><div class="ing">${w.g.map(x => named(x)).join('')}</div><div>${w.e}<br><small>${w.v}</small></div></div>`).join('');

  const WOOD = ['будь-яка деревина', 'береза', 'дуб', 'тропічне дерево', 'ялина', 'акація', 'темний дуб'];
  const kind = b => /tea$/.test(b.i) ? 'tea' : b.al > 0 ? 'alc' : 'soft';
  function drawBrews(k) {
    $('#brews').innerHTML = D.brews.filter(b => !k || kind(b) === k).map(b => `<div class="li">${ico(b.i, 1)}<div><b>${b.n}</b><br><small>складність ${b.l} з 10${b.al > 0 ? `, міцність ${b.al}` : ''}</small></div><div class="ing">${b.g.map(x => named(x[0], x[1])).join('')}</div><div style="font-size:15px">Варити ${b.c} хв${b.r ? `, перегнати ${b.r} ${plural(b.r, 'раз', 'рази', 'разів')} по ${b.ds} с` : ''}${b.a ? `, витримати ${b.a} ${plural(b.a, 'рік', 'роки', 'років')} (${WOOD[b.w]})` : ''}${b.f || b.b ? `<br><small>${b.f ? 'Дає: ' + b.f.join(', ') : ''}${b.f && b.b ? '. ' : ''}${b.b ? 'Шкодить: ' + b.b.join(', ') : ''}</small>` : ''}</div></div>`).join('');
  }
  if (slug === 'brovarnia') { chips($('#bf'), [['', 'Усе'], ['alc', 'Алкоголь'], ['tea', 'Чаї'], ['soft', 'Безалкогольне']], '', drawBrews); drawBrews(''); }

  function drawCrafts(k) {
    $('#crafts').innerHTML = D.crafts.filter(c => !k || c.k === k).map(c => `<article class="craft"><div><h3>${nm(c.i)}</h3>${D.gloss[c.i] ? `<small>${D.gloss[c.i]}</small>` : ''}</div><div class="cg"><div class="g3">${c.g.map(slot).join('')}</div><span class="arr"></span><span class="sl res">${ico(c.i, 1)}${c.x ? `<u>${c.x}</u>` : ''}</span></div><p class="m">${tally(c.g.filter(Boolean)).map(([x, n]) => nm(x) + (n > 1 ? ' ×' + n : '')).join(', ')}${c.s ? '. Без форми.' : ''}</p><p>${c.d}</p></article>`).join('');
  }
  if (slug === 'krafty') { chips($('#cf'), [['', 'Усе'], ['kitchen', 'Кухня'], ['wine', 'Вино'], ['farm', 'Поле'], ['fun', 'Декор і одяг'], ['server', 'Особливе']], '', drawCrafts); drawCrafts(''); }

  const PAT = {bolt:'Bolt, болт', coast:'Coast, узбережжя', dune:'Dune, дюна', eye:'Eye, око', flow:'Flow, потік', host:'Host, господар', raiser:'Raiser, скотар', rib:'Rib, ребро', sentry:'Sentry, вартовий', shaper:'Shaper, творець', silence:'Silence, тиша', snout:'Snout, рило', spire:'Spire, шпиль', tide:'Tide, приплив', vex:'Vex, набридень', ward:'Ward, оберіг', wayfinder:'Wayfinder, шукач', wild:'Wild, дикість'};
  const MAT = ['Золото', 'Мідь', 'Залізо', 'Незерит', 'Діамант', 'Смарагд', 'Лазурит', 'Аметист', 'Редстоун', 'Кварц', 'Смола'];
  function drawWing(m) {
    $('#wing').innerHTML = D.pats.map((p, i) => `<div><i style="background-position:-${i * 88}px -${m * 88}px"></i>${PAT[p]}</div>`).join('');
    $('#smith').innerHTML = `<b>Елітри + шаблон оздоблення + ${MAT[m].toLowerCase()}</b>`;
  }
  if (slug === 'elitry') { chips($('#mats'), MAT.map((t, i) => [String(i), t]), '0', drawWing); drawWing(0); }

  if (slug === 'rozvahy') $('#gal').innerHTML = [['plants_plants_bigbox_tulips', 'Тюльпани у великому ящику'], ['plants_plants_big_monstera', 'Велика монстера'], ['coffee_coffee_machine', 'Кавомашина'], ['coffee_bread_showcase', 'Вітрина з хлібом'], ['coffee_sofa_1', 'Диван'], ['tavern1_bar', 'Бар'], ['tavern1_beer_tank', 'Пивний бак'], ['market_medieval_market_well', 'Криниця'], ['market_medieval_market_marketstall_red', 'Ринковий прилавок'], ['market_medieval_market_wagon_purple', 'Візок торговця'], ['roman_tent', 'Намет'], ['kitchen_microwave', 'Мікрохвильовка'], ['plushie_nm_plushie_axolotl', 'Плюшевий аксолотль'], ['plushie_nm_plushie_cat_calico', 'Плюшевий кіт'], ['plushie_nm_plushie_fox', 'Плюшева лисиця'], ['plushie_nm_plushie_enderdragon', 'Плюшевий дракон Енду'], ['cosm3_bearhat', 'Шапка-ведмідь'], ['glasses_heartglasses', 'Окуляри-серця']]
    .map(f => `<figure><img src="/guide/img/f_${f[0]}.png" alt="${f[1]}" loading="lazy"><figcaption>${f[1]}</figcaption></figure>`).join('');
}
