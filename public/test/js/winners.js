// The winners' rooms: Gold on a lit feature wall, Silver on one centre line, Bronze in a salon hang,
// and a viewing room for any single work.
import { WINNERS } from './winners-data.js';
import { addPaintCSS, paintPage, paintBursts } from './paint.js';
addPaintCSS(); paintPage(); paintBursts('.btn, .ages button, .rooms a');

const $ = s => document.querySelector(s);
const COLOUR = { Gold: 'var(--gold)', Silver: 'var(--silver)', Bronze: 'var(--bronze)' };
const AGES = ['Kids 5–6', 'Children 7–9', 'Junior 10–12', 'Teen 13–18'];
const ageText = a => a.replace(/^(\w+) (.*)$/, '$1, ages $2');
const aspect = a => a.w / a.h;
const by = award => WINNERS.filter(a => a.award === award).sort((x, y) => AGES.indexOf(y.age) - AGES.indexOf(x.age));
const gold = by('Gold'), silver = by('Silver'), bronze = by('Bronze');
const all = [...gold, ...silver, ...bronze];
const alt = a => `${a.award} award, ${a.year}, ${a.category}, ${ageText(a.age)}`;
const label = a => `<b><i style="background:${COLOUR[a.award]}"></i>${a.award} award</b><span class="yr">${a.year}</span> · ${a.category}<br>${ageText(a.age)}<em>Artist name on the official list</em>`;
const work = (a, extra = '') => `<button class="work" type="button" data-id="${a.id}" aria-label="${alt(a)}. Open in the viewing room."${extra}><span class="fr"><span><img src="winners/sm/${a.id}.jpg" alt="" width="${a.w}" height="${a.h}" loading="lazy" decoding="async"></span></span>`;

$('#n-gold').textContent = gold.length; $('#n-silver').textContent = silver.length; $('#n-bronze').textContent = bronze.length;

// Gold: one wall, each work under its own light, a brass plaque below
$('#gold-wall').innerHTML = gold.map(a => `<figure data-enter>${work(a)}</button><figcaption class="plaque"><b>Gold · ${a.year}</b><span>${ageText(a.age)}</span></figcaption></figure>`).join('');
// Silver: label to the right of each work, the way a museum hangs it
$('#silver-line').innerHTML = silver.map(a => `<figure data-age="${a.age}">${work(a)}</button><figcaption class="label">${label(a)}</figcaption></figure>`).join('');
// Bronze: a tight salon hang; the award shows on hover
$('#salon').innerHTML = bronze.map(a => work(a, ` data-age="${a.age}" style="--a:${aspect(a).toFixed(3)}"`) + `<span class="tag"><i></i>Bronze · ${a.age}</span></button>`).join('');

// sizes: works keep their own proportions; the gold wall fits one screen
function size() {
  const gut = Math.max(20, innerWidth * .04), W = Math.min(innerWidth, 1320) - 2 * gut, phone = innerWidth <= 860;
  const sumA = gold.reduce((s, a) => s + aspect(a), 0);
  const gap = Math.min(64, Math.max(20, innerWidth * .036));
  const H = Math.min((W - 3 * gap - 24) / (sumA * 1.16), innerHeight * .34, 330);
  document.querySelectorAll('#gold-wall .work').forEach((b, i) => b.style.setProperty('--w', phone ? '100%' : `${aspect(gold[i]) * H * 1.16}px`));
  const SH = innerWidth < 700 ? 210 : Math.min(190, innerHeight * .24);
  document.querySelectorAll('#silver-line .work').forEach((b, i) => b.style.setProperty('--w', `${aspect(silver[i]) * SH * 1.14}px`));
}
addEventListener('resize', size); size();

// age filters for the Silver hall and the Bronze salon
document.querySelectorAll('.ages').forEach(group => {
  group.innerHTML = ['All ages', ...AGES].map((t, i) => `<button type="button" aria-pressed="${i === 0}" data-age="${i ? t : ''}">${i ? ageText(t).replace(', ages', '') : t}</button>`).join('');
  group.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    group.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    const room = group.dataset.room === 'silver' ? '#silver-line figure' : '#salon .work';
    document.querySelectorAll(room).forEach(el => el.hidden = !!b.dataset.age && el.dataset.age !== b.dataset.age);
  });
});

// the top bar turns light once you leave the dark Gold room
const bar = $('#bar');
new IntersectionObserver(([e]) => bar.classList.toggle('lit', !e.isIntersecting), { rootMargin: '-64px 0px 0px 0px' }).observe($('.gold-room .intro'));

// the viewing room: one work, large, with its label; arrows step through what is on show
const view = $('#view');
let list = all, at = 0, opener = null;
const visible = () => all.filter(a => { const el = document.querySelector(`.work[data-id="${a.id}"]`); return el && !el.closest('[hidden]') && !el.hidden; });
function show(i) {
  at = (i + list.length) % list.length; const a = list[at];
  const img = $('#v-img'); img.src = `winners/sm/${a.id}.jpg`; img.alt = alt(a);
  const big = new Image(); big.onload = () => { if (list[at] === a) img.src = big.src; }; big.src = `winners/lg/${a.id}.jpg`;
  $('#v-label').innerHTML = label(a) + `<p>Shown with the ${a.year} winners on creartcanada.com.</p>`;
  $('#v-count').textContent = `${at + 1} of ${list.length}`;
  [list[at + 1], list[at - 1]].forEach(n => { if (n) new Image().src = `winners/lg/${n.id}.jpg`; });
}
function open(id) {
  opener = document.activeElement; list = visible(); show(list.findIndex(a => a.id === id));
  view.hidden = false; requestAnimationFrame(() => view.classList.add('on'));
  document.body.style.overflow = 'hidden'; $('#main').inert = true; bar.inert = true; $('#v-x').focus();
}
function close() {
  view.classList.remove('on'); document.body.style.overflow = ''; $('#main').inert = false; bar.inert = false;
  setTimeout(() => { view.hidden = true; }, 300); opener?.focus?.();
}
document.addEventListener('click', e => { const w = e.target.closest('.work'); if (w) open(w.dataset.id); });
$('#v-x').addEventListener('click', close);
$('#v-prev').addEventListener('click', () => show(at - 1));
$('#v-next').addEventListener('click', () => show(at + 1));
view.addEventListener('click', e => { if (e.target === view || e.target.classList.contains('stagearea')) close(); });
addEventListener('keydown', e => {
  if (view.hidden) return;
  if (e.key === 'Escape') close();
  else if (e.key === 'ArrowRight') show(at + 1);
  else if (e.key === 'ArrowLeft') show(at - 1);
  else if (e.key === 'Tab') { const f = [...view.querySelectorAll('button')]; const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
});
