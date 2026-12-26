/* AI News Center — espace admin « AI Content Generator ».
   - Génération via le relais Cloudflare (routes /status, /generate, /publish) : aucune clé d'API ici.
   - Brouillons dans le localStorage de ce navigateur ; création manuelle possible sans aucune API.
   - Publication = mise à jour de data/academy.json, seulement après validation explicite :
     directement par le relais (secret GITHUB_TOKEN) ou, à défaut, par copier-coller sur GitHub. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const A = window.AINC_ACADEMY, CATS = A.cats, NIVS = A.niveaux;
const CAT = Object.fromEntries(CATS.map(c => [c.id, c])), NIV = Object.fromEntries(NIVS.map(n => [n.id, n]));
const REPO = 'castellipaul75-afk/Ai.news';
const EP = String(window.AINC_CONFIG?.aiEndpoint || '').replace(/\/+$/, '');
const BASE_TIPS = window.AINC_TIPS || [], BASE_GUIDES = window.AINC_GUIDES || [];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'contenu';

/* ================= État ================= */
const DKEY = 'ainc-admin-drafts';
let drafts = (() => { try { return JSON.parse(localStorage.getItem(DKEY)) || []; } catch { return []; } })();
const saveDrafts = () => { try { localStorage.setItem(DKEY, JSON.stringify(drafts)); } catch { toast('Stockage du navigateur plein : supprime des brouillons.'); } };
let token = sessionStorage.getItem('ainc-admin-token') || '';
let st = null;                       // réponse de /status
let work = {version: 1, tips: [], guides: [], masques: [], tipDuJour: {}};  // data/academy.json publié
let gen = {provider: 'anthropic', kind: 'tips', count: 1};

const allTips = () => { const m = new Map(BASE_TIPS.map(t => [t.id, {...t, _base: true}])); for (const t of work.tips) m.set(t.id, {...m.get(t.id), ...t, _remote: true}); return [...m.values()]; };
const allGuides = () => { const m = new Map(BASE_GUIDES.map(t => [t.id, {...t, _base: true}])); for (const t of work.guides) m.set(t.id, {...m.get(t.id), ...t, _remote: true}); return [...m.values()]; };
const usedIds = () => new Set([...allTips(), ...allGuides(), ...drafts.map(d => d.data)].map(x => x.id).filter(Boolean));
function uniqueId(base, self){ const used = usedIds(); if (self) used.delete(self); let id = slug(base), n = 2; while (used.has(id)) id = `${slug(base)}-${n++}`; return id; }

function toast(msg){ const t = document.createElement('div'); t.className = 'ac-toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 3200); }

/* ================= Relais ================= */
async function api(path, body){
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 300000);
  try {
    const r = await fetch(EP + path, body ? {method: 'POST', headers: {'Content-Type': 'application/json', 'Authorization': `Bearer ${token}`}, body: JSON.stringify(body), signal: ctrl.signal} : {signal: ctrl.signal});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `Erreur ${r.status}`);
    return j;
  } catch (e) {
    throw new Error(e.name === 'AbortError' ? 'Le relais n\'a pas répondu à temps. Réessaie avec moins de contenus.' : /Failed to fetch|NetworkError|Load failed/.test(e.message) ? 'Relais injoignable. Vérifie l\'adresse dans js/config.js et ta connexion.' : e.message);
  } finally { clearTimeout(timer); }
}
async function loadStatus(){
  if (!EP) { st = null; renderConn(); return; }
  try { st = await api('/status'); } catch (e) { st = {error: e.message}; }
  renderConn();
}
async function loadWork(){
  try { const r = await fetch('./data/academy.json', {cache: 'no-store'}); if (r.ok) work = Object.assign({version: 1, tips: [], guides: [], masques: [], tipDuJour: {}}, await r.json()); } catch {}
}
const canGen = () => !!(EP && st && !st.error && st.admin && token && Object.values(st.providers || {}).some(p => p.ok));

function renderConn(){
  const box = $('#connState'), off = $('#genOff');
  let html, why = '';
  if (!EP) { html = `<b class="adm-ko">Génération IA désactivée.</b> Aucun relais n'est configuré (<code>aiEndpoint</code> est vide dans <code>js/config.js</code>). Tu peux quand même créer et publier des contenus à la main.`; why = 'La génération IA est désactivée tant que le relais Cloudflare n\'est pas configuré. Crée tes contenus avec « Nouvelle astuce » ou « Nouveau guide ».'; }
  else if (!st || st.error) { html = `<b class="adm-ko">Relais injoignable.</b> ${esc(st?.error || '')}`; why = 'La génération est indisponible : le relais ne répond pas.'; }
  else {
    const p = st.providers || {};
    html = `<ul class="adm-checks">
      <li class="${st.admin ? 'ok' : 'ko'}">Code administrateur ${st.admin ? 'configuré sur le relais' : 'absent (secret ADMIN_TOKEN à ajouter)'}</li>
      <li class="${p.anthropic?.ok ? 'ok' : 'ko'}">Anthropic ${p.anthropic?.ok ? `prêt (${esc(p.anthropic.model)})` : 'non configuré (secret ANTHROPIC_API_KEY)'}</li>
      <li class="${p.openai?.ok ? 'ok' : 'ko'}">OpenAI ${p.openai?.ok ? `prêt (${esc(p.openai.model)})` : esc(p.openai?.raison || 'non configuré (secret OPENAI_API_KEY et variable OPENAI_MODEL)')}</li>
      <li class="${st.publish ? 'ok' : 'ko'}">Publication directe ${st.publish ? `active sur ${esc(st.repo)}` : 'inactive : publication par copier-coller sur GitHub (secret GITHUB_TOKEN pour l\'activer)'}</li>
      <li class="${token ? 'ok' : 'ko'}">Code saisi dans cet onglet : ${token ? 'oui' : 'non'}</li></ul>`;
    if (!st.admin) why = 'Ajoute le secret ADMIN_TOKEN au relais pour activer la génération.';
    else if (!Object.values(p).some(x => x.ok)) why = 'Aucun fournisseur d\'IA n\'est configuré sur le relais : ajoute ANTHROPIC_API_KEY ou OPENAI_API_KEY (avec OPENAI_MODEL).';
    else if (!token) why = 'Saisis ton code administrateur ci-dessus pour générer.';
  }
  box.innerHTML = html; off.textContent = why; off.hidden = !why;
  const provs = st && !st.error ? Object.entries(st.providers || {}).filter(([, v]) => v.ok).map(([k]) => k) : [];
  if (provs.length && !provs.includes(gen.provider)) gen.provider = provs[0];
  $('#provChips').innerHTML = [['anthropic', 'Anthropic (Claude)'], ['openai', 'OpenAI']].map(([k, l]) => `<button type="button" class="chip" data-gen-prov="${k}" aria-pressed="${gen.provider === k}" ${provs.includes(k) ? '' : 'disabled'}>${l}</button>`).join('');
  document.querySelectorAll('#genForm button, #genForm input, #genForm select').forEach(el => { if (!el.dataset.genProv) el.disabled = !canGen(); });
}

/* ================= Génération ================= */
async function runGen(params, onItems){
  const batches = params.kind === 'guide' ? [1] : params.count > 5 ? [5, params.count - 5] : [params.count];
  const avoid = [...allTips(), ...allGuides(), ...drafts.map(d => d.data)].map(x => x.titre).filter(Boolean);
  let made = 0;
  for (const [i, n] of batches.entries()) {
    $('#genMsg').textContent = batches.length > 1 ? `Génération du lot ${i + 1} sur ${batches.length}… (une à deux minutes)` : 'Génération en cours… (jusqu\'à une ou deux minutes)';
    const r = await api('/generate', {...params, count: n, avoid, aujourdhui: today()});
    onItems(r); made += r.items.length; avoid.push(...r.items.map(x => x.titre));
  }
  return made;
}
function addGenerated(r, params){
  for (const it of r.items) {
    const data = {...it, id: uniqueId(it.titre), date: today()};
    if (r.kind === 'guide') data.astuces = [];
    drafts.unshift({uid: crypto.randomUUID?.() || String(Date.now() + Math.random()), kind: r.kind === 'guide' ? 'guide' : 'tip', data, gen: {provider: r.provider, model: r.model, params: {...params, count: 1}, date: new Date().toISOString()}, cree: new Date().toISOString(), modifie: new Date().toISOString(), valide: false});
  }
  saveDrafts(); renderDrafts();
}
$('#genForm').addEventListener('submit', async e => {
  e.preventDefault(); if (!canGen()) return;
  const params = {provider: gen.provider, kind: gen.kind, count: gen.count, cat: $('#genCat').value, niveau: $('#genNiv').value, theme: $('#genTheme').value.trim()};
  const btn = $('#genBtn'); btn.disabled = true;
  try { const n = await runGen(params, r => addGenerated(r, params)); $('#genMsg').textContent = `${n} brouillon${n > 1 ? 's' : ''} ajouté${n > 1 ? 's' : ''}. Relis-les avant de publier.`; }
  catch (err) { $('#genMsg').textContent = err.message; }
  finally { btn.disabled = false; }
});

/* ================= Brouillons ================= */
function renderDrafts(){
  const box = $('#drafts');
  if (!drafts.length) { box.innerHTML = `<div class="empty"><h2>Aucun brouillon</h2><p>Génère des contenus avec l'IA ou crée une astuce à la main.</p></div>`; return; }
  box.innerHTML = `<div class="adm-list">${drafts.map(d => `<article class="adm-item">
    <div><div class="adm-item-meta"><span class="adm-badge ${d.statut === 'attente' ? 'wait' : ''}">${d.statut === 'attente' ? 'En attente de mise en ligne' : 'Brouillon'}</span><span>${d.kind === 'guide' ? 'Guide' : 'Astuce'}</span>${d.data.cat ? `<span>${esc(CAT[d.data.cat]?.nom || d.data.cat)}</span>` : ''}${d.data.niveau ? `<span>${esc(NIV[d.data.niveau]?.nom || '')}</span>` : ''}<span>${d.gen ? `IA : ${esc(d.gen.provider)} (${esc(d.gen.model)})` : 'Rédaction manuelle'}</span>${d.remplace ? '<span>Remplace une version publiée</span>' : ''}</div>
      <h3>${esc(d.data.titre || 'Sans titre')}</h3><p>${esc(d.data.resume || '')}</p></div>
    <div class="adm-actions">
      <button class="btn holo small" data-edit="${d.uid}">Relire et modifier</button>
      ${d.gen ? `<button class="btn small" data-regen="${d.uid}" ${canGen() ? '' : 'disabled'}>Régénérer</button>` : ''}
      ${d.statut === 'attente' ? `<button class="btn small" data-done="${d.uid}">C'est en ligne</button>` : ''}
      <button class="btn small ghost" data-del="${d.uid}">Supprimer</button>
    </div></article>`).join('')}</div>`;
}
const blankTip = () => ({id: '', titre: '', resume: '', cat: 'prompt', niveau: 'debutant', date: today(), outils: [], acces: '', explication: [], etapes: [], exemple: '', prompt: '', limites: '', pop: 50});
const blankGuide = () => ({id: '', titre: '', resume: '', cat: 'prompt', niveau: 'debutant', date: today(), intro: '', sections: [], aRetenir: [], astuces: []});

/* Sections de guide en texte simple : « ## Titre », paragraphes, « - liste », bloc ``` pour un prompt. */
const sectionsToText = ss => (ss || []).map(s => [`## ${s.titre}`, ...(s.paras || []), (s.liste || []).map(l => `- ${l}`).join('\n'), s.prompt ? '```\n' + s.prompt + '\n```' : ''].filter(Boolean).join('\n\n')).join('\n\n');
function textToSections(t){
  const out = []; let cur = null, inP = false, pbuf = [], para = [];
  const flush = () => { if (para.length && cur) cur.paras.push(para.join(' ').trim()); para = []; };
  for (const line of String(t).split('\n')) {
    if (line.trim().startsWith('```')) { if (inP) { if (cur) cur.prompt = pbuf.join('\n'); pbuf = []; inP = false; } else { flush(); inP = true; } continue; }
    if (inP) { pbuf.push(line); continue; }
    if (/^##\s+/.test(line)) { flush(); cur = {titre: line.replace(/^##\s+/, '').trim(), paras: [], liste: [], prompt: null}; out.push(cur); continue; }
    if (!cur) { if (line.trim()) { cur = {titre: 'Introduction', paras: [], liste: [], prompt: null}; out.push(cur); } else continue; }
    if (/^\s*-\s+/.test(line)) { flush(); cur.liste.push(line.replace(/^\s*-\s+/, '').trim()); continue; }
    if (!line.trim()) { flush(); continue; }
    para.push(line.trim());
  }
  flush(); return out;
}

function openEditor(d){
  const x = d.data, isG = d.kind === 'guide';
  const opt = (list, v) => list.map(o => `<option value="${o.id}" ${o.id === v ? 'selected' : ''}>${esc(o.nom)}</option>`).join('');
  $('#drawerPanel').innerHTML = `<div class="d-body adm-editor">
    <button class="d-close" data-close aria-label="Fermer"><svg><use href="#i-close"/></svg></button>
    <h2 id="dTitle">${isG ? 'Guide' : 'Astuce'} : relecture</h2>
    ${d.gen ? `<p class="hint">Généré par ${esc(d.gen.provider)} (${esc(d.gen.model)}) le ${new Date(d.gen.date).toLocaleString('fr-FR')}. Vérifie chaque affirmation sur les outils, les prix et les abonnements.</p>` : ''}
    <div class="chips" role="tablist"><button class="chip" data-tab="edit" aria-pressed="true">Modifier</button><button class="chip" data-tab="preview" aria-pressed="false">Aperçu</button></div>
    <form id="edForm" class="adm-form" data-uid="${d.uid}">
      <label class="adm-wide">Titre<input class="search" name="titre" required maxlength="120" value="${esc(x.titre)}"></label>
      <label class="adm-wide">Description courte<textarea name="resume" rows="2" required>${esc(x.resume)}</textarea></label>
      <label>Catégorie<select name="cat">${opt(CATS, x.cat)}</select></label>
      <label>Niveau<select name="niveau">${opt(NIVS, x.niveau)}</select></label>
      <label>Date de publication<input class="search" type="date" name="date" value="${esc(x.date || today())}"></label>
      <label>Identifiant (adresse)<input class="search" name="ident" value="${esc(x.id)}" placeholder="créé à partir du titre" ${d.remplace ? 'readonly' : ''}></label>
      ${isG ? `
      <label class="adm-wide">Introduction<textarea name="intro" rows="4">${esc(x.intro)}</textarea></label>
      <label class="adm-wide">Sections <small>« ## Titre » pour une section, une ligne vide entre paragraphes, « - » pour une liste, un bloc entre \`\`\` pour un prompt</small><textarea name="sections" rows="16">${esc(sectionsToText(x.sections))}</textarea></label>
      <label class="adm-wide">À retenir <small>une idée par ligne</small><textarea name="aRetenir" rows="4">${esc((x.aRetenir || []).join('\n'))}</textarea></label>
      <label class="adm-wide">Astuces liées <small>identifiants séparés par des virgules</small><input class="search" name="astuces" value="${esc((x.astuces || []).join(', '))}"></label>` : `
      <label class="adm-wide">Explication : comment et pourquoi ça marche <small>une ligne vide entre paragraphes</small><textarea name="explication" rows="8">${esc((x.explication || []).join('\n\n'))}</textarea></label>
      <label class="adm-wide">Étapes <small>une par ligne</small><textarea name="etapes" rows="6">${esc((x.etapes || []).join('\n'))}</textarea></label>
      <label class="adm-wide">Exemple concret<textarea name="exemple" rows="3">${esc(x.exemple)}</textarea></label>
      <label class="adm-wide">Prompt à copier <small>facultatif</small><textarea name="prompt" rows="8">${esc(x.prompt || '')}</textarea></label>
      <label class="adm-wide">Outils concernés <small>séparés par des virgules</small><input class="search" name="outils" value="${esc((x.outils || []).join(', '))}"></label>
      <label class="adm-wide">Accès et coût <small>gratuit, payant, abonnement, version : à vérifier</small><textarea name="acces" rows="2">${esc(x.acces)}</textarea></label>
      <label class="adm-wide">Limites et précautions<textarea name="limites" rows="3">${esc(x.limites)}</textarea></label>
      <label>Popularité éditoriale (0 à 100)<input class="search" type="number" min="0" max="100" name="pop" value="${esc(x.pop ?? 50)}"></label>`}
      <label class="adm-check adm-wide"><input type="checkbox" name="valide" ${d.valide ? 'checked' : ''}> J'ai relu ce contenu et vérifié les informations sur les outils (fonctionnalités, prix, abonnements).</label>
      <p class="hint adm-wide" id="edMsg" role="status"></p>
      <div class="adm-actions adm-wide">
        <button class="btn" type="submit" name="act" value="save">Enregistrer le brouillon</button>
        <button class="btn holo" type="submit" name="act" value="publish" id="pubBtn" ${d.valide ? '' : 'disabled'}>Valider et publier</button>
      </div>
    </form>
    <div id="edPreview" class="ac-tip" hidden></div>
  </div>`;
  $('#drawer').hidden = false; document.body.style.overflow = 'hidden'; $('.d-close').focus();
}
function readForm(d){
  const f = new FormData($('#edForm')), g = k => String(f.get(k) || '').trim();
  const lines = k => g(k).split('\n').map(s => s.trim()).filter(Boolean);
  const paras = k => g(k).split(/\n\s*\n/).map(s => s.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
  const x = {...d.data, titre: g('titre'), resume: g('resume'), cat: g('cat'), niveau: g('niveau'), date: g('date') || today()};
  x.id = d.remplace ? d.data.id : g("ident") ? slug(g("ident")) : uniqueId(x.titre, d.data.id);
  if (d.kind === 'guide') Object.assign(x, {intro: g('intro'), sections: textToSections(g('sections')), aRetenir: lines('aRetenir'), astuces: g('astuces').split(',').map(s => s.trim()).filter(Boolean)});
  else Object.assign(x, {explication: paras('explication'), etapes: lines('etapes'), exemple: g('exemple'), prompt: g('prompt') || null, outils: g('outils').split(',').map(s => s.trim()).filter(Boolean), acces: g('acces'), limites: g('limites'), pop: Math.min(100, Math.max(0, parseInt(g('pop'), 10) || 50))});
  return {x, valide: !!f.get('valide')};
}
function missing(d, x){
  const need = d.kind === 'guide' ? ['titre', 'resume', 'intro'] : ['titre', 'resume', 'exemple', 'limites', 'acces'];
  const m = need.filter(k => !x[k]);
  if (d.kind === 'guide' && !x.sections.length) m.push('sections');
  if (d.kind !== 'guide' && !x.explication.length) m.push('explication');
  if (d.kind !== 'guide' && !x.etapes.length) m.push('étapes');
  if (!d.remplace && usedIds().has(x.id) && x.id !== d.data.id) m.push('identifiant déjà utilisé');
  return m;
}

/* ================= Publication ================= */
async function pushWork(next, message){
  next.maj = today();
  if (st?.publish && token && EP) {
    try { const r = await api('/publish', {academy: next, message}); work = next; toast('Publié. Le site se met à jour d\'ici une à deux minutes.'); return {ok: true, commit: r.commit}; }
    catch (e) { toast(e.message); return {ok: false, error: e.message}; }
  }
  manualPublish(next);
  return {ok: false, manual: true};
}
function manualPublish(next){
  const text = JSON.stringify(next, null, 2) + '\n';
  $('#drawerPanel').innerHTML = `<div class="d-body adm-editor">
    <button class="d-close" data-close aria-label="Fermer"><svg><use href="#i-close"/></svg></button>
    <h2 id="dTitle">Dernière étape : mettre en ligne sur GitHub</h2>
    <p>La publication directe n'est pas activée. Mets le fichier à jour toi-même, en trois gestes :</p>
    <ol class="ac-steps"><li>Copie le contenu ci-dessous.</li><li>Ouvre le fichier sur GitHub (connecte-toi si besoin), sélectionne tout son contenu et remplace-le par ce que tu as copié.</li><li>Clique sur « Commit changes ». Le site se met à jour en une à deux minutes.</li></ol>
    <textarea class="adm-json" readonly rows="10" aria-label="Contenu de data/academy.json">${esc(text)}</textarea>
    <div class="adm-actions"><button class="btn holo" data-copy-json>Copier le contenu</button><a class="btn" href="https://github.com/${REPO}/edit/main/data/academy.json" target="_blank" rel="noopener">Ouvrir le fichier sur GitHub</a><button class="btn" data-dl-json>Télécharger le fichier</button></div>
    <p class="hint">Une fois le fichier enregistré sur GitHub, clique sur « C'est en ligne » dans la liste des brouillons pour le retirer.</p>
  </div>`;
  $('#drawerPanel').dataset.json = text;
  $('#drawer').hidden = false; document.body.style.overflow = 'hidden';
}
async function publishDraft(d){
  await loadWork();
  const next = JSON.parse(JSON.stringify(work)), list = d.kind === 'guide' ? next.guides : next.tips;
  const item = {...d.data, statut: 'publie', maj: today(), source: d.gen ? {type: 'ia', fournisseur: d.gen.provider, modele: d.gen.model} : {type: 'manuel'}, valide_le: new Date().toISOString()};
  const i = list.findIndex(x => x.id === item.id); if (i >= 0) list[i] = item; else list.push(item);
  next.masques = (next.masques || []).filter(id => id !== item.id);
  const r = await pushWork(next, `Academy : publie « ${item.titre.slice(0, 70)} »`);
  if (r.ok) { drafts = drafts.filter(x => x.uid !== d.uid); closeDrawer(); }
  else if (r.manual) d.statut = 'attente';
  saveDrafts(); renderDrafts(); renderPublished();
}

/* ================= Contenus publiés ================= */
function renderPublished(){
  const q = norm($('#pubQ').value), masked = new Set(work.masques || []);
  const items = [...allTips().map(t => ({...t, _k: 'tip'})), ...allGuides().map(g => ({...g, _k: 'guide'}))]
    .filter(x => !q || norm(x.titre + ' ' + x.id).includes(q)).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  $('#published').innerHTML = `<p class="hint">${items.length} contenus</p><div class="adm-list">${items.map(x => `<article class="adm-item ${masked.has(x.id) ? 'masked' : ''}">
    <div><div class="adm-item-meta"><span class="adm-badge ${masked.has(x.id) ? 'wait' : 'ok'}">${masked.has(x.id) ? 'Masqué' : x.date > today() ? 'Programmé' : 'En ligne'}</span><span>${x._k === 'guide' ? 'Guide' : 'Astuce'}</span><span>${esc(CAT[x.cat]?.nom || '')}</span><span>${esc(x.date)}</span><span>${x._remote ? (x.source?.type === 'ia' ? `IA : ${esc(x.source.fournisseur)}` : 'Admin') : 'Contenu de base'}</span></div>
      <h3><a href="./#academy/${x._k}/${esc(x.id)}" target="_blank" rel="noopener">${esc(x.titre)}</a></h3></div>
    <div class="adm-actions">
      <button class="btn small" data-modify="${x._k}:${esc(x.id)}">Modifier</button>
      <button class="btn small" data-mask="${esc(x.id)}">${masked.has(x.id) ? 'Réafficher' : 'Masquer'}</button>
      ${x._remote && !x._base ? `<button class="btn small ghost" data-remove="${x._k}:${esc(x.id)}">Supprimer</button>` : ''}
    </div></article>`).join('')}</div>`;
  const tips = allTips().filter(t => !masked.has(t.id) && t.date <= today()).sort((a, b) => a.titre.localeCompare(b.titre));
  $('#dayTip').innerHTML = `<option value="">Choix automatique</option>` + tips.map(t => `<option value="${esc(t.id)}">${esc(t.titre)}</option>`).join('');
  const dd = $('#dayDate'); if (!dd.value) dd.value = today();
  $('#dayTip').value = work.tipDuJour?.[dd.value] || '';
  const auto = A.tipDuJour();
  const forced = Object.entries(work.tipDuJour || {}).filter(([d]) => d >= today()).sort();
  $('#dayInfo').textContent = `Aujourd'hui, choix automatique : « ${auto?.titre || '—'} ».${forced.length ? ` Dates imposées à venir : ${forced.map(([d, id]) => `${d} (${allTips().find(t => t.id === id)?.titre || id})`).join(' ; ')}.` : ''} Seules les astuces déjà publiées peuvent être mises en avant.`;
}

/* ================= Événements ================= */
const closeDrawer = () => { $('#drawer').hidden = true; document.body.style.overflow = ''; };
document.addEventListener('click', async e => {
  const t = e.target.closest('button,[data-close]'); if (!t) return;
  const d = t.dataset;
  if ('close' in d) { closeDrawer(); return; }
  if (d.genProv) { gen.provider = d.genProv; renderConn(); return; }
  if (d.genKind) { gen.kind = d.genKind; document.querySelectorAll('[data-gen-kind]').forEach(b => b.setAttribute('aria-pressed', b === t)); $('#countSet').hidden = gen.kind === 'guide'; return; }
  if (d.genCount) { gen.count = +d.genCount; document.querySelectorAll('[data-gen-count]').forEach(b => b.setAttribute('aria-pressed', b === t)); return; }
  if (d.new) { const dr = {uid: crypto.randomUUID?.() || String(Date.now()), kind: d.new, data: d.new === 'guide' ? blankGuide() : blankTip(), gen: null, cree: new Date().toISOString(), modifie: new Date().toISOString(), valide: false}; drafts.unshift(dr); saveDrafts(); renderDrafts(); openEditor(dr); return; }
  if (d.edit) { const dr = drafts.find(x => x.uid === d.edit); if (dr) openEditor(dr); return; }
  if (d.del) { if (confirm('Supprimer ce brouillon ? Cette action est définitive.')) { drafts = drafts.filter(x => x.uid !== d.del); saveDrafts(); renderDrafts(); } return; }
  if (d.done) { drafts = drafts.filter(x => x.uid !== d.done); saveDrafts(); await loadWork(); renderDrafts(); renderPublished(); toast('Brouillon retiré.'); return; }
  if (d.regen) {
    const dr = drafts.find(x => x.uid === d.regen); if (!dr || !canGen()) return;
    t.disabled = true; t.textContent = 'Régénération…';
    try { const r = await api('/generate', {...dr.gen.params, count: 1, avoid: [], aujourdhui: today()}); const it = r.items[0]; dr.data = {...it, id: dr.data.id, date: dr.data.date, ...(dr.kind === 'guide' ? {astuces: dr.data.astuces || []} : {})}; dr.gen = {...dr.gen, provider: r.provider, model: r.model, date: new Date().toISOString()}; dr.valide = false; dr.modifie = new Date().toISOString(); saveDrafts(); toast('Nouvelle version générée.'); }
    catch (err) { toast(err.message); }
    renderDrafts(); return;
  }
  if (d.tab) {
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b === t));
    const dr = drafts.find(x => x.uid === $('#edForm').dataset.uid), prev = $('#edPreview');
    if (d.tab === 'preview') { const {x} = readForm(dr); prev.innerHTML = `<div class="ac-tip-meta"><span class="ac-cat">${esc(CAT[x.cat]?.nom || '')}</span><span class="ac-time">${esc(NIV[x.niveau]?.nom || '')}</span><span class="ac-time">${A.minutes(x)} min</span></div><h2>${esc(x.titre)}</h2>${dr.kind === 'guide' ? A.guideBody(x) : A.tipBody(x)}`; }
    $('#edForm').hidden = d.tab === 'preview'; prev.hidden = d.tab !== 'preview'; return;
  }
  if (d.mask) {
    await loadWork(); const next = JSON.parse(JSON.stringify(work)), m = new Set(next.masques || []);
    const hide = !m.has(d.mask); if (!confirm(hide ? 'Masquer ce contenu du site ?' : 'Réafficher ce contenu sur le site ?')) return;
    hide ? m.add(d.mask) : m.delete(d.mask); next.masques = [...m];
    await pushWork(next, `Academy : ${hide ? 'masque' : 'réaffiche'} ${d.mask}`); renderPublished(); return;
  }
  if (d.remove) {
    const [k, id] = d.remove.split(':'); if (!confirm('Supprimer définitivement ce contenu publié ?')) return;
    await loadWork(); const next = JSON.parse(JSON.stringify(work));
    next[k === 'guide' ? 'guides' : 'tips'] = next[k === 'guide' ? 'guides' : 'tips'].filter(x => x.id !== id);
    for (const [day, v] of Object.entries(next.tipDuJour || {})) if (v === id) delete next.tipDuJour[day];
    await pushWork(next, `Academy : supprime ${id}`); renderPublished(); return;
  }
  if (d.modify) {
    const [k, id] = d.modify.split(':'), src = (k === 'guide' ? allGuides() : allTips()).find(x => x.id === id); if (!src) return;
    const data = JSON.parse(JSON.stringify(src)); for (const key of ['_base', '_remote', '_k', 'statut', 'source', 'valide_le']) delete data[key];
    const dr = {uid: crypto.randomUUID?.() || String(Date.now()), kind: k, data, gen: null, remplace: true, cree: new Date().toISOString(), modifie: new Date().toISOString(), valide: false};
    drafts.unshift(dr); saveDrafts(); renderDrafts(); openEditor(dr); return;
  }
  if (t.id === 'dayBtn') {
    const day = $('#dayDate').value, id = $('#dayTip').value; if (!day) return;
    await loadWork(); const next = JSON.parse(JSON.stringify(work)); next.tipDuJour = next.tipDuJour || {};
    if (id) next.tipDuJour[day] = id; else delete next.tipDuJour[day];
    for (const k of Object.keys(next.tipDuJour)) if (k < today()) delete next.tipDuJour[k];
    await pushWork(next, `Academy : astuce du jour du ${day}`); renderPublished(); return;
  }
  if ('copyJson' in d) { navigator.clipboard?.writeText($('#drawerPanel').dataset.json).then(() => toast('Contenu copié.'), () => toast('Copie impossible : sélectionne le texte à la main.')); return; }
  if ('dlJson' in d) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([$('#drawerPanel').dataset.json], {type: 'application/json'})); a.download = 'academy.json'; a.click(); return; }
});
document.addEventListener('submit', async e => {
  if (e.target.id === 'tokenForm') { e.preventDefault(); token = $('#token').value.trim(); token ? sessionStorage.setItem('ainc-admin-token', token) : sessionStorage.removeItem('ainc-admin-token'); $('#token').value = ''; toast(token ? 'Code enregistré pour cette session.' : 'Code effacé.'); renderConn(); renderDrafts(); return; }
  if (e.target.id !== 'edForm') return;
  e.preventDefault();
  const dr = drafts.find(x => x.uid === e.target.dataset.uid); if (!dr) return;
  const {x, valide} = readForm(dr), act = e.submitter?.value;
  dr.data = x; dr.valide = valide; dr.modifie = new Date().toISOString(); saveDrafts(); renderDrafts();
  if (act === 'save') { $('#edMsg').textContent = 'Brouillon enregistré dans ce navigateur.'; return; }
  const m = missing(dr, x);
  if (m.length) { $('#edMsg').textContent = `À compléter avant publication : ${m.join(', ')}.`; return; }
  if (!valide) { $('#edMsg').textContent = 'Coche la case de validation pour publier.'; return; }
  $('#edMsg').textContent = 'Publication…'; await publishDraft(dr);
});
document.addEventListener('change', e => {
  if (e.target.name === 'valide') { const b = $('#pubBtn'); if (b) b.disabled = !e.target.checked; }
  if (e.target.id === 'dayDate') $('#dayTip').value = work.tipDuJour?.[e.target.value] || '';
});
document.addEventListener('input', e => { if (e.target.id === 'pubQ') renderPublished(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#drawer').hidden) closeDrawer(); });

/* ================= Démarrage ================= */
$('#genCat').innerHTML = `<option value="">Au choix de l'IA</option>` + CATS.map(c => `<option value="${c.id}">${esc(c.nom)}</option>`).join('');
$('#genNiv').innerHTML = `<option value="">Au choix de l'IA</option>` + NIVS.map(n => `<option value="${n.id}">${esc(n.nom)}</option>`).join('');
renderDrafts();
loadWork().then(renderPublished);
loadStatus();
})();
