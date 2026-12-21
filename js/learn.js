/* AI News Center — Formation (niveaux, XP, quiz) et Chronologie de l'IA.
   S'enregistre dans window.AINC_VIEWS ; app.js s'occupe de l'affichage. */
(() => {
'use strict';
const F = window.AINC_FORMATION, H = window.AINC_HISTOIRE || [], G = window.AINC_GLOSSAIRE || [];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const $ = s => document.querySelector(s);
const assist = () => window.AINC_ASSIST;
const rerender = (keepScroll) => { const y = scrollY; window.AINC?.render(); if (keepScroll) scrollTo(0, y); };

/* ================= État de la formation ================= */
const KEY = 'ainc-formation';
const loadSt = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
let st = Object.assign({niveau:null, lecons:{}, quiz:{}, exam:{}, defi:{}, place:null}, loadSt());
st.defi = st.defi || {};
st.exam = st.exam || {};
// anciens quiz (4 questions) : un module validé le reste après l'ajout de questions
for (const q of Object.values(st.quiz)) if (q.ok === undefined) q.ok = q.best >= 2;
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };

const NIV = {}, MOD = {}, ORDER = [];
F.niveaux.forEach((n, ni) => { n._i = ni; NIV[n.id] = n; n.modules.forEach((m, mi) => { m._niv = n; m._i = mi; MOD[m.id] = m; ORDER.push(m); }); });

const XP_DEFI = 15, D = window.AINC_DEFIS || {defis:{}, CRIT:{}, PERSO:[]};
const defiOf = m => D.defis[m.id];
const defiOk = m => !!st.defi[m.id]?.ok;
const XP_LECON = 10, XP_BONNE = 5, XP_MODULE = 20, XP_EXAM = 50, XP_PALIER = 100, EXAM_PAR_MODULE = 2, EXAM_SEUIL = .75;
const lessonDone = (m, i) => !!st.lecons[m.id + ':' + i];
const lessonsDone = m => m.lecons.filter((_, i) => lessonDone(m, i)).length;
const best = m => st.quiz[m.id]?.best || 0;
const passed = m => !!st.quiz[m.id] && (st.quiz[m.id].ok || best(m) / m.quiz.length >= 0.5);
const unlocked = m => m._i === 0 || passed(m._niv.modules[m._i - 1]);
const modXP = m => XP_LECON * lessonsDone(m) + XP_BONNE * best(m) + (passed(m) ? XP_MODULE : 0) + (defiOk(m) ? XP_DEFI : 0);
const modMax = m => XP_LECON * m.lecons.length + XP_BONNE * m.quiz.length + XP_MODULE + (defiOf(m) ? XP_DEFI : 0);
const examLen = n => n.modules.length * EXAM_PAR_MODULE;
const examOk = n => !!st.exam[n.id]?.ok;
const examXP = n => XP_BONNE * (st.exam[n.id]?.best || 0) + (examOk(n) ? XP_EXAM : 0);
const examMax = n => XP_BONNE * examLen(n) + XP_EXAM;
const modsDone = n => n.modules.every(passed);
const xpTotal = () => ORDER.reduce((a, m) => a + modXP(m), 0) + F.niveaux.reduce((a, n) => a + examXP(n), 0);
const nivPct = n => Math.round(100 * (n.modules.reduce((a, m) => a + modXP(m), 0) + examXP(n)) / (n.modules.reduce((a, m) => a + modMax(m), 0) + examMax(n)));
const nivDone = n => modsDone(n) && examOk(n);
function status(m){ return passed(m) ? 'fini' : !unlocked(m) ? 'verrou' : lessonsDone(m) || st.quiz[m.id] ? 'encours' : 'nouveau'; }

function nextStep(n){
  for (const m of n.modules) {
    if (!unlocked(m)) break;
    const i = m.lecons.findIndex((_, k) => !lessonDone(m, k));
    if (i >= 0) return {m, i, label: i === 0 && !lessonsDone(m) ? 'Commencer le module' : 'Reprendre', href:`#formation/${m.id}/${i + 1}`, what: m.lecons[i].titre};
    if (!passed(m)) return {m, label:'Passer le quiz', href:`#formation/${m.id}/quiz`, what:`Quiz : ${m.titre}`};
  }
  const nx = F.niveaux[n._i + 1];
  if (modsDone(n) && !examOk(n)) return {exam:true, label:"Passer l'examen", href:`#formation/examen-${n.id}`, what:`Examen final ${n.nom}`, sous:`${examLen(n)} questions sur tout le grade · badge ${n.icone} à la clé`};
  return nivDone(n) ? {fin:true, nx} : null;
}

/* ================= Petits éléments ================= */
function xpBar(){
  const xp = xpTotal(), lv = Math.floor(xp / XP_PALIER) + 1, inLv = xp % XP_PALIER;
  return `<div class="xp" role="group" aria-label="Expérience">
    <div class="xp-top"><b class="xp-lv">Niv. ${lv}</b><span><b>${xp}</b> XP</span><small>encore ${XP_PALIER - inLv} XP pour le niveau ${lv + 1}</small></div>
    <div class="xp-track" role="progressbar" aria-valuemin="0" aria-valuemax="${XP_PALIER}" aria-valuenow="${inLv}" aria-label="Progression vers le niveau ${lv + 1}"><i style="width:${inLv}%"></i></div>
  </div>`;
}
function toast(html){
  const t = document.createElement('div'); t.className = 'xp-toast'; t.innerHTML = html; t.setAttribute('role', 'status');
  document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
}
function confetti(){
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
  const cols = ['#ff2a2a', '#c7b6ff', '#8fe3ff', '#f3eeee'];
  box.innerHTML = Array.from({length: 36}, (_, i) => `<i style="left:${Math.random() * 100}%;background:${cols[i % 4]};animation-delay:${Math.random() * .4}s;transform:rotate(${Math.random() * 360}deg)"></i>`).join('');
  document.body.appendChild(box); setTimeout(() => box.remove(), 2600);
}

/* Met en valeur les mots du glossaire dans une leçon (première occurrence de chaque terme). */
const GL_RE = (() => {
  const list = [];
  // mots du glossaire qui sont aussi des mots courants : pas soulignés automatiquement
  const SKIP = new Set(['attention', 'poids', 'invite', 'requête', 'évaluation', 'vecteur', 'vecteurs', 'réfléchir', 'model']);
  G.forEach(g => [g.terme.replace(/\s*\(.*\)/, ''), ...(g.alias || [])].forEach(a => { if (a.length >= 3 && !SKIP.has(a.toLowerCase())) list.push({a, id: g.id}); }));
  list.sort((x, y) => y.a.length - x.a.length);
  return list;
})();
function glossify(text, seen){
  let html = esc(text);
  for (const {a, id} of GL_RE) {
    if (seen.has(id)) continue;
    const re = new RegExp(`(^|[\\s(«"]|&#39;)(${esc(a).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?=[\\s,.;:!?)»"&]|$)`, 'i');
    const m = html.match(re);
    const before = m ? html.slice(0, m.index + m[1].length) : '';
    if (m && !/<[^>]*$/.test(before) && (before.match(/<span class="gl"/g) || []).length === (before.match(/<\/span>/g) || []).length) {
      html = html.replace(re, `$1<span class="gl" role="button" tabindex="0" data-term="${id}" title="Voir la définition">$2</span>`);
      seen.add(id);
    }
  }
  return html;
}

/* ================= Vue Formation ================= */
let picker = false;           // sélecteur de niveau ouvert
let quiz = null;              // {id, i, picks:[]}
let place = null;             // test de niveau {i, pts:[]}

function gradeCard(n, cur){
  const pct = nivPct(n);
  return `<button class="grade ${cur ? 'on' : ''}" data-lv-niveau="${n.id}" aria-pressed="${cur}">
    <span class="g-ico" aria-hidden="true">${n.icone}</span>
    <b>${esc(n.nom)}</b>
    <span>${esc(n.pour)}</span>
    <small>${nivDone(n) ? '✓ Grade terminé' : pct ? `${pct} % accompli` : `${n.modules.length} modules`}</small>
  </button>`;
}

function viewChoose(){
  return `<section class="learn-hero">
      <p class="kicker">Formation</p>
      <h2>Apprends l'IA à ton rythme, sans te noyer.</h2>
      <p>Cinq grades, de la découverte à l'expertise. Chaque grade contient six modules d'environ un quart d'heure, faits de petites leçons, d'exemples concrets, d'un quiz et d'un défi pratique où tu rédiges tes propres demandes, puis un examen final qui te donne le badge du grade. Tu gagnes de l'XP à chaque étape et tu peux changer de niveau quand tu veux.</p>
    </section>
    <h3 class="sub-h">Choisis ton point de départ</h3>
    <div class="grades">${F.niveaux.map(n => gradeCard(n, false)).join('')}</div>
    <div class="panel place-cta"><div><h2>Tu ne sais pas où te placer ?</h2><p>Six questions, une minute. Je te conseille ensuite le grade qui te correspond. Aucune mauvaise réponse ne compte contre toi.</p></div><a class="btn holo" href="#formation/test">Faire le test de niveau</a></div>`;
}

function viewHome(){
  const n = NIV[st.niveau], ns = nextStep(n);
  const steps = n.modules.map((m, k) => {
    const s = status(m), ld = lessonsDone(m), q = st.quiz[m.id];
    const badge = s === 'fini' ? `<span class="m-state ok">✓ Terminé · quiz ${q.best}/${m.quiz.length}${defiOf(m) ? (defiOk(m) ? ' · défi ✓' : ' · défi à relever') : ''}</span>` : s === 'verrou' ? `<span class="m-state lock">🔒 Termine le module ${k} pour débloquer</span>` : s === 'encours' ? `<span class="m-state">${ld}/${m.lecons.length} leçons${q ? ` · quiz ${q.best}/${m.quiz.length}` : ''}</span>` : `<span class="m-state">Nouveau</span>`;
    const inner = `<span class="m-num">${k + 1}</span><div><b>${esc(m.titre)}</b><p>${m.lecons.map(l => esc(l.titre)).join(' · ')}</p>${badge}</div><span class="m-time">${m.duree}</span>`;
    return s === 'verrou' ? `<div class="mod lock" aria-disabled="true">${inner}</div>` : `<a class="mod ${s}" href="#formation/${m.id}">${inner}</a>`;
  }).join('');
  const cta = ns?.fin
    ? `<div class="next done"><div><p class="kicker">Bravo !</p><h2>Grade ${esc(n.nom)} terminé ${n.icone}</h2><p>${ns.nx ? `Tu es prêt·e pour le grade suivant : <b>${esc(ns.nx.nom)}</b>.` : "Tu as terminé tout le parcours. Tu peux refaire les quiz pour viser le sans-faute."}</p></div>${ns.nx ? `<button class="btn holo" data-lv-niveau="${ns.nx.id}">Passer ${esc(ns.nx.nom)} ${ns.nx.icone}</button>` : ''}</div>`
    : ns ? `<a class="next" href="${ns.href}"><div><p class="kicker">Prochaine étape</p><h2>${esc(ns.what)}</h2><p>${ns.exam ? esc(ns.sous) : `${esc(ns.m.titre)} · ${ns.m.duree}`}</p></div><span class="btn holo">${ns.label}</span></a>` : '';
  const ex = st.exam[n.id], exLock = !modsDone(n);
  const examCard = `<${exLock ? 'div' : 'a'} class="mod exam ${examOk(n) ? 'fini' : exLock ? 'lock' : ''}" ${exLock ? 'aria-disabled="true"' : `href="#formation/examen-${n.id}"`}><span class="m-num">${examOk(n) ? n.icone : '★'}</span><div><b>Examen final ${esc(n.nom)}</b><p>${examLen(n)} questions tirées de tous les modules. Il faut ${Math.ceil(examLen(n) * EXAM_SEUIL)} bonnes réponses pour obtenir le badge.</p><span class="m-state ${examOk(n) ? 'ok' : exLock ? 'lock' : ''}">${examOk(n) ? `✓ Badge obtenu · ${ex.best}/${examLen(n)}` : exLock ? '🔒 Valide les 6 modules pour le débloquer' : ex ? `Meilleur score : ${ex.best}/${examLen(n)}` : 'Disponible'}</span></div><span class="m-time">10 min</span></${exLock ? 'div' : 'a'}>`;
  const badges = `<div class="badges" aria-label="Badges de grade">${F.niveaux.map(x => `<span class="badge ${examOk(x) ? 'on' : ''}" title="${esc(x.nom)}${examOk(x) ? ' : badge obtenu' : ' : pas encore obtenu'}"><i aria-hidden="true">${x.icone}</i>${esc(x.nom)}</span>`).join('')}</div>`;
  return `<section class="learn-top">
      <div class="who">
        <span class="g-ico big" aria-hidden="true">${n.icone}</span>
        <div><p class="kicker">Ton niveau</p><h2>${esc(n.nom)}</h2><p>${esc(n.objectif)}</p></div>
        <button class="btn small" data-lv-change aria-expanded="${picker}">${picker ? 'Fermer' : 'Changer de niveau'}</button>
      </div>
      ${xpBar()}
    </section>
    ${picker ? `<div class="grades compact">${F.niveaux.map(x => gradeCard(x, x.id === n.id)).join('')}</div><p class="note" style="margin:-4px 0 18px">Ta progression est gardée dans chaque grade : tu peux passer de l'un à l'autre sans rien perdre. <a class="link" href="#formation/test">Refaire le test de niveau</a></p>` : ''}
    ${cta}
    <h3 class="sub-h">Ton parcours ${esc(n.nom)} <small>${nivPct(n)} %</small></h3>
    <div class="mods">${steps}${examCard}</div>
    <h3 class="sub-h">Tes badges <small>${F.niveaux.filter(examOk).length}/${F.niveaux.length}</small></h3>
    ${badges}
    <details class="how"><summary>Comment ça marche ?</summary>
      <ul>
        <li><b>Une leçon = une idée.</b> Lis-la, puis touche « J'ai compris » : +${XP_LECON} XP.</li>
        <li><b>Un quiz de ${n.modules[0].quiz.length} questions</b> termine chaque module : +${XP_BONNE} XP par bonne réponse (ton meilleur score compte).</li>
        <li><b>Module validé</b> dès la moitié des bonnes réponses : +${XP_MODULE} XP et le module suivant se débloque.</li>
        <li><b>Un défi pratique</b> par module : tu rédiges une vraie demande, le site l'analyse critère par critère et te montre une demande modèle : +${XP_DEFI} XP.</li>
        <li><b>Examen final</b> une fois les ${n.modules.length} modules validés : ${examLen(n)} questions, ${Math.round(EXAM_SEUIL * 100)} % de réussite pour gagner le badge du grade et +${XP_EXAM} XP.</li>
        <li><b>Un mot inconnu ?</b> Touche les mots soulignés, ou demande à l'assistant IA (bouton en bas à droite).</li>
      </ul>
    </details>`;
}

function crumbs(m, extra){
  return `<nav class="crumbs" aria-label="Fil d'Ariane"><a href="#formation">Formation</a><span>›</span><a href="#formation">${m._niv.icone} ${esc(m._niv.nom)}</a><span>›</span>${extra ? `<a href="#formation/${m.id}">${esc(m.titre)}</a><span>›</span><b>${extra}</b>` : `<b>${esc(m.titre)}</b>`}</nav>`;
}
function stepper(m, cur){
  return `<ol class="stepper">${m.lecons.map((l, i) => `<li><a href="#formation/${m.id}/${i + 1}" class="${lessonDone(m, i) ? 'ok' : ''} ${cur === i ? 'on' : ''}" ${cur === i ? 'aria-current="step"' : ''} title="${esc(l.titre)}">${lessonDone(m, i) ? '✓' : i + 1}</a></li>`).join('')}<li><a href="#formation/${m.id}/quiz" class="q ${passed(m) ? 'ok' : ''} ${cur === 'quiz' ? 'on' : ''}" ${cur === 'quiz' ? 'aria-current="step"' : ''}>Quiz</a></li>${defiOf(m) ? `<li><a href="#formation/${m.id}/defi" class="q ${defiOk(m) ? 'ok' : ''} ${cur === 'defi' ? 'on' : ''}" ${cur === 'defi' ? 'aria-current="step"' : ''}>Défi</a></li>` : ''}</ol>`;
}

function viewModule(m){
  if (!unlocked(m)) {
    const prev = m._niv.modules[m._i - 1];
    return `${crumbs(m)}<div class="empty"><h2>🔒 Module verrouillé</h2><p>Valide d'abord le quiz du module « ${esc(prev.titre)} » (la moitié des bonnes réponses suffit).</p><a class="btn holo" href="#formation/${prev.id}">Aller au module précédent</a></div>`;
  }
  const all = lessonsDone(m) === m.lecons.length;
  return `${crumbs(m)}
    <section class="mod-head"><p class="kicker">Module ${m._i + 1} sur ${m._niv.modules.length} · ${m.duree}</p><h2>${esc(m.titre)}</h2>${stepper(m, -1)}</section>
    <div class="lessons">${m.lecons.map((l, i) => `<a class="lesson-row ${lessonDone(m, i) ? 'ok' : ''}" href="#formation/${m.id}/${i + 1}"><span class="m-num">${lessonDone(m, i) ? '✓' : i + 1}</span><div><b>${esc(l.titre)}</b><p>${esc(l.enBref)}</p></div></a>`).join('')}
      <a class="lesson-row quiz ${passed(m) ? 'ok' : ''}" href="#formation/${m.id}/quiz"><span class="m-num">?</span><div><b>Quiz du module</b><p>${st.quiz[m.id] ? `Meilleur score : ${best(m)}/${m.quiz.length}. ${passed(m) ? 'Module validé.' : 'Il faut la moitié des bonnes réponses pour valider.'}` : all ? `${m.quiz.length} questions pour vérifier que tout est clair.` : `Conseillé après les ${m.lecons.length} leçons.`}</p></div></a>
      ${defiOf(m) ? `<a class="lesson-row quiz defi-row ${defiOk(m) ? 'ok' : ''}" href="#formation/${m.id}/defi"><span class="m-num">✍</span><div><b>Défi pratique : ${esc(defiOf(m).titre)}</b><p>${defiOk(m) ? 'Défi réussi.' : `Rédige une vraie demande, le site l'analyse. +${XP_DEFI} XP.`}</p></div></a>` : ''}
    </div>`;
}

function viewLesson(m, i){
  if (!unlocked(m)) return viewModule(m);
  const l = m.lecons[i], seen = new Set(), last = i === m.lecons.length - 1;
  const paras = l.texte.map(p => `<p>${glossify(p, seen)}</p>`).join('');
  return `${crumbs(m, `Leçon ${i + 1}`)}
    <article class="lesson">
      ${stepper(m, i)}
      <p class="kicker">Leçon ${i + 1} sur ${m.lecons.length}</p>
      <h2>${esc(l.titre)}</h2>
      <div class="lesson-text">${paras}</div>
      ${l.exemple ? `<section class="exemple"><h3>Exemple concret</h3><div class="ex-cols"><div class="ex-av"><b>Demande vague</b><p>${esc(l.exemple.avant)}</p></div><div class="ex-ap"><b>Demande efficace</b><p>${esc(l.exemple.apres)}</p></div></div><p class="ex-why"><b>Pourquoi ça marche :</b> ${esc(l.exemple.pourquoi)}</p><button class="btn small" data-lv-copy="${esc(l.exemple.apres)}">Copier la demande efficace</button></section>` : ''}
      <aside class="enbref"><h3>En bref</h3><p>${esc(l.enBref)}</p></aside>
      ${l.essaie ? `<aside class="essaie"><h3>À essayer</h3><p>${esc(l.essaie)}</p></aside>` : ''}
      <div class="lesson-help">
        <span>Un point pas clair ?</span>
        <button class="btn small" data-lv-ask="explique">✦ Demander à l'IA</button>
        ${seen.size ? `<span class="hint">ou touche un mot souligné</span>` : ''}
      </div>
      <div class="lesson-nav">
        ${i > 0 ? `<a class="btn" href="#formation/${m.id}/${i}">← Leçon précédente</a>` : `<a class="btn" href="#formation/${m.id}">← Le module</a>`}
        <button class="btn holo" data-lv-done="${m.id}:${i}">${lessonDone(m, i) ? (last ? 'Aller au quiz →' : 'Leçon suivante →') : `J'ai compris${last ? ', place au quiz' : ''} · +${XP_LECON} XP`}</button>
      </div>
    </article>`;
}

function viewQuiz(m){
  if (!unlocked(m)) return viewModule(m);
  if (!quiz || quiz.id !== m.id) quiz = {id: m.id, i: 0, picks: []};
  const total = m.quiz.length;
  if (quiz.i >= total) {
    const score = quiz.picks.filter((p, k) => p === m.quiz[k].bonne).length, ok = score / total >= .5;
    const wrong = m.quiz.map((q, k) => quiz.picks[k] !== q.bonne ? q : null).filter(Boolean);
    const nextMod = m._niv.modules[m._i + 1];
    return `${crumbs(m, 'Quiz')}<article class="lesson quiz-end ${ok ? 'win' : ''}">
      ${stepper(m, 'quiz')}
      <p class="kicker">Résultat</p>
      <h2>${score === total ? 'Sans-faute ! 🏆' : ok ? 'Module validé ! 🎉' : 'Presque ! Encore un petit effort 💪'}</h2>
      <p class="score"><b>${score}</b>/${total} bonnes réponses</p>
      <p>${ok ? (quiz.gain ? `Tu gagnes <b>+${quiz.gain} XP</b>.` : 'Ton meilleur score est conservé.') : `Il faut ${Math.ceil(total / 2)} bonnes réponses pour valider. Relis les leçons, les réponses sont dedans.`}</p>
      ${wrong.length ? `<section class="d-block"><h3>À revoir</h3><ul>${wrong.map(q => `<li><b>${esc(q.q)}</b><br>${esc(q.choix[q.bonne])}. ${esc(q.explication)}</li>`).join('')}</ul></section>` : ''}
      <div class="lesson-nav">
        <button class="btn" data-lv-restart>Recommencer le quiz</button>
        ${ok ? (defiOf(m) && !defiOk(m) ? `${nextMod ? `<a class="btn" href="#formation/${nextMod.id}">Module suivant</a>` : ''}<a class="btn holo" href="#formation/${m.id}/defi">Passer au défi pratique →</a>` : nextMod ? `<a class="btn holo" href="#formation/${nextMod.id}">Module suivant →</a>` : `<a class="btn holo" href="#formation">Voir mon parcours</a>`) : `<a class="btn holo" href="#formation/${m.id}/1">Revoir les leçons</a>`}
      </div></article>`;
  }
  const q = m.quiz[quiz.i], pick = quiz.picks[quiz.i], answered = pick !== undefined;
  return `${crumbs(m, 'Quiz')}<article class="lesson">
    ${stepper(m, 'quiz')}
    <div class="q-prog"><span>Question ${quiz.i + 1} sur ${total}</span><div class="xp-track small"><i style="width:${100 * quiz.i / total}%"></i></div></div>
    <h2 class="q-title">${esc(q.q)}</h2>
    <div class="answers" role="group" aria-label="Réponses">${q.choix.map((c, k) => {
      const cls = !answered ? '' : k === q.bonne ? 'right' : k === pick ? 'wrong' : 'dim';
      return `<button class="answer ${cls}" data-lv-pick="${k}" ${answered ? 'disabled' : ''}><span>${'ABCD'[k]}</span>${esc(c)}</button>`;
    }).join('')}</div>
    ${answered ? `<div class="feedback ${pick === q.bonne ? 'ok' : 'ko'}" role="status"><b>${pick === q.bonne ? 'Bonne réponse !' : 'Pas tout à fait.'}</b> ${esc(q.explication)}</div>
      <div class="lesson-nav"><span></span><button class="btn holo" data-lv-next>${quiz.i + 1 < total ? 'Question suivante →' : 'Voir mon résultat'}</button></div>` : ''}
  </article>`;
}

function viewPlacement(){
  const P = F.placement;
  if (!place) place = {i: 0, pts: []};
  if (place.i >= P.length) {
    const tot = place.pts.reduce((a, b) => a + b, 0);
    const id = tot <= 3 ? 'explo' : tot <= 7 ? 'appr' : tot <= 11 ? 'prat' : tot <= 14 ? 'arch' : 'expe', n = NIV[id];
    return `<article class="lesson quiz-end win"><p class="kicker">Test de niveau</p>
      <h2>Je te conseille : ${n.icone} ${esc(n.nom)}</h2>
      <p>${esc(n.objectif)}</p>
      <p class="hint">Ce n'est qu'un conseil : tu peux choisir un autre grade et en changer à tout moment.</p>
      <div class="lesson-nav"><button class="btn" data-lv-change-open>Choisir un autre niveau</button><button class="btn holo" data-lv-niveau="${id}">Commencer en ${esc(n.nom)}</button></div></article>`;
  }
  const q = P[place.i];
  return `<article class="lesson"><p class="kicker">Test de niveau</p>
    <div class="q-prog"><span>Question ${place.i + 1} sur ${P.length}</span><div class="xp-track small"><i style="width:${100 * place.i / P.length}%"></i></div></div>
    <h2 class="q-title">${esc(q.q)}</h2>
    <div class="answers">${q.choix.map((c, k) => `<button class="answer" data-lv-place="${k}"><span>${'ABCD'[k]}</span>${esc(c)}</button>`).join('')}</div>
    <p class="hint">Réponds honnêtement : « Je ne sais pas » est une très bonne réponse.</p></article>`;
}

let exam = null;  // {niv, qs:[questions], i, picks:[]}
function shuffle(a){ for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function viewExam(n){
  const back = `<nav class="crumbs" aria-label="Fil d'Ariane"><a href="#formation">Formation</a><span>›</span><a href="#formation">${n.icone} ${esc(n.nom)}</a><span>›</span><b>Examen final</b></nav>`;
  if (!modsDone(n)) return `${back}<div class="empty"><h2>🔒 Examen verrouillé</h2><p>Valide d'abord les ${n.modules.length} modules du grade ${esc(n.nom)}.</p><a class="btn holo" href="#formation">Voir mon parcours</a></div>`;
  if (!exam || exam.niv !== n.id) exam = {niv: n.id, i: 0, picks: [], qs: n.modules.flatMap(m => shuffle([...m.quiz]).slice(0, EXAM_PAR_MODULE).map(q => Object.assign({mod: m.titre}, q)))};
  const total = exam.qs.length, need = Math.ceil(total * EXAM_SEUIL);
  if (exam.i >= total) {
    const score = exam.picks.filter((p, k) => p === exam.qs[k].bonne).length, ok = score >= need;
    const wrong = exam.qs.filter((q, k) => exam.picks[k] !== q.bonne);
    const nx = F.niveaux[n._i + 1];
    return `${back}<article class="lesson quiz-end ${ok ? 'win' : ''}"><p class="kicker">Examen final ${esc(n.nom)}</p>
      <h2>${ok ? `Badge ${esc(n.nom)} obtenu ! ${n.icone}` : 'Pas encore, mais tu y es presque 💪'}</h2>
      <p class="score"><b>${score}</b>/${total} bonnes réponses</p>
      <p>${ok ? (exam.gain ? `Tu gagnes <b>+${exam.gain} XP</b>.` : 'Ton meilleur score est conservé.') : `Il faut ${need} bonnes réponses. Revois les modules indiqués ci-dessous, puis retente : les questions changent à chaque fois.`}</p>
      ${wrong.length ? `<section class="d-block"><h3>À revoir</h3><ul>${wrong.map(q => `<li><b>${esc(q.q)}</b><br>${esc(q.choix[q.bonne])}. ${esc(q.explication)} <span class="hint">(module « ${esc(q.mod)} »)</span></li>`).join('')}</ul></section>` : ''}
      <div class="lesson-nav"><button class="btn" data-lv-exam-restart>Nouvel examen</button>${ok && nx ? `<button class="btn holo" data-lv-niveau="${nx.id}">Passer au grade ${esc(nx.nom)} ${nx.icone}</button>` : `<a class="btn holo" href="#formation">Voir mon parcours</a>`}</div></article>`;
  }
  const q = exam.qs[exam.i], pick = exam.picks[exam.i], answered = pick !== undefined;
  return `${back}<article class="lesson">
    <p class="kicker">Examen final ${esc(n.nom)} · ${need} bonnes réponses sur ${total} pour le badge</p>
    <div class="q-prog"><span>Question ${exam.i + 1} sur ${total}</span><div class="xp-track small"><i style="width:${100 * exam.i / total}%"></i></div></div>
    <h2 class="q-title">${esc(q.q)}</h2>
    <div class="answers" role="group" aria-label="Réponses">${q.choix.map((c, k) => {
      const cls = !answered ? '' : k === q.bonne ? 'right' : k === pick ? 'wrong' : 'dim';
      return `<button class="answer ${cls}" data-lv-exam-pick="${k}" ${answered ? 'disabled' : ''}><span>${'ABCD'[k]}</span>${esc(c)}</button>`;
    }).join('')}</div>
    ${answered ? `<div class="feedback ${pick === q.bonne ? 'ok' : 'ko'}" role="status"><b>${pick === q.bonne ? 'Bonne réponse !' : 'Pas tout à fait.'}</b> ${esc(q.explication)}</div>
      <div class="lesson-nav"><span class="hint">Module : ${esc(q.mod)}</span><button class="btn holo" data-lv-exam-next>${exam.i + 1 < total ? 'Question suivante →' : 'Voir mon résultat'}</button></div>` : ''}
  </article>`;
}

/* ---------- Défi pratique ---------- */
const dnorm = s => norm(s).replace(/[’'`]/g, ' ').replace(/\s+/g, ' ');
function crit(c){ return typeof c === 'string' ? D.CRIT[c] : c; }
function evalDefi(m, text){
  const d = defiOf(m), t = ' ' + dnorm(text) + ' ', words = (text.match(/\S+/g) || []).length;
  const rows = d.criteres.map(c => { const k = crit(c); return {l: k.l, c: k.c, ok: k.r.test(t) && words >= (k.min || 0)}; });
  const perso = D.PERSO.filter(([re]) => re.test(text)).map(x => x[1]);
  const met = rows.filter(r => r.ok).length, need = Math.max(3, rows.length - 1);
  return {rows, perso, met, need, words, ok: words >= 15 && met >= need && !perso.length};
}
let defiRes = null;   // {id, r}
function viewDefi(m){
  if (!unlocked(m)) return viewModule(m);
  const d = defiOf(m); if (!d) return viewModule(m);
  const sd = st.defi[m.id] || {}, r = defiRes && defiRes.id === m.id ? defiRes.r : null;
  const nextMod = m._niv.modules[m._i + 1];
  return `${crumbs(m, 'Défi')}<article class="lesson defi">
    ${stepper(m, 'defi')}
    <p class="kicker">Défi pratique${defiOk(m) ? ' · réussi ✓' : ` · +${XP_DEFI} XP`}</p>
    <h2>${esc(d.titre)}</h2>
    <section class="mission"><h3>Ta mission</h3><p>${esc(d.mission)}</p>
      <p class="hint">Écris la demande exactement comme tu l'enverrais à une IA. Pas besoin de l'envoyer : le site l'analyse et te dit ce qui la rendrait meilleure. N'y mets aucune vraie donnée personnelle.</p></section>
    <label class="defi-lab" for="defi-in">Ta demande</label>
    <textarea id="defi-in" class="defi-in" rows="7" data-defi="${m.id}" placeholder="Écris ta demande ici…">${esc(sd.draft || '')}</textarea>
    <div class="lesson-nav"><span class="hint" id="defi-count">${(String(sd.draft || '').match(/\S+/g) || []).length} mots</span><button class="btn holo" data-lv-defi-check="${m.id}">Analyser ma demande</button></div>
    ${r ? `<section class="defi-res ${r.ok ? 'win' : ''}" role="status">
      <h3>${r.ok ? (r.met === r.rows.length ? 'Demande de pro ! 🏆' : 'Défi réussi ! 🎉') : r.words < 15 ? 'Un peu court…' : 'Pas encore, mais tu y es presque'}</h3>
      <p class="score"><b>${r.met}</b>/${r.rows.length} critères${r.ok ? '' : ` · il en faut ${r.need}`}</p>
      ${r.words < 15 ? `<p>Ta demande fait ${r.words} mots. Une demande efficace en fait souvent 30 à 80 : c'est le contexte qui fait la qualité de la réponse.</p>` : ''}
      ${r.perso.length ? `<p class="perso">⚠️ Ta demande semble contenir ${r.perso.join(', ')}. Ne donne jamais ça à une IA : remplace-le par un repère comme [MON NUMÉRO].</p>` : ''}
      <ul class="checks">${r.rows.map(x => `<li class="${x.ok ? 'ok' : 'ko'}"><b>${x.ok ? '✓' : '✗'} ${esc(x.l)}</b>${x.ok ? '' : `<span>${esc(x.c)}</span>`}</li>`).join('')}</ul>
      <p class="hint">L'analyse repère des éléments clés dans ton texte : elle ne juge pas le fond. Le vrai test, c'est la réponse de l'IA : copie ta demande et essaie-la.</p>
      <div class="lesson-nav"><button class="btn small" data-lv-copy-defi="${m.id}">Copier ma demande</button><span></span></div>
    </section>` : ''}
    <details class="defi-model" ${sd.ok ? '' : ''}><summary>Voir une demande modèle</summary><p class="modele">${esc(d.modele).replace(/\n/g, '<br>')}</p><p class="hint">Ce n'est pas la seule bonne réponse : compare la structure, pas les mots.</p><button class="btn small" data-lv-copy="${esc(d.modele)}">Copier le modèle</button></details>
    <div class="lesson-nav">
      <a class="btn" href="#formation/${m.id}">← Le module</a>
      ${defiOk(m) ? (nextMod ? `<a class="btn holo" href="#formation/${nextMod.id}">Module suivant →</a>` : `<a class="btn holo" href="#formation">Voir mon parcours</a>`) : ''}
    </div>
  </article>`;
}

function renderFormation(arg, sub){
  if (arg === 'test') return viewPlacement();
  if (arg && arg.startsWith('examen-') && NIV[arg.slice(7)]) return viewExam(NIV[arg.slice(7)]);
  const m = MOD[arg];
  if (m) {
    if (sub === 'quiz') return viewQuiz(m);
    if (sub === 'defi') return viewDefi(m);
    const i = parseInt(sub, 10) - 1;
    return m.lecons[i] ? viewLesson(m, i) : viewModule(m);
  }
  return st.niveau && NIV[st.niveau] ? viewHome() : viewChoose();
}
function titleFormation(arg, sub){
  if (arg === 'test') return 'Test de niveau';
  if (arg && arg.startsWith('examen-') && NIV[arg.slice(7)]) return `Examen final ${NIV[arg.slice(7)].nom}`;
  const m = MOD[arg]; if (!m) return 'Formation';
  const i = parseInt(sub, 10) - 1;
  if (sub === 'defi') return `Défi : ${defiOf(m)?.titre || m.titre}`;
  return sub === 'quiz' ? `Quiz : ${m.titre}` : m.lecons[i] ? m.lecons[i].titre : m.titre;
}

/* ================= Vue Chronologie ================= */
const ERAS = [
  {id:'pionniers', label:'Les pionniers', from:1940, to:1969, desc:"Les premières machines « pensantes » et le mot « intelligence artificielle »."},
  {id:'hivers', label:'Hivers et systèmes experts', from:1970, to:1999, desc:'Des promesses déçues, des règles écrites à la main, puis la victoire aux échecs.'},
  {id:'deep', label:"L'apprentissage profond", from:2000, to:2016, desc:'Les réseaux de neurones reviennent grâce aux données et aux cartes graphiques.'},
  {id:'transformers', label:"L'ère des Transformers", from:2017, to:2021, desc:"Une nouvelle architecture fait exploser les modèles de langage."},
  {id:'genai', label:"L'IA générative pour tous", from:2022, to:9999, desc:"ChatGPT ouvre l'IA au grand public : modèles, agents et premières lois."},
];
const HTYPES = {recherche:'Recherche', modele:'Modèle', produit:'Produit', business:'Business', regulation:'Régulation', societe:'Société', evenement:'Événement'};
const MOIS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const yearOf = e => parseInt(e.date, 10);
const eraOf = e => ERAS.find(x => yearOf(e) >= x.from && yearOf(e) <= x.to);
function fmtDate(d){
  const [y, m, j] = d.split('-');
  if (!m) return y;
  if (!j) return `${MOIS[+m - 1][0].toUpperCase() + MOIS[+m - 1].slice(1)} ${y}`;
  return `${+j === 1 ? '1er' : +j} ${MOIS[+m - 1]} ${y}`;
}
const SORTED = [...H].sort((a, b) => a.date.localeCompare(b.date));
let hf = {q:'', theme:'all', type:'all', era:'all', decade:'all', cle:false};
function hMatch(e, f = hf){
  if (f.theme !== 'all' && !e.themes.includes(f.theme)) return false;
  if (f.type !== 'all' && e.type !== f.type) return false;
  if (f.era !== 'all' && eraOf(e).id !== f.era) return false;
  if (f.decade !== 'all' && Math.floor(yearOf(e) / 10) * 10 !== +f.decade) return false;
  if (f.cle && !e.cle) return false;
  const q = norm(f.q).trim();
  if (q) {
    const range = q.match(/^(\d{4})\s*(?:-|à|a|–)\s*(\d{4})$/);
    if (range) { const y = yearOf(e); return y >= +range[1] && y <= +range[2]; }
    if (/^\d{4}$/.test(q)) return e.date.startsWith(q);
    const hay = norm(`${e.titre} ${e.texte} ${fmtDate(e.date)} ${HTYPES[e.type]}`);
    return q.split(/\s+/).every(w => hay.includes(w));
  }
  return true;
}
function themeLabel(id){ return window.AINC?.THEME?.[id]?.label || id; }

function renderHistoire(arg){
  const focus = arg && H.find(e => e.id === arg);
  if (focus && !hMatch(focus)) hf = {q:'', theme:'all', type:'all', era:'all', decade:'all', cle:false};
  const list = SORTED.filter(e => hMatch(e));
  const THEMES = window.AINC?.THEMES || [];
  const decades = [...new Set(SORTED.map(e => Math.floor(yearOf(e) / 10) * 10))];
  const chip = (k, v, label, n) => `<button class="chip" data-hi-f="${k}" data-v="${v}" aria-pressed="${String(hf[k]) === String(v)}">${label}${n !== undefined ? `<small>${n}</small>` : ''}</button>`;
  const active = hf.q || hf.theme !== 'all' || hf.type !== 'all' || hf.era !== 'all' || hf.decade !== 'all' || hf.cle;
  let html = `<section class="learn-hero slim"><p class="kicker">Chronologie</p><h2>${H.length} dates qui ont fait l'IA, de 1943 à aujourd'hui.</h2><p>Cherche une date, une année ou une période (« 2017 », « 1950-1970 »), un nom (« AlphaGo », « Mistral ») ou filtre par thème.</p></section>
    <div class="filters">
      <div class="filter-row"><input class="search" id="hq" type="search" placeholder="Rechercher : 2022, ChatGPT, échecs, loi…" value="${esc(hf.q)}" aria-label="Rechercher dans la chronologie"></div>
      <div class="filter-row"><span>Décennie</span><div class="chips">${chip('decade', 'all', 'Toutes')}${decades.map(d => chip('decade', d, `${d}s`, SORTED.filter(e => Math.floor(yearOf(e) / 10) * 10 === d).length)).join('')}</div></div>
      <div class="filter-row"><span>Thème</span><div class="chips">${chip('theme', 'all', 'Tous')}${THEMES.filter(t => H.some(e => e.themes.includes(t.id))).map(t => chip('theme', t.id, t.label)).join('')}</div></div>
      <div class="filter-row"><span>Type</span><div class="chips">${chip('type', 'all', 'Tous')}${Object.entries(HTYPES).map(([k, l]) => chip('type', k, l)).join('')}</div></div>
      <div class="filter-row"><span>Affichage</span><div class="chips">${chip('cle', false, 'Tout')}${chip('cle', true, '★ Moments clés')}</div></div>
    </div>
    <p class="count-line">${list.length} date${list.length > 1 ? 's' : ''}${active ? ` · <button class="link" data-hi-reset>Tout afficher</button>` : ''}</p>`;
  if (!list.length) return html + `<div class="empty"><h2>Aucune date trouvée</h2><p>Essaie un autre mot, ou demande à l'assistant IA : il connaît aussi le glossaire et l'actualité.</p><button class="btn holo" data-hi-reset>Tout afficher</button></div>`;
  html += `<div class="timeline">`;
  for (const era of ERAS) {
    const evs = list.filter(e => eraOf(e) === era); if (!evs.length) continue;
    html += `<section class="era" id="era-${era.id}"><header class="era-h"><p class="kicker">${era.from}${era.to < 9999 ? `–${era.to}` : ' → aujourd’hui'}</p><h3>${esc(era.label)}</h3><p>${esc(era.desc)}</p></header>`;
    html += evs.map(e => `<article class="ev ${e.cle ? 'cle' : ''} ${focus && focus.id === e.id ? 'focus' : ''}" id="ev-${e.id}">
        <time datetime="${e.date}">${fmtDate(e.date)}</time>
        <div class="ev-card">
          <div class="meta"><span class="type">${HTYPES[e.type] || e.type}</span>${e.cle ? '<span class="lvl majeur">★ Moment clé</span>' : ''}${e.themes.map(t => `<span>${esc(themeLabel(t))}</span>`).join('')}</div>
          <h4>${esc(e.titre)}</h4>
          <p>${esc(e.texte)}</p>
          <div class="ev-actions">
            <button class="btn small" data-hi-ask="${e.id}">✦ Demander à l'IA</button>
            <a class="btn small" href="https://fr.wikipedia.org/w/index.php?search=${encodeURIComponent(e.titre.replace(/[«»"]/g, ''))}" target="_blank" rel="noopener"><svg><use href="#i-out"/></svg>En savoir plus</a>
          </div>
        </div>
      </article>`).join('');
    html += `</section>`;
  }
  html += `</div><div class="panel next-up"><div><h2>Et aujourd'hui ?</h2><p>La suite s'écrit chaque jour dans l'actualité.</p></div><a class="btn holo" href="#une">Voir l'actu du jour</a></div>`;
  return html;
}
function afterHistoire(arg){
  if (!arg) return;
  const el = document.getElementById('ev-' + arg); if (!el) return;
  requestAnimationFrame(() => el.scrollIntoView({block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}));
}

/* ================= Événements ================= */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-lv-niveau],[data-lv-change],[data-lv-change-open],[data-lv-done],[data-lv-pick],[data-lv-next],[data-lv-restart],[data-lv-exam-pick],[data-lv-exam-next],[data-lv-exam-restart],[data-lv-copy],[data-lv-copy-defi],[data-lv-defi-check],[data-lv-place],[data-lv-ask],[data-term],[data-hi-f],[data-hi-reset],[data-hi-ask]');
  if (!t) return;
  const d = t.dataset;
  if (d.lvNiveau) { st.niveau = d.lvNiveau; picker = false; place = null; persist(); if (location.hash !== '#formation') location.hash = '#formation'; else rerender(); scrollTo(0, 0); return; }
  if ('lvChange' in d) { picker = !picker; rerender(true); return; }
  if ('lvChangeOpen' in d) { picker = true; place = null; if (!st.niveau) st.niveau = null; location.hash = '#formation'; return; }
  if (d.lvDone) {
    const [id, i] = d.lvDone.split(':'), m = MOD[id], k = +i;
    if (!lessonDone(m, k)) { st.lecons[id + ':' + k] = true; persist(); toast(`+${XP_LECON} XP`); }
    location.hash = k + 1 < m.lecons.length ? `#formation/${id}/${k + 2}` : `#formation/${id}/quiz`;
    return;
  }
  if (d.lvPick !== undefined && quiz) { quiz.picks[quiz.i] = +d.lvPick; rerender(true); return; }
  if ('lvNext' in d && quiz) {
    quiz.i++;
    const m = MOD[quiz.id];
    if (quiz.i >= m.quiz.length) {
      const score = quiz.picks.filter((p, k) => p === m.quiz[k].bonne).length;
      const before = modXP(m), wasPassed = passed(m);
      const prev = st.quiz[m.id] || {best: 0, tries: 0};
      st.quiz[m.id] = {best: Math.max(prev.best, score), last: score, tries: (prev.tries || 0) + 1, ok: !!prev.ok || score / m.quiz.length >= .5};
      persist();
      quiz.gain = modXP(m) - before;
      if (quiz.gain > 0) toast(`+${quiz.gain} XP`);
      if (!wasPassed && passed(m)) confetti();
    }
    rerender(); scrollTo(0, 0); return;
  }
  if ('lvRestart' in d) { quiz = null; rerender(); scrollTo(0, 0); return; }
  if (d.lvExamPick !== undefined && exam) { exam.picks[exam.i] = +d.lvExamPick; rerender(true); return; }
  if ('lvExamNext' in d && exam) {
    exam.i++;
    if (exam.i >= exam.qs.length) {
      const n = NIV[exam.niv], score = exam.picks.filter((p, k) => p === exam.qs[k].bonne).length;
      const before = examXP(n), was = examOk(n), prev = st.exam[n.id] || {best: 0, tries: 0};
      st.exam[n.id] = {best: Math.max(prev.best, score), last: score, tries: (prev.tries || 0) + 1, ok: was || score >= Math.ceil(exam.qs.length * EXAM_SEUIL)};
      persist();
      exam.gain = examXP(n) - before;
      if (exam.gain > 0) toast(`+${exam.gain} XP`);
      if (!was && examOk(n)) { confetti(); setTimeout(() => toast(`Badge ${n.nom} ${n.icone}`), 900); }
    }
    rerender(); scrollTo(0, 0); return;
  }
  if ('lvExamRestart' in d) { exam = null; rerender(); scrollTo(0, 0); return; }
  if (d.lvDefiCheck) {
    const m = MOD[d.lvDefiCheck], ta = $('#defi-in'), text = ta ? ta.value : '';
    const r = evalDefi(m, text), before = modXP(m), prev = st.defi[m.id] || {};
    st.defi[m.id] = {draft: text, ok: !!prev.ok || r.ok, best: Math.max(prev.best || 0, r.met), tries: (prev.tries || 0) + 1};
    persist(); defiRes = {id: m.id, r};
    const gain = modXP(m) - before;
    if (gain > 0) { toast(`+${gain} XP`); confetti(); }
    rerender(true);
    document.querySelector('.defi-res')?.scrollIntoView({behavior: 'smooth', block: 'start'});
    return;
  }
  if (d.lvCopyDefi) { const tx = st.defi[d.lvCopyDefi]?.draft || ''; navigator.clipboard?.writeText(tx).then(() => toast('Copié ✓'), () => {}); return; }
  if (d.lvCopy) { navigator.clipboard?.writeText(d.lvCopy).then(() => toast('Copié ✓'), () => {}); return; }
  if (d.lvPlace !== undefined) { place.pts[place.i] = F.placement[place.i].points[+d.lvPlace]; place.i++; rerender(); return; }
  if (d.lvAsk) { const c = context(); assist()?.open(c && c.type === 'lecon' ? 'Explique-moi cette leçon plus simplement' : '', c); return; }
  if (d.term) { e.preventDefault(); assist()?.define(d.term); return; }
  if (d.hiF) { hf[d.hiF] = d.hiF === 'cle' ? d.v === 'true' : d.v; if (d.hiF === 'decade' && d.v !== 'all') hf.era = 'all'; rerender(true); return; }
  if ('hiReset' in d) { hf = {q:'', theme:'all', type:'all', era:'all', decade:'all', cle:false}; if (location.hash !== '#histoire') location.hash = '#histoire'; else rerender(true); return; }
  if (d.hiAsk) { const ev = H.find(x => x.id === d.hiAsk); assist()?.open(`Explique-moi : ${ev.titre}`, {type:'histoire', id: ev.id, titre: ev.titre, texte: `${fmtDate(ev.date)}. ${ev.texte}`}); return; }
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.gl[data-term]')) { e.preventDefault(); assist()?.define(e.target.dataset.term); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'defi-in') {
    const id = e.target.dataset.defi; st.defi[id] = Object.assign(st.defi[id] || {}, {draft: e.target.value}); persist();
    const c = $('#defi-count'); if (c) c.textContent = `${(e.target.value.match(/\S+/g) || []).length} mots`;
    return;
  }
  if (e.target.id !== 'hq') return;
  hf.q = e.target.value; clearTimeout(window._hq);
  window._hq = setTimeout(() => { const pos = e.target.selectionStart; rerender(true); const q = $('#hq'); if (q) { q.focus(); q.setSelectionRange(pos, pos); } }, 250);
});

/* Contexte pour l'assistant : leçon ou quiz en cours. */
function context(){
  const [v, arg, sub] = location.hash.replace('#', '').split('/');
  if (v !== 'formation') return null;
  const m = MOD[arg]; if (!m) return null;
  const i = parseInt(sub, 10) - 1, l = m.lecons[i];
  if (l) return {type:'lecon', id: m.id, titre: `${m.titre} : ${l.titre}`, texte: `${l.texte.join(' ')} En bref : ${l.enBref}`};
  return {type:'module', id: m.id, titre: m.titre, texte: m.lecons.map(x => `${x.titre}. ${x.enBref}`).join(' ')};
}

window.AINC_VIEWS = Object.assign(window.AINC_VIEWS || {}, {
  formation: {label:'Formation', render: renderFormation, title: titleFormation},
  histoire:  {label:'Chronologie', render: renderHistoire, title: () => 'Chronologie de l’IA', after: afterHistoire},
});
window.AINC_LEARN = {
  context,
  modules: ORDER, niveaux: F.niveaux,
  niveau: () => st.niveau && NIV[st.niveau],
  xp: xpTotal,
  histSearch(q){ hf = {q, theme:'all', type:'all', era:'all', decade:'all', cle:false}; },
  fmtDate,
};
})();
