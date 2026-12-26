/* AI News Center — Academy : AI Tips, AI Guides, astuce du jour.
   S'enregistre dans window.AINC_VIEWS (route #academy). Fonctionne aussi seul (admin.html)
   pour l'aperçu : les fonctions de rendu n'ont besoin que des données.
   Contenu = astuces/guides « en dur » (js/data/tips.js, guides.js) + contenus publiés
   depuis l'espace admin (data/academy.json), fusionnés par id. */
(() => {
'use strict';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const $ = s => document.querySelector(s);
const CATS = window.AINC_ACADEMY_CATS || [], CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
const NIVS = window.AINC_ACADEMY_NIVEAUX || [], NIV = Object.fromEntries(NIVS.map((n, i) => [n.id, Object.assign({rang: i + 1}, n)]));
const BASE_TIPS = window.AINC_TIPS || [], BASE_GUIDES = window.AINC_GUIDES || [];
const MOIS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];

/* ================= Données ================= */
let remote = {tips: [], guides: [], masques: [], tipDuJour: {}};
const merge = (base, extra) => { const m = new Map(base.map(x => [x.id, x])); for (const x of extra || []) if (x && x.id) m.set(x.id, Object.assign({}, m.get(x.id), x)); return [...m.values()]; };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const visible = x => x && (!x.statut || x.statut === 'publie') && !(remote.masques || []).includes(x.id) && String(x.date || '') <= today();
let TIPS = [], GUIDES = [], TIP = {}, GUIDE = {};
function index(){
  TIPS = merge(BASE_TIPS, remote.tips).filter(visible).sort((a, b) => b.date.localeCompare(a.date) || a.titre.localeCompare(b.titre));
  GUIDES = merge(BASE_GUIDES, remote.guides).filter(visible).sort((a, b) => b.date.localeCompare(a.date));
  TIP = Object.fromEntries(TIPS.map(t => [t.id, t])); GUIDE = Object.fromEntries(GUIDES.map(g => [g.id, g]));
}
index();
const inApp = () => !!document.getElementById('view');
async function loadRemote(){
  try {
    const r = await fetch('./data/academy.json', {cache: 'no-cache'});
    if (!r.ok) return;
    const j = await r.json();
    remote = {tips: j.tips || [], guides: j.guides || [], masques: j.masques || [], tipDuJour: j.tipDuJour || {}};
    index();
    if (inApp() && /^#(academy|une|favoris)?(\/|$)/.test(location.hash || '#')) { const y = scrollY; window.AINC?.render(); scrollTo(0, y); }
  } catch {}
}

/* ================= Favoris (astuces et guides) ================= */
const FKEY = 'ainc-academy-favs';
let favs = (() => { try { return JSON.parse(localStorage.getItem(FKEY)) || []; } catch { return []; } })();
const isFav = id => favs.includes(id);
const toggleFav = id => { favs = isFav(id) ? favs.filter(x => x !== id) : [id, ...favs]; try { localStorage.setItem(FKEY, JSON.stringify(favs)); } catch {} };

/* ================= Astuce du jour ================= */
// Choix automatique et stable sur la journée parmi les astuces déjà publiées.
// L'admin peut imposer une astuce pour une date (data/academy.json > tipDuJour { "AAAA-MM-JJ": "id" }).
function tipDuJour(){
  if (!TIPS.length) return null;
  const forced = remote.tipDuJour?.[today()];
  if (forced && TIP[forced]) return TIP[forced];
  const pool = [...TIPS].sort((a, b) => a.id.localeCompare(b.id));
  const d = today().split('-').map(Number), day = Math.floor(Date.UTC(d[0], d[1] - 1, d[2]) / 864e5);
  return pool[(day * 7) % pool.length];
}
const isNew = t => (Date.parse(today()) - Date.parse(t.date)) / 864e5 <= 7;

/* ================= Petits éléments ================= */
const fmtDate = s => { const [y, m, d] = String(s).split('-').map(Number); return y ? `${d} ${MOIS[m - 1]} ${y}` : ''; };
const words = t => [t.resume, t.intro, ...(t.explication || []), ...(t.etapes || []), t.exemple, t.prompt, t.limites, ...((t.sections || []).flatMap(s => [s.titre, ...(s.paras || []), ...(s.liste || []), s.prompt]))].join(' ').split(/\s+/).filter(Boolean).length;
const minutes = t => Math.max(2, Math.round(words(t) / 180));
const catDot = id => `<span class="ac-cat"><i style="background:${CAT[id]?.couleur || 'var(--red)'}"></i>${esc(CAT[id]?.nom || 'Astuce')}</span>`;
const lvl = id => { const n = NIV[id] || NIV.debutant || {rang: 1, nom: ''}; return `<span class="ac-lvl" data-n="${n.rang}" title="Niveau ${esc(n.nom)}"><span aria-hidden="true"><i></i><i></i><i></i></span>${esc(n.nom)}</span>`; };
const favBtn = (id, big) => `<button class="${big ? 'btn' : 'ac-fav'}" data-ac-fav="${esc(id)}" aria-pressed="${isFav(id)}" aria-label="${isFav(id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}"><svg><use href="#${isFav(id) ? 'i-star-on' : 'i-star'}"/></svg>${big ? (isFav(id) ? 'Dans tes favoris' : 'Ajouter aux favoris') : ''}</button>`;

function card(t){
  return `<article class="ac-card">
    <div class="ac-card-top">${catDot(t.cat)}${isNew(t) ? '<span class="ac-new">Nouveau</span>' : ''}</div>
    <h3><a href="#academy/tip/${esc(t.id)}">${esc(t.titre)}</a></h3>
    <p>${esc(t.resume)}</p>
    <div class="ac-card-foot">${lvl(t.niveau)}<span class="ac-time">${minutes(t)} min</span>${favBtn(t.id)}</div>
  </article>`;
}
function tipRow(t){
  return `<article class="ac-row">
    <div><div class="ac-row-meta">${catDot(t.cat)}<span class="ac-time">${fmtDate(t.date)}</span>${isNew(t) ? '<span class="ac-new">Nouveau</span>' : ''}</div>
      <h3><a href="#academy/tip/${esc(t.id)}">${esc(t.titre)}</a></h3><p>${esc(t.resume)}</p></div>
    <div class="ac-row-side">${lvl(t.niveau)}<span class="ac-time">${minutes(t)} min</span>${favBtn(t.id)}</div>
  </article>`;
}
function guideRow(g){
  return `<a class="ac-guide" href="#academy/guide/${esc(g.id)}">
    <span class="ac-guide-n">${(g.sections || []).length}<small>parties</small></span>
    <span><b>${esc(g.titre)}</b><small>${esc(g.resume)}</small><span class="ac-guide-meta">${catDot(g.cat)}${lvl(g.niveau)}<span class="ac-time">${minutes(g)} min</span></span></span>
  </a>`;
}

/* ================= Filtres ================= */
let f = {q: '', cat: 'all', niv: 'all', tri: 'recent'};
function filtered(){
  const q = norm(f.q).split(/\s+/).filter(w => w.length > 1);
  let list = TIPS.filter(t => (f.cat === 'all' || t.cat === f.cat) && (f.niv === 'all' || t.niveau === f.niv));
  if (q.length) list = list.filter(t => { const h = norm([t.titre, t.resume, CAT[t.cat]?.nom, (t.outils || []).join(' '), (t.explication || []).join(' ')].join(' ')); return q.every(w => h.includes(w)); });
  if (f.tri === 'populaire') list = [...list].sort((a, b) => (b.pop || 0) - (a.pop || 0));
  return list;
}
const countCat = id => TIPS.filter(t => t.cat === id).length;
function filterBar(){
  return `<div class="filters ac-filters">
    <input class="search" id="aq" type="search" placeholder="Chercher une astuce, un outil (Excel, n8n, Claude…)" value="${esc(f.q)}" aria-label="Chercher une astuce">
    <div class="chips" role="group" aria-label="Catégorie"><button class="chip" data-ac-f="cat" data-v="all" aria-pressed="${f.cat === 'all'}">Toutes <small>${TIPS.length}</small></button>${CATS.filter(c => countCat(c.id)).map(c => `<button class="chip" data-ac-f="cat" data-v="${c.id}" aria-pressed="${f.cat === c.id}">${esc(c.nom)} <small>${countCat(c.id)}</small></button>`).join('')}</div>
    <div class="chips" role="group" aria-label="Niveau et tri"><button class="chip" data-ac-f="niv" data-v="all" aria-pressed="${f.niv === 'all'}">Tous niveaux</button>${NIVS.map(n => `<button class="chip" data-ac-f="niv" data-v="${n.id}" aria-pressed="${f.niv === n.id}">${esc(n.nom)}</button>`).join('')}
      <span class="ac-sep" aria-hidden="true"></span><button class="chip" data-ac-f="tri" data-v="recent" aria-pressed="${f.tri === 'recent'}">Plus récentes</button><button class="chip" data-ac-f="tri" data-v="populaire" aria-pressed="${f.tri === 'populaire'}">Plus populaires</button></div>
  </div>`;
}

/* ================= Vues ================= */
function viewHub(){
  const d = tipDuJour();
  const pop = [...TIPS].sort((a, b) => (b.pop || 0) - (a.pop || 0)).slice(0, 4);
  const last = TIPS.filter(t => t !== d).slice(0, 6);
  const mine = favs.map(id => TIP[id] || GUIDE[id]).filter(Boolean);
  return `<section class="ac-hero">
      <p class="ac-tag">The AI Knowledge Platform</p>
      <h2>Comprendre. Apprendre. Maîtriser.</h2>
      <p>Des astuces concrètes et des guides pas à pas pour utiliser l'IA dans ton travail : chaque fiche explique comment faire, pourquoi ça marche et quelles sont les limites.</p>
      <form class="ac-search" data-ac-search role="search"><input class="search" id="aq-hub" type="search" placeholder="Chercher une astuce, un outil, un métier…" aria-label="Chercher dans l'Academy"><button class="btn holo" type="submit">Chercher</button></form>
      <nav class="ac-jump" aria-label="Sections de l'Academy"><a href="#academy/tips">${TIPS.length} AI Tips</a><a href="#academy/guides">${GUIDES.length} AI Guides</a><a href="#formation">Formation en 5 grades</a></nav>
    </section>
    ${d ? dayCard(d) : ''}
    <div class="section-h"><h2>Explorer par catégorie</h2></div>
    <div class="ac-cats">${CATS.filter(c => countCat(c.id)).map(c => `<a class="ac-catcard" href="#academy/tips/${c.id}" style="--c:${c.couleur}"><b>${esc(c.nom)}</b><small>${esc(c.desc)}</small><span>${countCat(c.id)} astuce${countCat(c.id) > 1 ? 's' : ''}</span></a>`).join('')}</div>
    <div class="section-h"><h2>Les plus populaires</h2><p>sélection de la rédaction</p></div>
    <div class="ac-grid">${pop.map(card).join('')}</div>
    <div class="section-h"><h2>Dernières astuces</h2><a class="btn small" href="#academy/tips">Toutes les astuces</a></div>
    <div class="ac-rows">${last.map(tipRow).join('')}</div>
    ${GUIDES.length ? `<div class="section-h"><h2>AI Guides</h2><a class="btn small" href="#academy/guides">Tous les guides</a></div><div class="ac-guides">${GUIDES.slice(0, 3).map(guideRow).join('')}</div>` : ''}
    ${mine.length ? `<div class="section-h"><h2>Tes favoris</h2><a class="btn small" href="#favoris">Voir tous les favoris</a></div><div class="ac-rows">${mine.slice(0, 4).map(x => TIP[x.id] ? tipRow(x) : guideRow(x)).join('')}</div>` : ''}
    <div class="section-h"><h2>Aller plus loin</h2></div>
    <div class="ac-more">
      <a class="panel" href="#formation"><h2>Formation</h2><p>30 modules de débutant à expert, avec quiz, défis de rédaction et XP.</p></a>
      <a class="panel" href="#histoire"><h2>Chronologie</h2><p>Les grandes étapes de l'IA, de 1943 à aujourd'hui.</p></a>
    </div>`;
}
function dayCard(d){
  return `<article class="ac-day" aria-labelledby="ac-day-t">
    <div class="ac-day-head"><span class="ac-day-label">Astuce du jour</span>${catDot(d.cat)}${lvl(d.niveau)}<span class="ac-time">${minutes(d)} min</span></div>
    <h2 id="ac-day-t"><a href="#academy/tip/${esc(d.id)}">${esc(d.titre)}</a></h2>
    <p>${esc(d.resume)}</p>
    ${d.prompt ? `<pre class="ac-day-prompt" aria-label="Début du prompt">${esc(d.prompt.split('\n').slice(0, 4).join('\n'))}…</pre>` : ''}
    <div class="actions"><a class="btn holo" href="#academy/tip/${esc(d.id)}">Lire l'astuce</a>${favBtn(d.id, true)}</div>
    <p class="hint">Publiée le ${fmtDate(d.date)}. Une nouvelle astuce est mise en avant chaque jour.</p>
  </article>`;
}
function viewList(cat){
  if (cat && CAT[cat]) f.cat = cat;
  const list = filtered();
  const c = f.cat !== 'all' ? CAT[f.cat] : null;
  return `<nav class="crumbs"><a href="#academy">Academy</a>›<b>AI Tips</b></nav>
    ${c ? `<p class="ac-lead">${esc(c.desc)}</p>` : `<p class="ac-lead">${TIPS.length} astuces pratiques, classées par catégorie et par niveau.</p>`}
    ${filterBar()}
    <p class="hint" role="status">${list.length} astuce${list.length > 1 ? 's' : ''}${f.q ? ` pour « ${esc(f.q)} »` : ''}</p>
    ${list.length ? `<div class="ac-grid">${list.map(card).join('')}</div>` : `<div class="empty"><h2>Aucune astuce ne correspond</h2><p>Essaie un autre mot ou retire un filtre.</p><button class="btn holo" data-ac-reset>Retirer les filtres</button></div>`}`;
}
function tipBody(t){
  const c = CAT[t.cat];
  return `<p class="ac-lead">${esc(t.resume)}</p>
    <section class="ac-sec"><h3>Comment et pourquoi ça marche</h3>${(t.explication || []).map(p => `<p>${esc(p)}</p>`).join('')}</section>
    ${(t.etapes || []).length ? `<section class="ac-sec"><h3>Les étapes</h3><ol class="ac-steps">${t.etapes.map(s => `<li>${esc(s)}</li>`).join('')}</ol></section>` : ''}
    ${t.exemple ? `<section class="exemple ac-ex"><h3>Exemple concret</h3><p>${esc(t.exemple)}</p></section>` : ''}
    ${t.prompt ? `<section class="ac-sec"><h3>Le prompt à copier</h3><p class="hint">Remplace les passages entre crochets par tes informations.</p><div class="ac-prompt"><pre>${esc(t.prompt)}</pre><button class="btn holo small" data-ac-copy="prompt" data-id="${esc(t.id)}"><svg><use href="#i-copy"/></svg>Copier le prompt</button></div></section>` : ''}
    <section class="ac-sec ac-tools"><h3>Outils concernés</h3><div class="ac-chiplist">${(t.outils || []).map(o => `<span>${esc(o)}</span>`).join('')}</div>${t.acces ? `<p class="ac-acces"><b>Accès et coût :</b> ${esc(t.acces)}</p>` : ''}</section>
    ${t.limites ? `<section class="ac-sec ac-limits"><h3>Limites et précautions</h3><p>${esc(t.limites)}</p></section>` : ''}`;
}
function viewTip(id){
  const t = TIP[id];
  if (!t) return `<div class="empty"><h2>Astuce introuvable</h2><p>Elle a peut-être été retirée ou renommée.</p><a class="btn holo" href="#academy/tips">Voir toutes les astuces</a></div>`;
  const same = TIPS.filter(x => x.cat === t.cat && x.id !== t.id).slice(0, 3);
  return `<article class="lesson ac-tip">
    <nav class="crumbs"><a href="#academy">Academy</a>›<a href="#academy/tips">AI Tips</a>›<a href="#academy/tips/${esc(t.cat)}">${esc(CAT[t.cat]?.nom || '')}</a></nav>
    <div class="ac-tip-meta">${catDot(t.cat)}${lvl(t.niveau)}<span class="ac-time">${minutes(t)} min de lecture</span><span class="ac-time">Publiée le ${fmtDate(t.date)}${t.maj && t.maj !== t.date ? `, mise à jour le ${fmtDate(t.maj)}` : ''}</span></div>
    <h2>${esc(t.titre)}</h2>
    <div class="actions ac-actions">${favBtn(t.id, true)}<button class="btn" data-ac-copy="tip" data-id="${esc(t.id)}"><svg><use href="#i-copy"/></svg>Copier l'astuce</button><button class="btn" data-ac-copy="link" data-id="${esc(t.id)}"><svg><use href="#i-share"/></svg>Copier le lien</button></div>
    ${tipBody(t)}
    <div class="lesson-help"><button class="btn small" data-ac-ask="${esc(t.id)}">✦ Une question sur cette astuce ?</button><span class="hint">L'assistant t'aide à l'adapter à ta situation.</span></div>
    ${same.length ? `<div class="section-h"><h2>Dans la même catégorie</h2></div><div class="ac-rows">${same.map(tipRow).join('')}</div>` : ''}
  </article>`;
}
function viewGuides(){
  return `<nav class="crumbs"><a href="#academy">Academy</a>›<b>AI Guides</b></nav>
    <p class="ac-lead">Des guides plus longs, qui relient plusieurs astuces dans une méthode complète.</p>
    ${GUIDES.length ? `<div class="ac-guides">${GUIDES.map(guideRow).join('')}</div>` : `<div class="empty"><h2>Aucun guide pour l'instant</h2><p>Les premiers guides arrivent bientôt.</p></div>`}`;
}
function guideBody(g){
  return `<p class="ac-lead">${esc(g.intro || g.resume)}</p>
    ${(g.sections || []).map(s => `<section class="ac-sec"><h3>${esc(s.titre)}</h3>${(s.paras || []).map(p => `<p>${esc(p)}</p>`).join('')}${(s.liste || []).length ? `<ul>${s.liste.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}${s.prompt ? `<div class="ac-prompt"><pre>${esc(s.prompt)}</pre><button class="btn holo small" data-ac-copy="text" data-text="${esc(s.prompt)}"><svg><use href="#i-copy"/></svg>Copier le prompt</button></div>` : ''}</section>`).join('')}
    ${(g.aRetenir || []).length ? `<section class="exemple ac-ex"><h3>À retenir</h3><ul>${g.aRetenir.map(l => `<li>${esc(l)}</li>`).join('')}</ul></section>` : ''}`;
}
function viewGuide(id){
  const g = GUIDE[id];
  if (!g) return `<div class="empty"><h2>Guide introuvable</h2><p>Il a peut-être été retiré ou renommé.</p><a class="btn holo" href="#academy/guides">Voir les guides</a></div>`;
  const rel = (g.astuces || []).map(x => TIP[x]).filter(Boolean);
  return `<article class="lesson ac-tip">
    <nav class="crumbs"><a href="#academy">Academy</a>›<a href="#academy/guides">AI Guides</a></nav>
    <div class="ac-tip-meta">${catDot(g.cat)}${lvl(g.niveau)}<span class="ac-time">${minutes(g)} min de lecture</span><span class="ac-time">Publié le ${fmtDate(g.date)}</span></div>
    <h2>${esc(g.titre)}</h2>
    <div class="actions ac-actions">${favBtn(g.id, true)}<button class="btn" data-ac-copy="glink" data-id="${esc(g.id)}"><svg><use href="#i-share"/></svg>Copier le lien</button></div>
    ${guideBody(g)}
    ${rel.length ? `<div class="section-h"><h2>Les astuces liées</h2></div><div class="ac-rows">${rel.map(tipRow).join('')}</div>` : ''}
  </article>`;
}

/* ================= Routage ================= */
function renderAcademy(arg, sub){
  if (arg === 'tips') return viewList(sub);
  if (arg === 'tip') return viewTip(sub);
  if (arg === 'guides') return viewGuides();
  if (arg === 'guide') return viewGuide(sub);
  return viewHub();
}
function titleAcademy(arg, sub){
  if (arg === 'tip' && TIP[sub]) return TIP[sub].titre;
  if (arg === 'guide' && GUIDE[sub]) return GUIDE[sub].titre;
  if (arg === 'tips') return sub && CAT[sub] ? `AI Tips : ${CAT[sub].nom}` : 'AI Tips';
  if (arg === 'guides') return 'AI Guides';
  return 'Academy : astuces et guides IA';
}
let lastArg = null;
function afterAcademy(arg, sub){
  // quitter la liste filtrée par catégorie remet le filtre à zéro
  if (arg === 'tips' && !sub && lastArg === 'cat') f.cat = 'all';
  lastArg = arg === 'tips' && sub ? 'cat' : arg;
}

/* ================= Texte brut d'une astuce (copie) ================= */
function tipText(t){
  return [t.titre, '', t.resume, '', 'Comment et pourquoi ça marche', ...(t.explication || []), '',
    'Les étapes', ...(t.etapes || []).map((s, i) => `${i + 1}. ${s}`), '',
    t.exemple ? `Exemple : ${t.exemple}\n` : '', t.prompt ? `Prompt :\n${t.prompt}\n` : '',
    `Outils : ${(t.outils || []).join(', ')}`, t.acces ? `Accès et coût : ${t.acces}` : '', t.limites ? `Limites : ${t.limites}` : '', '',
    `Source : AI News Center Academy, ${location.origin}${location.pathname}#academy/tip/${t.id}`].filter(x => x !== '').join('\n');
}
function toast(msg){ const t = document.createElement('div'); t.className = 'ac-toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }
function copy(text, ok){ (navigator.clipboard?.writeText(text) || Promise.reject()).then(() => toast(ok), () => toast('Copie impossible : sélectionne le texte à la main.')); }

/* ================= Événements (uniquement dans l'appli) ================= */
if (inApp()) {
  const rerender = () => { const y = scrollY; window.AINC?.render(); scrollTo(0, y); };
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-ac-fav],[data-ac-f],[data-ac-copy],[data-ac-reset],[data-ac-ask]'); if (!t) return;
    const d = t.dataset;
    if (d.acFav) { e.preventDefault(); toggleFav(d.acFav); toast(isFav(d.acFav) ? 'Ajoutée à tes favoris' : 'Retirée de tes favoris'); rerender(); return; }
    if (d.acF) { f[d.acF] = d.v; if (d.acF === 'cat' && /^#academy\/tips\/./.test(location.hash)) history.replaceState(null, '', d.v === 'all' ? '#academy/tips' : '#academy/tips/' + d.v); rerender(); return; }
    if ('acReset' in d) { f = {q: '', cat: 'all', niv: 'all', tri: 'recent'}; if (location.hash !== '#academy/tips') location.hash = '#academy/tips'; else rerender(); return; }
    if (d.acCopy) {
      const tip = TIP[d.id], url = `${location.origin}${location.pathname}`;
      if (d.acCopy === 'prompt' && tip) copy(tip.prompt, 'Prompt copié ✓');
      if (d.acCopy === 'tip' && tip) copy(tipText(tip), 'Astuce copiée ✓');
      if (d.acCopy === 'link') copy(`${url}#academy/tip/${d.id}`, 'Lien copié ✓');
      if (d.acCopy === 'glink') copy(`${url}#academy/guide/${d.id}`, 'Lien copié ✓');
      if (d.acCopy === 'text') copy(d.text, 'Prompt copié ✓');
      return;
    }
    if (d.acAsk) { const tp = TIP[d.acAsk]; window.AINC_ASSIST?.open('Comment adapter cette astuce à ma situation ?', {type: 'astuce', id: tp.id, titre: tp.titre, texte: `${tp.resume} ${(tp.explication || []).join(' ')} Étapes : ${(tp.etapes || []).join(' ')} Limites : ${tp.limites}`}); }
  });
  document.addEventListener('submit', e => {
    if (!e.target.matches('[data-ac-search]')) return;
    e.preventDefault(); f = {q: $('#aq-hub').value.trim(), cat: 'all', niv: 'all', tri: 'recent'};
    location.hash = '#academy/tips';
  });
  document.addEventListener('input', e => {
    if (e.target.id !== 'aq') return;
    f.q = e.target.value; clearTimeout(window._aq);
    window._aq = setTimeout(() => { const pos = e.target.selectionStart; rerender(); const q = $('#aq'); if (q) { q.focus(); q.setSelectionRange(pos, pos); } }, 250);
  });
  window.AINC_VIEWS = Object.assign(window.AINC_VIEWS || {}, {
    academy: {label: 'Academy', render: renderAcademy, title: titleAcademy, after: afterAcademy},
  });
  loadRemote();
}

/* Encart pour la une et la page Favoris (appelés par app.js). */
function teaser(){
  const d = tipDuJour(); if (!d) return '';
  return `<aside class="ac-teaser"><span class="ac-day-label">Astuce IA du jour</span><a href="#academy/tip/${esc(d.id)}"><b>${esc(d.titre)}</b><small>${esc(d.resume)}</small></a><a class="btn holo small" href="#academy/tip/${esc(d.id)}">Lire l'astuce</a></aside>`;
}
function favSection(){
  const mine = favs.map(id => TIP[id] || GUIDE[id]).filter(Boolean);
  return mine.length ? `<div class="section-h" style="margin-top:0"><h2>Astuces et guides</h2><p>${mine.length} gardé${mine.length > 1 ? 's' : ''}</p></div><div class="ac-rows">${mine.map(x => TIP[x.id] ? tipRow(x) : guideRow(x)).join('')}</div>` : '';
}

window.AINC_ACADEMY = {
  tips: () => TIPS, guides: () => GUIDES, cats: CATS, niveaux: NIVS,
  tipDuJour, teaser, favSection, favCount: () => favs.filter(id => TIP[id] || GUIDE[id]).length,
  tipBody, guideBody, card, fmtDate, minutes, tipText,
  search(q){ // pour l'assistant
    const w = norm(q).split(/\s+/).filter(x => x.length > 2); if (!w.length) return [];
    return TIPS.map(t => { const h = norm(`${t.titre} ${t.resume} ${(t.outils || []).join(' ')} ${CAT[t.cat]?.nom}`); return {t, s: w.filter(x => h.includes(x)).length}; })
      .filter(x => x.s).sort((a, b) => b.s - a.s).slice(0, 3).map(x => x.t);
  },
};
})();
