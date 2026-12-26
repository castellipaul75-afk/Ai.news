/* AI News Center — assistant IA flottant.
   Deux moteurs :
   1. le guide intégré (toujours disponible, gratuit, hors ligne) : glossaire, chronologie, formation, articles, aide du site ;
   2. une vraie IA si js/config.js indique un relais (aiEndpoint). En cas de souci, le guide prend le relais.
   Il ne répond qu'aux questions sur l'IA et sur le site. */
(() => {
'use strict';
if (window.AINC_ASSIST) return;
const ME = document.currentScript?.src || location.href;
const ROOT = new URL('../', ME).href;                     // racine du site (…/Ai.news/)
const IN_APP = () => !!window.AINC;                         // sommes-nous dans l'appli (index.html) ?
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ');
const cfg = () => window.AINC_CONFIG || {};

/* ---------- chargement des données si la page ne les a pas ---------- */
function need(src){ return new Promise(res => { const s = document.createElement('script'); s.src = ROOT + src; s.onload = s.onerror = res; document.head.appendChild(s); }); }
let ready = null;
function loadData(){
  if (ready) return ready;
  const jobs = [];
  if (!window.AINC_CONFIG) jobs.push(need('js/config.js'));
  if (!window.AINC_GLOSSAIRE) jobs.push(need('js/data/glossaire.js'));
  if (!window.AINC_HISTOIRE) jobs.push(need('js/data/histoire.js'));
  if (!window.AINC_FORMATION) jobs.push(need('js/data/formation.js'));
  if (!window.AINC_ACTEURS) jobs.push(need('js/data/acteurs.js'));
  return ready = Promise.all(jobs);
}
const G = () => window.AINC_GLOSSAIRE || [];
const H = () => window.AINC_HISTOIRE || [];
const A = () => window.AINC_ACTEURS || [];
const MODS = () => (window.AINC_FORMATION?.niveaux || []).flatMap(n => n.modules.map(m => Object.assign({niv: n}, m)));
function stories(){
  if (IN_APP()) return window.AINC.stories();
  try { return JSON.parse(localStorage.getItem('ainc3-items')) || []; } catch { return []; }
}
const MOIS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const fmtDate = d => { const [y, m, j] = String(d).split('-'); return !m ? y : !j ? `${MOIS[+m - 1]} ${y}` : `${+j === 1 ? '1er' : +j} ${MOIS[+m - 1]} ${y}`; };

/* ---------- liens vers le site ---------- */
function href(kind, id){
  const h = kind === 'article' ? `#a/${id}` : kind === 'histoire' ? `#histoire/${id}` : kind === 'module' ? `#formation/${id}` : kind === 'astuce' ? `#academy/tip/${id}` : kind === 'vue' ? `#${id}` : '';
  return IN_APP() ? h : ROOT + h;
}
function go(kind, id){
  if (kind === 'terme') { define(id); return; }
  if (kind === 'apropos') { location.href = ROOT + 'apropos.html'; return; }
  if (kind === 'hebdo-page') { location.href = ROOT + 'hebdo/'; return; }
  if (IN_APP() && kind === 'article') { window.AINC.openStory(id); if (mobile()) close(); return; }
  const h = href(kind, id);
  if (IN_APP()) { if (location.hash === h) window.AINC.render(); else location.hash = h; if (mobile()) close(); }
  else location.href = h;
}
const mobile = () => matchMedia('(max-width:860px)').matches;

/* ================= Le guide intégré ================= */
const STOP = new Set('le la les un une des du de d l et ou en au aux a sur pour par avec dans que qui quoi quel quelle quels quelles ce ces cet cette c est sont etait mon ma mes ton ta tes son sa ses je j tu il elle on nous vous ils elles me m te t se s ne n pas plus moins tout tous toute toutes y as ai avez avait fait faire faisait peux peut pourrais pourriez veux voudrais aimerais dire dis donne donner montre montrer moi toi explique expliquer expliques comment pourquoi quand combien ou entendu parler parle parles une fois truc chose choses genre sorte mot terme definition definir signifie veut ca cela ceci bien tres vraiment simplement simple stp svp merci bonjour salut hello coucou the of and to is what who how ia ai intelligence artificielle'.split(' '));
const AI_RE = /\b(ia|ai|i\.a|intelligence artificielle|artificial intelligence|chat ?gpt|gpt|openai|llms?|slm|gemini|gemma|claude|opus|sonnet|haiku|fable|anthropic|mistral|mixtral|le chat|copilot|llama|meta ai|deepseek|grok|xai|qwen|kimi|glm|minimax|midjourney|dall.?e|imagen|stable diffusion|flux|sora|veo|kling|runway|pika|luma|suno|udio|elevenlabs|whisper|perplexity|cursor|windsurf|lovable|replit|codex|notebooklm|apple intelligence|o[134]\b|prompt|token|chat ?bot|agent|agentique|agentic|modele|model|algorithme|neurone|neuronal|reseau de neurones|machine learning|apprentissage|deep learning|donnees d entrainement|entrainement|inference|parametres|fine.?tun|lora|quantif|embedding|vectoriel|robot|humanoide|robotaxi|waymo|automatis|generati|deepfake|nvidia|gpu|tpu|h100|blackwell|puce|data ?cent|transformer|turing|alphago|alphafold|deepmind|rag|mcp|api|benchmark|hallucin|ai act|alignement|agi|asi|superintelligence|singularite|alexa|siri|watson|hugging ?face|ollama|lm studio|n8n|zapier|vision par ordinateur|reconnaissance (faciale|vocale|d images)|assistant (vocal|ia|virtuel))/;
const NEWS_RE = /(nouveaut|nouvelle|nouveau|sorti|sortie|annonc|lance|quoi de neuf|derni|recent|actu|par rapport|difference|differen|compar|\bvs\b|versus|mieux que|meilleur|version|mise a jour|update|prix|tarif|combien coute|disponible|benchmark|performances?|capacites|que vaut|avis sur)/;
const SYN = {video:['video','videos','film','sora','veo'], image:['image','images','dessin','photo','illustration','midjourney','dall','diffusion'], voix:['voix','audio','parler','son','musique','chanson','vocal'], code:['code','coder','programmer','programmation','developpeur','logiciel','copilot'], echecs:['echecs','deep blue','jeu'], go:['go','alphago'], texte:['texte','ecrire','redaction','rediger','chatbot'], loi:['loi','regulation','ai act','reglement','juridique'], recherche:['science','biologie','proteine','alphafold','medecine'], chat:['discuter','discussion','conversation','chatbot','chat','bard','assistant']};
function keywords(text){
  const w = norm(text).replace(/[^a-z0-9 .-]/g, ' ').split(/\s+/).filter(x => x.length > 1 && !STOP.has(x));
  const out = new Set(w);
  for (const x of w) for (const list of Object.values(SYN)) if (list.some(s => s.startsWith(x) || x.startsWith(s))) list.forEach(s => out.add(s));
  return [...out];
}
function score(hay, keys){
  const h = ' ' + norm(hay) + ' ';
  let s = 0;
  for (const k of keys) {
    if (k.length < 3 && !/\d/.test(k)) { if (h.includes(' ' + k + ' ')) s += 1; continue; }
    if (h.includes(' ' + k)) s += k.length > 5 ? 2 : 1.5;
    else if (k.length > 4 && h.includes(k.slice(0, -1))) s += 1;
  }
  return s;
}
function findTerm(q){
  const n = ' ' + norm(q).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ') + ' ';
  let hit = null, len = 0;
  for (const g of G()) for (const a of [g.terme.replace(/\s*\(.*\)/, ''), g.id, ...(g.alias || [])]) {
    const na = norm(a).replace(/[^a-z0-9 ]/g, ' ').trim();
    if (na.length < 2) continue;
    if (n.includes(' ' + na + ' ') || n.includes(' ' + na + 's ')) { if (na.length > len) { hit = g; len = na.length; } }
  }
  return hit;
}
function search(q, max = 5){
  const keys = keywords(q); if (!keys.length) return [];
  const yr = (q.match(/\b(19[4-9]\d|20[0-3]\d)\b/) || [])[1];
  const res = [];
  for (const e of H()) { let s = score(`${e.titre} ${e.texte}`, keys) * 1.2 + (yr && e.date.startsWith(yr) ? 4 : 0) + (e.cle ? .3 : 0); if (s >= 1.5) res.push({kind:'histoire', id:e.id, titre:e.titre, sous:fmtDate(e.date), s}); }
  for (const g of G()) { const s = score(`${g.terme} ${(g.alias || []).join(' ')}`, keys) * 1.6 + score(g.def, keys) * .4; if (s >= 1.5) res.push({kind:'terme', id:g.id, titre:g.terme, sous:'Glossaire', s}); }
  for (const m of MODS()) { const s = score(`${m.titre} ${m.lecons.map(l => l.titre).join(' ')}`, keys) * 1.3 + score(m.lecons.map(l => l.texte.join(' ')).join(' '), keys) * .25; if (s >= 1.8) res.push({kind:'module', id:m.id, titre:m.titre, sous:`Formation · ${m.niv.nom}`, s}); }
  for (const t of (window.AINC_ACADEMY?.tips?.() || [])) { const s = score(`${t.titre} ${(t.outils || []).join(' ')}`, keys) * 1.4 + score(`${t.resume} ${(t.etapes || []).join(' ')}`, keys) * .45; if (s >= 1.8) res.push({kind:'astuce', id:t.id, titre:t.titre, sous:'Academy · AI Tip', s}); }
  for (const a of stories().slice(0, 160)) { const s = score(a.title, keys) * 1.3 + score((a.text || '').slice(0, 400), keys) * .35; if (s >= 2) res.push({kind:'article', id:a.id, titre:a.title, sous:`Actu · ${a.source}`, s}); }
  res.sort((a, b) => b.s - a.s);
  // un peu de variété : pas plus de 2 résultats du même genre en tête
  const out = [], count = {};
  for (const r of res) { if ((count[r.kind] || 0) >= 2 && out.length < max - 1) continue; count[r.kind] = (count[r.kind] || 0) + 1; out.push(r); if (out.length >= max) break; }
  return out;
}

const HELP = [
  {re:/install|telecharg|ecran d accueil|appli(cation)? (mobile|telephone|pc)/, t:"Pour installer AI News Center comme une application : sur ordinateur, utilise le bouton « Installer l'application » dans le menu de gauche (Chrome ou Edge). Sur téléphone, ouvre le menu du navigateur et choisis « Installer l'application » ou « Sur l'écran d'accueil ».", btn:[]},
  {re:/favori|enregistr|garder|sauvegard/, t:"Touche l'étoile d'un article pour le garder dans tes Favoris. Ils restent sur ton appareil, même quand l'article sort de l'actualité.", btn:[['vue','favoris','Ouvrir mes favoris']]},
  {re:/mode|humeur|motivation|presse|press[eé]|tranquille|personnalis/, t:"L'onglet Mode adapte le site à ton humeur (Pressé, Focus pro, Curieux, Tranquille, Expert). Tu peux aussi écrire ce que tu veux voir, par exemple « surtout Mistral et les outils pour coder ».", btn:[['vue','mode','Changer de mode']]},
  {re:/hebdo|semaine|newsletter/, t:"Le Récap hebdo résume chaque semaine les sujets IA qui ont compté, avec un court texte par sujet.", btn:[['vue','hebdo','Voir le récap hebdo']]},
  {re:/filtr|trier|classer|important|majeur|theme/, t:"Dans Le fil, tu peux filtrer l'actualité par thème, par type (annonce officielle, analyse, guide), par importance (Majeur, Important, À suivre) et chercher un mot.", btn:[['vue','fil','Ouvrir Le fil']]},
  {re:/resume|recap express|fidele|abrege|source/, t:"Les récaps express reprennent mot pour mot les premières phrases de chaque article : rien n'est inventé ni reformulé. Le lien vers la source est toujours là.", btn:[['vue','recap','Voir le récap express']]},
  {re:/apprendre|debut|debutant|commencer|formation|niveau|cours|lecon|quiz|xp|progress|m entrainer|monter en competence|maitriser/, t:"L'onglet Formation te guide pas à pas : choisis ton niveau (Explorateur, Apprenti, Praticien, Architecte ou Expert), suis de petites leçons de quelques minutes, gagne de l'XP et valide chaque module avec un quiz. Pas sûr de ton niveau ? Un test de 6 questions te conseille.", btn:[['vue','formation','Ouvrir la formation'],['vue','formation/test','Faire le test de niveau']]},
  {re:/\bacademy\b|ai tips|ai guides|ou (trouver|sont) (des |les )?(astuces|guides)|c est quoi (les )?(astuces|guides)/, t:"L'Academy rassemble plus de 50 astuces IA concrètes (prompts, automatisation, no-code, business, productivité, analyse…) et des guides pas à pas. Chaque astuce explique comment faire, pourquoi ça marche et ses limites, avec un prompt à copier. Une astuce est mise en avant chaque jour.", btn:[['vue','academy','Ouvrir l’Academy'],['vue','academy/tips','Toutes les astuces']]},
  {re:/chronolog|histoire|historique|calendrier|frise|evolution|depuis le debut|origine/, t:"La Chronologie retrace l'histoire de l'IA depuis 1943 : tu peux chercher par année, par période (« 1950-1970 »), par nom ou filtrer par thème et par type.", btn:[['vue','histoire','Ouvrir la chronologie']]},
  {re:/a propos|qui (a fait|es tu|est derriere)|comment (ca|tu) marche|fonctionne le site/, t:"AI News Center rassemble l'actualité IA d'une quinzaine de sources, la classe par thème et par importance, et propose une formation et une chronologie. Je suis son assistant : je réponds aux questions sur l'IA et sur le site.", btn:[['apropos','','Comment fonctionne le site']]},
];

function intro(){
  const n = window.AINC_LEARN?.niveau?.();
  return `Bonjour ! Je suis l'assistant d'AI News Center. Pose-moi une question sur l'IA ou sur le site : un mot à définir, un point d'article à éclaircir, une IA dont tu as entendu parler… Je te guide vers le bon endroit.${n ? ` (Ton niveau en formation : ${n.icone} ${n.nom}.)` : ''}`;
}

function sentences(t){ return String(t || '').split(/(?<=[.!?…])\s+(?=[A-ZÀ-ÖØ-Þ«"“(0-9])/).map(s => s.trim()).filter(s => s.length > 25); }
function termsIn(text, max = 4){
  const n = ' ' + norm(text).replace(/[^a-z0-9 ]/g, ' ') + ' ', out = [];
  for (const g of G()) {
    if (['ia', 'ml', 'donnees', 'modele'].includes(g.id)) continue;
    if ([g.terme.replace(/\s*\(.*\)/, ''), ...(g.alias || [])].some(a => { const na = norm(a).replace(/[^a-z0-9 ]/g, ' ').trim(); return na.length > 2 && n.includes(' ' + na + ' '); })) out.push(g);
    if (out.length >= max) break;
  }
  return out;
}
function defCard(g){
  const m = MODS().find(x => x.id === g.module);
  return {text: `**${g.terme}** : ${g.def}`, btn: m ? [['module', m.id, `Apprendre : ${m.titre}`]] : []};
}

function findActeur(q){
  const n = ' ' + norm(q).replace(/[^a-z0-9 .]/g, ' ').replace(/\s+/g, ' ') + ' ';
  let hit = null, len = 0;
  for (const a of A()) for (const al of [a.id, ...a.alias]) {
    const na = norm(al).replace(/[^a-z0-9 .]/g, ' ').trim();
    if (na.length > 1 && (n.includes(' ' + na + ' ') || n.includes(' ' + na + '.')) && na.length > len) { hit = a; len = na.length; }
  }
  return hit;
}
function findActeurs(q){
  const n = ' ' + norm(q).replace(/[^a-z0-9 .]/g, ' ').replace(/\s+/g, ' ') + ' ', out = [];
  for (const a of A()) {
    let at = -1, al = '';
    for (const x of [a.id, ...a.alias]) { const na = norm(x).replace(/[^a-z0-9 .]/g, ' ').trim(); const i = na.length > 1 ? Math.max(n.indexOf(' ' + na + ' '), n.indexOf(' ' + na + '.')) : -1; if (i >= 0 && na.length > al.length) { at = i; al = na; } }
    if (at >= 0) out.push({a, at, al});
  }
  return out.sort((x, y) => x.at - y.at);
}
let vocabCache = null, vocabN = -1;
function vocab(){                       // noms propres et versions vus dans les titres de l'actu IA
  const list = stories();
  if (vocabCache && vocabN === list.length) return vocabCache;
  vocabCache = new Set(); vocabN = list.length;
  for (const s of list) for (const w of String(s.title).split(/[\s,;:!?«»"()’']+/)) if (w.length > 2 && (/^[A-Z]/.test(w) || /\d/.test(w)) && /[a-z]/i.test(w)) vocabCache.add(norm(w).replace(/[^a-z0-9.-]/g, ''));
  ['le','la','les','un','une','des','the','and','for','how','why','what','new','avec','pour','dans','sur','comment','pourquoi'].forEach(w => vocabCache.delete(w));
  return vocabCache;
}
function subjectOf(q, act){
  const STOPW = /^(de|du|des|le|la|les|l|au|aux|et|ou|en|un|une|par|sur|avec|depuis|version|versions|modele|model|nouveau|nouvelle|le|chez|entre)$/i;
  const toks = q.replace(/[?!«»"()]/g, ' ').split(/\s+/).map(t => t.replace(/^[ldLD][’']/, '')).filter(Boolean);
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (!/\d/.test(t) || /^(19|20)\d\d$/.test(t)) continue;
    const prev = toks[i - 1];
    if (/^\d+([.,]\d+)*$/.test(t)) { if (prev && !STOPW.test(norm(prev))) return `${prev} ${t.replace(',', '.')}`; continue; }
    return prev && /^[A-ZÀ-Þ]/.test(prev) && !STOPW.test(norm(prev)) ? `${prev} ${t}` : t;   // « Kimi K2 », « GPT-5 »
  }
  if (act) { const f = findActeurs(q)[0]; return f ? f.al : act.nom.replace(/\s*\(.*\)/, ''); }
  return keywords(q).filter(k => !/^\d/.test(k)).slice(0, 3).join(' ');
}
function news(q, act, max = 4){
  const keys = keywords(q).filter(k => k.length > 2 || /\d/.test(k));
  const named = norm(subjectOf(q, act)).split(/\s+/).filter(w => w.length > 1 && !/^[\d.]+$/.test(w));
  const acts = findActeurs(q).map(x => x.al);
  // priorité au nom exact demandé (« opus »), sinon les IA citées, sinon les mots de la question
  const must = named.length && named.some(w => stories().some(s => norm(s.title + ' ' + String(s.text || '').slice(0, 700)).includes(w))) ? named : acts.length ? acts : act ? [act.id, ...act.alias].map(x => norm(x)) : keys.filter(k => !/^\d/.test(k));
  const vers = (q.match(/\d+(?:[.,]\d+)+|\b\d+\b/g) || []).map(v => v.replace(',', '.'));
  const out = [];
  for (const s of stories()) {
    const hay = ' ' + norm(`${s.title} ${String(s.text || '').slice(0, 700)}`) + ' ';
    if (!must.some(k => k.length > 1 && hay.includes(k.length < 4 ? ' ' + k + ' ' : k))) continue;
    const exact = norm(subjectOf(q, act)), t = ' ' + norm(s.title) + ' ';
    let sc = score(`${s.title} ${String(s.text || '').slice(0, 700)}`, keys) + (vers.some(v => hay.includes(v)) ? 3 : 0) + ({majeur: 1.5, important: .8}[s.level] || 0)
      + (exact.length > 2 && hay.includes(exact) ? 6 : 0) + (must.some(k => t.includes(k)) ? 3 : 0);
    sc += Math.max(0, 2 - (Date.now() - (s.date || 0)) / 864e5 / 3);    // plus récent = mieux
    out.push({s, sc});
  }
  return out.sort((a, b) => b.sc - a.sc).slice(0, max).map(x => x.s);
}
function isAI(n){
  if (AI_RE.test(n) || findActeur(n) || findTerm(n)) return true;
  const v = vocab();
  return keywords(n).some(k => k.length > 2 && v.has(k));
}
const gnews = q => `https://news.google.com/search?q=${encodeURIComponent(q)}&hl=fr&gl=FR&ceid=FR:fr`;
function agoTxt(t){ const d = Math.round((Date.now() - t) / 864e5); return !t ? '' : d < 1 ? "aujourd'hui" : d === 1 ? 'hier' : `il y a ${d} jours`; }

/* Réponse « actualité / produit » : fiche de l'IA + articles récents du site, sans rien inventer. */
function newsAnswer(q, act){
  const subj = subjectOf(q, act), arts = news(q, act);
  const vers = /\d/.test(subj);
  const all = findActeurs(q).map(x => x.a).filter((x, i, arr) => arr.indexOf(x) === i).slice(0, 2);
  const fiches = all.length ? all : act ? [act] : [];
  let text = fiches.map(a => `**${a.nom}** : ${a.def}`).join('\n\n') + (fiches.length ? '\n\n' : '');
  if (fiches.length > 1) text += "Pour choisir entre plusieurs IA, le plus fiable reste de les tester sur tes propres demandes (voir le module « Choisir le bon outil »).\n\n";
  if (arts.length) {
    text += `Dans l'actualité récente du site${vers ? ` sur **${subj}**` : ''} :`;
    // les phrases des articles qui parlent vraiment du sujet, citées mot pour mot
    const ns = norm(subj), words = ns.split(/\s+/).filter(w => w.length > 1);
    const quotes = [];
    for (const a of arts.slice(0, 3)) {
      const ss = sentences(a.text), hit = ss.find(x => norm(x).includes(ns)) || ss.find(x => words.every(w => norm(x).includes(w))) || (quotes.length ? null : ss[0]);
      if (hit && quotes.length < 2) quotes.push(`« ${hit.length > 280 ? hit.slice(0, 277) + '…' : hit} » (${a.source}, ${agoTxt(a.date)})`);
    }
    if (quotes.length) text += '\n\n' + quotes.join('\n\n');
  } else {
    text += `Je n'ai pas trouvé d'article sur **${subj}** dans l'actualité chargée sur le site (les derniers jours).${vers ? ' Si cette version vient de sortir ou n’est pas encore annoncée, la recherche ci-dessous te le dira.' : ''}`;
  }
  const btn = [['filq', subj, `Toute l'actu « ${subj} »`], ['lien', gnews(subj), 'Chercher sur Google Actualités']];
  if (act?.histoire) btn.push(['histoire', act.histoire, 'Dans la chronologie']);
  if (act?.module) { const m = MODS().find(x => x.id === act.module); if (m) btn.push(['module', m.id, `Apprendre : ${m.titre}`]); }
  return {
    text, btn,
    res: arts.map(s => ({kind: 'article', id: s.id, titre: s.title, sous: `${s.source} · ${agoTxt(s.date)}`})),
    note: cfg().aiEndpoint ? '' : 'Le guide intégré cite l’actualité sans la réécrire. Pour un comparatif rédigé, l’IA connectée peut être activée par le propriétaire du site.',
  };
}

/* Réponse du guide intégré : {text, btn:[[kind,id,label]], res:[résultats]} */
function guide(q, ctx){
  const n = norm(q).trim(), nn = ' ' + n.replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ') + ' ';
  if (!n) return {text: intro()};
  if (/^(bonjour|salut|hello|coucou|hey|bonsoir|yo)\b/.test(n) && n.split(' ').length <= 3) return {text: intro()};
  if (/^(merci|super|top|genial|parfait|ok|d accord|cool)\b/.test(n) && n.split(' ').length <= 4) return {text: "Avec plaisir ! N'hésite pas si tu as une autre question sur l'IA."};

  // 1. questions sur l'article, la leçon ou la date affichés
  if (ctx && ctx.texte) {
    const art = ctx.type === 'article', les = ctx.type === 'lecon' || ctx.type === 'module';
    const onThis = /\b(cet|cette|ce|l) ?(article|lecon|module|date|evenement|passage|point|sujet|texte)\b|^(resume|explique|pourquoi|c est important|points? cles?|mots? (difficiles?|compliques?)|plus simplement|un exemple|reformule)/.test(n);
    if (onThis || (n.split(' ').length <= 5 && /resum|expliqu|simpl|exemple|important|cles?|mots?/.test(n))) {
      const terms = termsIn(ctx.texte);
      if (/mots?|vocabulaire|termes?|difficile|complique|jargon/.test(n)) {
        return terms.length ? {text: `Les notions à connaître dans ${art ? 'cet article' : 'ce passage'} :\n\n${terms.map(g => `• **${g.terme}** : ${g.def}`).join('\n\n')}`} : {text: "Je ne vois pas de terme technique de mon glossaire dans ce passage. Sélectionne un mot précis dans le texte et je te l'explique."};
      }
      if (/resum|points? cles?|essentiel|en bref/.test(n)) {
        const s = sentences(ctx.texte).slice(0, 3);
        return {text: `${art ? `L'essentiel, repris mot pour mot de ${ctx.source || 'la source'} :` : 'L’essentiel :'}\n\n${s.map(x => `• ${x}`).join('\n')}${art ? '\n\nJe ne reformule pas les articles en mode guide, pour ne rien déformer.' : ''}`, btn: art && ctx.link ? [['lien', ctx.link, 'Lire l’article complet']] : []};
      }
      if (/important|pourquoi|enjeu|impact|ca change/.test(n) && art) {
        const lv = {majeur:'classé Majeur : il est repris par plusieurs sources ou vient d’un acteur central', important:'classé Important', suivre:'classé À suivre : un signal plus discret'}[ctx.level] || '';
        return {text: `Ce sujet est ${lv}.${ctx.cover > 1 ? ` ${ctx.cover} sources en parlent.` : ''}${terms.length ? `\n\nPour bien comprendre l'enjeu, voici les notions clés :\n\n${terms.slice(0, 3).map(g => `• **${g.terme}** : ${g.def}`).join('\n\n')}` : ''}`, btn: terms[0]?.module ? [['module', terms[0].module, 'Approfondir dans la formation']] : []};
      }
      // expliquer / plus simplement
      const s = sentences(ctx.texte);
      const head = les ? (ctx.texte.match(/En bref : (.*)$/) || [])[1] : s[0];
      return {text: `${head ? `L'idée principale : ${head}` : ''}${terms.length ? `\n\nLes mots qui comptent ici :\n\n${terms.slice(0, 3).map(g => `• **${g.terme}** : ${g.def}`).join('\n\n')}` : ''}\n\nUn point précis te bloque ? Sélectionne la phrase ou le mot dans le texte, ou écris-le moi.`, btn: les && ctx.id ? [['vue', `formation/${ctx.id}/quiz`, 'Tester avec le quiz']] : [], note: cfg().aiEndpoint ? '' : 'Pour des explications reformulées à ta façon, l’IA connectée peut être activée par le propriétaire du site.'};
    }
  }

  // 2. définition
  const defAsk = /(c est quoi|qu est ce que?|qu est ce qu|ca veut dire|que veut dire|que signifie|signification|definition|definis|defini|explique(z)?( moi)?|c est qui|qui est|kesako)/.test(n);
  const g = findTerm(n), act = findActeur(n);
  const newsAsk = NEWS_RE.test(n) || /[a-z]\s?-?\d+([.,]\d+)?\b/.test(n.replace(/\b(19|20)\d\d\b/g, ''));
  // 2 bis. une IA, un modèle, une entreprise, ou une question d'actualité
  if (act && (newsAsk || defAsk || n.split(' ').length <= 6) && !(g && defAsk && !newsAsk && norm(g.terme).length > 3 && n.includes(norm(g.terme).split(' ')[0]))) return newsAnswer(q, act);
  if (g && (defAsk || n.split(' ').length <= 4)) return defCard(g);
  if (newsAsk && isAI(n) && !HELP.some(h => h.re.test(n))) return newsAnswer(q, null);

  // 3. aide sur le site
  for (const h of HELP) if (h.re.test(n) && !(g && defAsk)) {
    const extra = /apprendre|debut|commencer/.test(n) && window.AINC_LEARN?.niveau?.() ? `\n\nTu es actuellement au grade ${window.AINC_LEARN.niveau().icone} ${window.AINC_LEARN.niveau().nom}.` : '';
    return {text: h.t + extra, btn: h.btn};
  }

  // 4. années : « que s'est-il passé en 2017 »
  const yr = (n.match(/\b(19[4-9]\d|20[0-3]\d)\b/) || [])[1];
  if (yr && !/article|actu/.test(n)) {
    const evs = H().filter(e => e.date.startsWith(yr));
    if (evs.length) return {text: `En ${yr}, dans l'histoire de l'IA :`, res: evs.slice(0, 5).map(e => ({kind:'histoire', id:e.id, titre:e.titre, sous:fmtDate(e.date)})), btn: evs.length > 5 ? [['histq', yr, `Les ${evs.length} dates de ${yr}`]] : []};
  }

  // 5. recherche dans tout le site
  const res = search(q);
  const aiish = isAI(n) || res.some(r => r.s >= 3);
  if (!aiish) return {text: "Je réponds uniquement aux questions sur l'intelligence artificielle et sur AI News Center. Si ta question concerne bien l'IA, ajoute le nom de l'outil, du modèle ou de l'entreprise. Exemples : « Quoi de neuf chez Claude ? », « C'est quoi un agent IA ? », « Une IA qui crée des vidéos ».", off: true};
  const generic = id => ['ia', 'genai'].includes(id);
  for (let k = res.length - 1; k >= 0; k--) if (res[k].kind === 'terme' && generic(res[k].id)) res.splice(k, 1);
  if (g && !generic(g.id) && !res.some(r => r.kind === 'terme' && r.id === g.id)) res.unshift({kind:'terme', id:g.id, titre:g.terme, sous:'Glossaire'});
  if (!res.length) return newsAnswer(q, null);
  const heard = /entendu|parler|il y a une ia|une ia qui|un outil qui|truc qui|appli qui|logiciel qui|retrouve|cherche/.test(n);
  return {text: heard ? "Voici ce qui correspond le mieux à ta description. Touche un résultat pour y aller :" : 'Voici ce que j’ai trouvé sur le site :', res: res.slice(0, 5)};
}

/* ================= Vraie IA (facultative) ================= */
async function llm(history, ctx, q){
  const cands = search(q, 8).map(r => ({ref: `${r.kind}:${r.id}`, titre: r.titre}));
  const g = findTerm(q); if (g) cands.unshift({ref: `terme:${g.id}`, titre: g.terme});
  const body = {
    messages: history.slice(-10).map(m => ({role: m.role, content: m.content.slice(0, 1800)})),
    context: ctx ? {type: ctx.type, titre: ctx.titre, extrait: String(ctx.texte || '').slice(0, 2500), source: ctx.source || ''} : {type: 'page', titre: document.title},
    candidats: cands.slice(0, 10),
    articles: news(q, findActeur(q), 5).map(s => ({titre: s.title, source: s.source, date: s.date ? new Date(s.date).toISOString().slice(0, 10) : '', extrait: String(s.text || '').slice(0, 700), ref: `article:${s.id}`})),
    aujourdhui: new Date().toISOString().slice(0, 10),
    niveau: window.AINC_LEARN?.niveau?.()?.nom || '',
  };
  const ctrl = new AbortController(), to = setTimeout(() => ctrl.abort(), 25000);
  try {
    const r = await fetch(cfg().aiEndpoint, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body), signal: ctrl.signal});
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    if (!j.reply) throw new Error('vide');
    return String(j.reply);
  } finally { clearTimeout(to); }
}
function exists(kind, id){
  return kind === 'terme' ? G().some(g => g.id === id) : kind === 'histoire' ? H().some(e => e.id === id) : kind === 'module' ? MODS().some(m => m.id === id) : kind === 'article' ? stories().some(a => a.id === id) : kind === 'astuce' ? (window.AINC_ACADEMY?.tips?.() || []).some(t => t.id === id) : kind === 'vue' ? ['une','recap','fil','hebdo','favoris','mode','formation','histoire','academy','academy/tips','academy/guides'].includes(id) : false;
}
function titleOf(kind, id){
  if (kind === 'terme') return G().find(g => g.id === id)?.terme;
  if (kind === 'histoire') return H().find(e => e.id === id)?.titre;
  if (kind === 'module') return MODS().find(m => m.id === id)?.titre;
  if (kind === 'article') return stories().find(a => a.id === id)?.title;
  if (kind === 'astuce') return (window.AINC_ACADEMY?.tips?.() || []).find(t => t.id === id)?.titre;
  return {'academy':'Academy', 'academy/tips':'AI Tips', 'academy/guides':'AI Guides', une:'À la une', recap:'Récap express', fil:'Le fil', hebdo:'Récap hebdo', favoris:'Favoris', mode:'Ton mode', formation:'Formation', histoire:'Chronologie'}[id];
}
/* Transforme la réponse de l'IA : texte sûr + boutons pour les [[genre:id]] qui existent vraiment. */
function fromLLM(text){
  const btn = [];
  const clean = text.replace(/\[\[(article|histoire|module|terme|vue):([a-z0-9/_-]+)\]\]/gi, (_, k, id) => {
    k = k.toLowerCase();
    if (exists(k, id) && !btn.some(b => b[0] === k && b[1] === id)) btn.push([k, id, titleOf(k, id)]);
    return '';
  }).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return {text: clean, btn: btn.slice(0, 4)};
}

/* ================= Interface ================= */
let root, panel, list, input, ctxBar, sugg, sending = false;
let msgs = [];          // {role:'user'|'assistant', content, html?}
let ctxNow = null;      // contexte figé à l'ouverture
const KEY = 'ainc-chat';
try { msgs = JSON.parse(sessionStorage.getItem(KEY)) || []; } catch {}
const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-30))); } catch {} };

function md(t){
  return esc(t).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|\n)• /g, '$1<span class="bul">•</span> ').replace(/\n/g, '<br>');
}
function renderReply(r){
  const ico = {astuce:'💡', article:'📰', histoire:'🕰️', module:'🎓', terme:'📖', vue:'➜', apropos:'ℹ️', histq:'🕰️', lien:'↗', filq:'🔎'};
  let h = `<p>${md(r.text || '')}</p>`;
  if (r.res?.length) h += `<div class="as-res">${r.res.map(x => `<button class="as-hit" data-go="${x.kind}" data-id="${esc(x.id)}"><span class="as-ico" aria-hidden="true">${ico[x.kind]}</span><span><b>${esc(x.titre)}</b><small>${esc(x.sous || '')}</small></span></button>`).join('')}</div>`;
  if (r.btn?.length) h += `<div class="as-btns">${r.btn.map(([k, id, l]) => k === 'lien' ? `<a class="as-link" href="${esc(id)}" target="_blank" rel="noopener">${ico.lien} ${esc(l)}</a>` : `<button class="as-link" data-go="${k}" data-id="${esc(id)}">${ico[k] || '➜'} ${esc(l)}</button>`).join('')}</div>`;
  if (r.note) h += `<p class="as-note">${esc(r.note)}</p>`;
  return h;
}
function draw(){
  list.innerHTML = `<div class="as-msg bot">${renderReply({text: intro()})}</div>` +
    msgs.map(m => `<div class="as-msg ${m.role === 'user' ? 'me' : 'bot'}">${m.role === 'user' ? `<p>${esc(m.content)}</p>` : m.html}</div>`).join('');
  list.scrollTop = list.scrollHeight;
  drawSugg();
}
function suggestions(){
  const c = ctxNow;
  if (c?.type === 'article') return ['Résume-moi cet article', 'Explique les mots difficiles', 'Pourquoi c’est important ?'];
  if (c?.type === 'lecon') return ['Explique-moi plus simplement', 'Les mots difficiles de cette leçon', 'Donne-moi un exemple'];
  if (c?.type === 'histoire') return ['Explique-moi cette date', 'Que s’est-il passé juste après ?', 'Par où commencer pour apprendre l’IA ?'];
  return ['Par où commencer pour apprendre l’IA ?', 'Comment éviter que l’IA invente ?', 'Comment écrire une bonne demande ?', 'Quelle IA pour créer des vidéos ?'];
}
function drawSugg(){ sugg.innerHTML = suggestions().map(s => `<button class="chip" data-say="${esc(s)}">${esc(s)}</button>`).join(''); }
function drawCtx(){
  const c = ctxNow;
  const label = !c ? '' : c.type === 'article' ? 'Article' : c.type === 'lecon' ? 'Leçon' : c.type === 'module' ? 'Module' : c.type === 'histoire' ? 'Chronologie' : 'Page';
  ctxBar.hidden = !c || !c.titre;
  if (c?.titre) ctxBar.innerHTML = `<span>${label} :</span> <b>${esc(c.titre.length > 70 ? c.titre.slice(0, 68) + '…' : c.titre)}</b><button class="as-x" data-ctx-clear aria-label="Ne plus utiliser ce contexte">×</button>`;
  root.querySelector('.as-mode').textContent = cfg().aiEndpoint ? 'IA connectée' : 'Guide intégré';
  root.querySelector('.as-mode').classList.toggle('live', !!cfg().aiEndpoint);
}
function currentCtx(){
  if (IN_APP()) return window.AINC.context?.() || window.AINC_LEARN?.context?.() || null;
  const main = document.querySelector('main, article, .page');
  const t = main ? main.innerText.replace(/\s+/g, ' ').slice(0, 2500) : '';
  return t.length > 200 ? {type: 'page', titre: (document.querySelector('h1')?.textContent || document.title).trim(), texte: t} : null;
}

async function send(text){
  text = String(text || '').trim(); if (!text || sending) return;
  sending = true;
  msgs.push({role: 'user', content: text}); draw();
  const wait = document.createElement('div'); wait.className = 'as-msg bot typing'; wait.innerHTML = '<p><i></i><i></i><i></i></p>'; list.appendChild(wait); list.scrollTop = list.scrollHeight;
  await loadData();
  let reply, plain;
  const local = guide(text, ctxNow);
  if (cfg().aiEndpoint) {
    try {
      const raw = await llm(msgs.map(m => ({role: m.role, content: m.content})), ctxNow, text);
      const r = fromLLM(raw); reply = renderReply(r); plain = r.text;
    } catch (e) {
      reply = renderReply(Object.assign({}, local, {note: 'L’IA connectée ne répond pas pour le moment : voici la réponse du guide intégré.'})); plain = local.text;
    }
  } else {
    if (!cfg().aiEndpoint) await new Promise(r => setTimeout(r, 280));
    reply = renderReply(local); plain = local.text;
  }
  wait.remove();
  msgs.push({role: 'assistant', content: plain || '', html: reply}); keep();
  sending = false; draw();
}

function build(){
  root = document.createElement('div'); root.className = 'as-root';
  if (document.querySelector('.tabbar')) root.classList.add('with-tabbar');
  root.innerHTML = `
    <button class="as-fab" aria-label="Ouvrir l'assistant IA" aria-expanded="false" aria-controls="asPanel">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" fill="currentColor"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" fill="currentColor"/></svg>
      <span>IA</span>
    </button>
    <section class="as-panel" id="asPanel" role="dialog" aria-modal="false" aria-labelledby="asTitle" hidden>
      <header class="as-head">
        <img src="${ROOT}icons/logo-256.png" alt="" width="34" height="34">
        <div><h2 id="asTitle">Assistant IA</h2><span class="as-mode">Guide intégré</span></div>
        <button class="as-icon" data-as-reset title="Nouvelle conversation" aria-label="Nouvelle conversation"><svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.1-5M19 4v4h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <button class="as-icon" data-as-close aria-label="Fermer l'assistant"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
      </header>
      <div class="as-ctx" hidden></div>
      <div class="as-list" aria-live="polite"></div>
      <div class="as-sugg chips"></div>
      <form class="as-form">
        <textarea rows="1" placeholder="Une question sur l'IA ou sur le site…" aria-label="Ta question" maxlength="800"></textarea>
        <button class="as-send" type="submit" aria-label="Envoyer"><svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 16-2.5-6.5z" fill="currentColor"/></svg></button>
      </form>
      <p class="as-foot">Questions sur l'IA et sur le site uniquement. Vérifie les infos importantes à la source.</p>
    </section>
    <button class="as-pill" hidden>✦ <span></span></button>`;
  document.body.appendChild(root);
  panel = root.querySelector('.as-panel'); list = root.querySelector('.as-list'); input = root.querySelector('textarea');
  ctxBar = root.querySelector('.as-ctx'); sugg = root.querySelector('.as-sugg');

  root.querySelector('.as-fab').addEventListener('click', () => panel.hidden ? open() : close());
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-as-close],[data-as-reset],[data-go],[data-say],[data-ctx-clear]'); if (!t) return;
    if ('asClose' in t.dataset) close();
    else if ('asReset' in t.dataset) { msgs = []; keep(); draw(); input.focus(); }
    else if ('ctxClear' in t.dataset) { ctxNow = null; drawCtx(); drawSugg(); }
    else if (t.dataset.say) send(t.dataset.say);
    else if (t.dataset.go === 'histq') { window.AINC_LEARN?.histSearch(t.dataset.id); go('vue', 'histoire'); }
    else if (t.dataset.go === 'filq') { try { sessionStorage.setItem('ainc-filq', t.dataset.id); } catch {} window.AINC?.filSearch?.(t.dataset.id); go('vue', 'fil'); }
    else if (t.dataset.go) go(t.dataset.go, t.dataset.id);
  });
  root.querySelector('.as-form').addEventListener('submit', e => { e.preventDefault(); const v = input.value; input.value = ''; autosize(); send(v); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); root.querySelector('.as-form').requestSubmit(); } });
  input.addEventListener('input', autosize);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden && (panel.contains(document.activeElement) || document.activeElement === document.body)) { e.stopPropagation(); close(); } }, true);

  // « Expliquer » sur un mot sélectionné
  const pill = root.querySelector('.as-pill');
  let selText = '';
  const checkSel = () => {
    const sel = getSelection(), t = sel && sel.rangeCount ? sel.toString().replace(/\s+/g, ' ').trim() : '';
    if (!t || t.length < 2 || t.length > 80 || root.contains(sel.anchorNode) || sel.anchorNode?.parentElement?.closest('input,textarea')) { pill.hidden = true; return; }
    const r = sel.getRangeAt(0).getBoundingClientRect(); if (!r.width && !r.height) { pill.hidden = true; return; }
    selText = t;
    pill.querySelector('span').textContent = `Expliquer « ${t.length > 28 ? t.slice(0, 26) + '…' : t} »`;
    pill.hidden = false;
    const w = pill.offsetWidth, top = r.top - 46 < 8 ? r.bottom + 8 : r.top - 46;
    pill.style.top = `${top}px`; pill.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
  };
  let selT; document.addEventListener('selectionchange', () => { clearTimeout(selT); selT = setTimeout(checkSel, 350); });
  addEventListener('scroll', () => { pill.hidden = true; }, {passive: true, capture: true});
  pill.addEventListener('mousedown', e => e.preventDefault());
  pill.addEventListener('click', () => { pill.hidden = true; const t = selText; getSelection()?.removeAllRanges(); open(`C'est quoi « ${t} » ?`); });
  draw();
}
function autosize(){ input.style.height = 'auto'; input.style.height = Math.min(120, input.scrollHeight) + 'px'; }

function open(question, ctx){
  if (!root) build();
  loadData().then(() => { drawCtx(); });
  ctxNow = ctx || currentCtx();
  panel.hidden = false; root.classList.add('open');
  root.querySelector('.as-fab').setAttribute('aria-expanded', 'true');
  drawCtx(); draw();
  if (question) send(question); else if (!mobile()) input.focus();
}
function close(){
  if (!root) return;
  panel.hidden = true; root.classList.remove('open');
  root.querySelector('.as-fab').setAttribute('aria-expanded', 'false');
}
async function define(id){
  await loadData();
  const g = G().find(x => x.id === id); if (!g) return;
  if (!root) build();
  if (panel.hidden) open();
  msgs.push({role: 'user', content: `C'est quoi « ${g.terme.replace(/\s*\(.*\)/, '')} » ?`});
  const r = defCard(g);
  msgs.push({role: 'assistant', content: r.text, html: renderReply(r)}); keep(); draw();
}

window.AINC_ASSIST = {open, close, define, guide, search, _ready: loadData};
const start = () => { build(); loadData().then(drawCtx); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
