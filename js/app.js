/* AI News Center — moteur de l'appli (aucune dépendance) */
(() => {
'use strict';

/* ================= Sources ================= */
const AI_WORDS = /\b(ia|ai|a\.i\.|intelligence artificielle|artificial intelligence|chatgpt|openai|gpt-?\d*|llm|gemini|claude|anthropic|mistral|copilot|agents?|robot\w*|machine learning|neural|deepfake|nvidia|deepseek|grok|xai|midjourney|sora)\b/i;
const FEEDS = [
  // français
  {id:'actuia',   name:'ActuIA',          lang:'fr', url:'https://www.actuia.com/feed/'},
  {id:'frandroid',name:'Frandroid',       lang:'fr', url:'https://www.frandroid.com/tag/intelligence-artificielle/feed'},
  {id:'jdg',      name:'Journal du Geek', lang:'fr', url:'https://www.journaldugeek.com/tag/intelligence-artificielle/feed/'},
  {id:'01net',    name:'01net',           lang:'fr', url:'https://www.01net.com/actualites/technos/intelligence-artificielle/feed/'},
  {id:'numerama', name:'Numerama',        lang:'fr', url:'https://www.numerama.com/feed/', filter:true},
  {id:'gn-fr',    name:'Google Actualités', lang:'fr', gnews:true, url:'https://news.google.com/rss/search?q=intelligence+artificielle+when:1d&hl=fr&gl=FR&ceid=FR:fr'},
  {id:'gn-labs',  name:'Google Actualités', lang:'fr', gnews:true, url:'https://news.google.com/rss/search?q=Anthropic+OR+Claude+OR+Mistral+AI+OR+Gemini+OR+ChatGPT+when:2d&hl=fr&gl=FR&ceid=FR:fr'},
  // anglais : presse
  {id:'techcrunch',name:'TechCrunch',     lang:'en', url:'https://techcrunch.com/category/artificial-intelligence/feed/'},
  {id:'verge',    name:'The Verge',       lang:'en', url:'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml'},
  {id:'mittr',    name:'MIT Technology Review', lang:'en', url:'https://www.technologyreview.com/topic/artificial-intelligence/feed'},
  {id:'wired',    name:'Wired',           lang:'en', url:'https://www.wired.com/feed/tag/ai/latest/rss'},
  // anglais : annonces officielles des labos
  {id:'openai',   name:'OpenAI',          lang:'en', official:true, url:'https://openai.com/news/rss.xml'},
  {id:'google',   name:'Google',          lang:'en', official:true, url:'https://blog.google/technology/ai/rss/'},
  {id:'deepmind', name:'Google DeepMind', lang:'en', official:true, url:'https://deepmind.google/blog/rss.xml'},
  {id:'hf',       name:'Hugging Face',    lang:'en', official:true, url:'https://huggingface.co/blog/feed.xml'},
  {id:'nvidia',   name:'NVIDIA',          lang:'en', official:true, url:'https://blogs.nvidia.com/feed/', filter:true},
];

/* ================= Classement ================= */
const THEMES = [
  {id:'modeles',   label:'Modèles & chatbots',   color:'#ff5a4e', re:/\b(gpt[-\w.]*|chatgpt|claude|gemini|llama|mistral|grok|deepseek|qwen|llm|modèles?|models?|chatbots?|copilot|o\d|sonnet|opus)\b/i},
  {id:'outils',    label:'Agents & outils',      color:'#ffb35a', re:/\b(agents?|agentic|outils?|tools?|apps?|applications?|plugins?|extensions?|workflows?|automatis\w*|automation|productivit\w*|assistants?|navigateur|browser|coding|codex|développeurs?|developers?)\b/i},
  {id:'business',  label:'Business & marchés',   color:'#f7e36b', re:/(\blève\b|levée|fund\w*|raises?|invest\w*|milliards?|billions?|millions?|valuation|valoris\w*|rachat|rachète|acqui\w*|\bipo\b|bourse|stocks?|revenue|chiffre d'affaires|start-?ups?|entreprises?|marchés?|markets?|emplois?|jobs|layoffs?|licenci\w*|deal|contrat|partenariat|partnership|pricing|prix|abonnement)/i},
  {id:'recherche', label:'Recherche & science',  color:'#7fd6ff', re:/\b(research\w*|recherche|papers?|étude|study|studies|scien\w*|benchmarks?|arxiv|laboratoire|découverte|breakthrough|math\w*|biolog\w*|médical|medical|health|santé|climat)\b/i},
  {id:'regulation',label:'Régulation & éthique', color:'#c7b6ff', re:/(\bloi\b|\blaws?\b|regulat\w*|régul\w*|ai act|commission|gouvern\w*|government|sénat|congress|tribunal|court|procès|lawsuit|sues?\b|copyright|droits? d'auteur|éthique|ethic\w*|sécurité|safety|risques?|dangers?|deepfakes?|privacy|vie privée|cnil|ban|interdi\w*|polémique|backlash)/i},
  {id:'creation',  label:'Image, vidéo & création', color:'#ff8fc8', re:/\b(images?|vidéos?|videos?|music|musique|art|films?|movies?|cinéma|sora|midjourney|veo|design|créat\w*|creative|photos?|voice|voix|jeux? vidéo|games?|culture)\b/i},
  {id:'materiel',  label:'Puces, robots & matériel', color:'#9df2c0', re:/\b(nvidia|gpus?|puces?|chips?|semiconduct\w*|tsmc|data ?cent(er|re)s?|serveurs?|servers?|smartphones?|pixel|iphone|robots?|robotique|robotics|humano\w+|lunettes|glasses|hardware|matériel|énergie|energy)\b/i},
];
const THEME = Object.fromEntries(THEMES.map(t => [t.id, t]));
const TYPES = [
  {id:'officiel', label:'Annonce officielle'},
  {id:'analyse',  label:'Analyse', re:/\b(pourquoi|why|analyse|analysis|opinion|tribune|explained|ce qu'il faut savoir|what to know|interview|podcast|entretien|enquête|decoder|réflexion|essay)\b/i},
  {id:'guide',    label:'Guide & test', re:/\b(tuto\w*|guide|astuces?|tips|comment utiliser|how to|essayé|testé|on a testé|we tried|hands-on|review|test)\b/i},
  {id:'actu',     label:'Actu'},
];
const TYPE = Object.fromEntries(TYPES.map(t => [t.id, t]));
const LEVELS = {majeur:'Majeur', important:'Important', suivre:'À suivre'};
const BIG = /\b(openai|chatgpt|gpt-?\d|anthropic|claude|google|gemini|deepmind|meta|llama|mistral|nvidia|microsoft|apple|xai|grok|deepseek|amazon|tesla|musk|altman|union européenne|european union|eu\b|ue\b)\b/i;
const STRONG = /\b(lance|lancement|launch\w*|annonce|announc\w*|dévoile|unveil\w*|release[sd]?|sort|présente|introduc\w*|rachète|acquires?|acquisition|lève|raises?|interdit|bans?|loi|act\b|record|premier|first|nouveau|new)\b/i;
const MONEY = /(\$|€|milliards?|billions?|millions?)/i;

/* ================= Modes (humeur / motivation) ================= */
const MOODS = [
  {id:'presse',   icon:'⚡', label:'Pressé',     desc:"L'essentiel en 2 minutes : seulement les infos importantes.", limit:6,  min:'important', density:'compact', recap:120},
  {id:'focus',    icon:'🎯', label:'Focus pro',  desc:'Business, modèles et régulation en priorité, sans détour.', limit:12, boost:{business:18,modeles:12,regulation:12}, density:'normal', recap:170},
  {id:'curieux',  icon:'🔭', label:'Curieux',    desc:"Tout explorer, y compris les petites trouvailles.", limit:30, density:'normal', recap:200, wide:true},
  {id:'tranquille',icon:'☕', label:'Tranquille', desc:'Des outils, de la création, du visuel. Moins de politique.', limit:14, boost:{creation:20,outils:16,materiel:8,regulation:-14,business:-6}, density:'large', recap:170},
  {id:'expert',   icon:'🧪', label:'Expert',     desc:'Recherche et annonces officielles des labos en premier.', limit:20, boost:{recherche:22,modeles:10}, official:16, density:'normal', recap:240},
];
const MOOD = Object.fromEntries(MOODS.map(m => [m.id, m]));
const STOP = new Set("le la les un une des du de d l et ou en au aux sur pour par avec dans que qui quoi ce ces cet cette mon ma mes ton ta tes je tu il elle on nous vous ils elles me te se ne pas plus moins tout tous toute toutes veux voudrais aimerais j'aimerais parle parler montre montrer moi infos info information informations actu actus actualité actualités article articles sujet sujets genre style aujourd'hui veut faire voir savoir sur juste bien très peux peut pourrais surtout aussi comme beaucoup quelque chose choses nouveaux nouvelles dernieres derniers dernières plutot plutôt the a an of to and in on for about me i want show news".split(' '));

/* ================= État ================= */
const LS = {items:'ainc3-items', favs:'ainc2-favs', prefs:'ainc2-prefs', time:'ainc2-time'};
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

let stories = [];                      // articles regroupés par sujet
let favs = load(LS.favs, {});          // id -> story (copie, pour la garder même si elle sort du flux)
let prefs = Object.assign({mood:'curieux', ask:'', lang:'fr', recapLen:'court'}, load(LS.prefs, {}));
let fil = {theme:'all', type:'all', level:'all', sort:'pertinence', lang:'all', q:''};
let loading = false;

const $ = s => document.querySelector(s);
const view = $('#view');

/* ================= Outils texte ================= */
const decoder = document.createElement('textarea');
function decode(s){ decoder.innerHTML = s; return decoder.value; }
function esc(v){ return String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function clean(html){
  let t = decode(String(html || '').replace(/<(script|style|figure|figcaption)[\s\S]*?<\/\1>/gi,' ').replace(/<br\s*\/?>|<\/p>|<\/li>|<\/h\d>/gi,'. ').replace(/<[^>]+>/g,' '));
  t = t.replace(/(The post|L[’']article|Cet article|Le post)\s[\s\S]*?(appeared first on|est apparu en premier sur|a été publié en premier sur)[\s\S]*$/i,'')
       .replace(/\[(…|\.\.\.|&hellip;)\]|\[\s*\]|Lire la suite.*$|Continue reading.*$|Read more.*$|Read the full story.*$/gi,'')
       .replace(/\s*\.\s*\.\s+/g,'. ').replace(/\s+/g,' ').trim();
  return t.replace(/^\.\s*/, '');
}
function sentences(t){ return t.split(/(?<=[.!?…]["»”)]?)\s+(?=[A-ZÀ-ÖØ-Þ«"“(0-9])/).map(s => s.trim()).filter(s => s.length > 25); }
/* Récap fidèle : on garde les phrases d'origine telles quelles, on coupe seulement. */
function recapOf(t, max){
  if (!t) return '';
  let out = '';
  for (const s of sentences(t)) { if ((out + ' ' + s).trim().length > max) break; out = (out + ' ' + s).trim(); }
  if (!out) { out = t.slice(0, max); out = out.slice(0, out.lastIndexOf(' ') > 40 ? out.lastIndexOf(' ') : max).replace(/[,;:\s]+$/,'') + '…'; }
  return out;
}
function cut(s, max){ return s.length <= max ? s : s.slice(0, s.lastIndexOf(' ', max)).replace(/[,;:\s]+$/,'') + '…'; }
function hostOf(u){ try { return new URL(u).hostname.replace(/^www\./,''); } catch { return ''; } }
function ago(d){
  const m = Math.round((Date.now() - d) / 60000);
  if (!isFinite(m)) return '';
  if (m < 1) return "à l'instant";
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60); if (h < 24) return `il y a ${h} h`;
  const j = Math.round(h / 24); return j === 1 ? 'hier' : `il y a ${j} jours`;
}
function parseDate(s){ if (!s) return 0; const iso = /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(s) ? s.replace(' ','T') + 'Z' : s; const t = Date.parse(iso); return isNaN(t) ? 0 : t; }
function hash(s){ let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
function words(t){ return new Set(t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').split(' ').filter(w => w.length > 3 && !STOP.has(w))); }

/* ================= Récupération ================= */
function imageOf(v){
  const enc = v.enclosure || {};
  const cands = [v.thumbnail, enc.type && /image/.test(enc.type) ? enc.link : '', enc.thumbnail,
    ((v.content || '') + (v.description || '')).match(/<img[^>]+src=["']([^"']+)["']/i)?.[1]];
  for (const c of cands) if (c && /^https?:\/\//.test(c) && !/feedburner|pixel|gravatar|1x1|spacer/i.test(c)) return decode(c).replace(/^http:/,'https:');
  return '';
}
async function fetchFeed(f){
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(f.url), {signal: ctl.signal});
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    if (j.status !== 'ok') throw new Error(j.message);
    return (j.items || []).map(v => toItem(v, f)).filter(Boolean);
  } finally { clearTimeout(to); }
}
function toItem(v, f){
  let title = decode(v.title || '').trim(), source = f.name, link = v.link || '';
  if (!title || !/^https?:\/\//.test(link)) return null;
  if (f.gnews) { const m = title.match(/^(.*)\s+-\s+([^-]{2,60})$/); if (m) { title = m[1].trim(); source = m[2].trim(); } }
  const text = f.gnews ? '' : clean(v.content && v.content.length > (v.description || '').length ? v.content : v.description);
  if (f.filter && !AI_WORDS.test(title + ' ' + text.slice(0, 400))) return null;
  return {title, text: text.slice(0, 2400), link, source, site: f.gnews ? '' : hostOf(link), lang: f.lang, official: !!f.official,
          date: parseDate(v.pubDate), img: imageOf(v), cats: (v.categories || []).join(' ')};
}

/* ================= Analyse : thèmes, type, importance, regroupement ================= */
function analyse(items){
  const now = Date.now();
  items = items.filter(x => !x.date || now - x.date < 7 * 864e5);
  // regroupement : même sujet couvert par plusieurs sources
  const groups = [];
  for (const it of items) {
    const w = words(it.title);
    let g = groups.find(g => { let inter = 0; for (const x of w) if (g.w.has(x)) inter++; return inter >= 3 && inter / Math.min(w.size, g.w.size) >= .5; });
    if (g) { g.items.push(it); for (const x of w) g.w.add(x); } else groups.push({w, items:[it]});
  }
  return groups.map(g => {
    const its = g.items.sort((a, b) => (b.official - a.official) || ((b.img ? 1 : 0) - (a.img ? 1 : 0)) || (b.text.length - a.text.length));
    const lead = its[0];
    const sources = [...new Map(its.map(i => [i.source, i])).values()];
    const blob = lead.title + ' ' + lead.cats + ' ' + lead.text.slice(0, 500);
    const themes = THEMES.map(t => ({id: t.id, n: (lead.title.match(new RegExp(t.re.source, 'gi')) || []).length * 3 + (blob.match(new RegExp(t.re.source, 'gi')) || []).length}))
                         .filter(t => t.n > 0).sort((a, b) => b.n - a.n).map(t => t.id).slice(0, 3);
    if (!themes.length) themes.push('modeles');
    const type = lead.official ? 'officiel' : TYPE.guide.re.test(lead.title) ? 'guide' : TYPE.analyse.re.test(lead.title) ? 'analyse' : 'actu';
    const date = Math.max(...its.map(i => i.date || 0));
    const age = (now - date) / 36e5;
    let score = Math.min(45, (sources.length - 1) * 18)
      + (BIG.test(lead.title) ? 14 : 0) + (STRONG.test(lead.title) ? 12 : 0) + (MONEY.test(lead.title) ? 6 : 0)
      + (lead.official ? 10 : 0) + (age < 6 ? 16 : age < 24 ? 10 : age < 48 ? 4 : age > 96 ? -12 : 0)
      + (type === 'guide' ? -4 : 0) + (lead.text ? 0 : -6);
    const level = score >= 38 ? 'majeur' : score >= 24 ? 'important' : 'suivre';
    return {id: hash(lead.link), title: lead.title, text: lead.text,
            link: lead.link, source: lead.source, site: lead.site, lang: lead.lang, official: lead.official,
            img: its.find(i => i.img)?.img || '', date, themes, type, score, level,
            cover: sources.map(s => ({source: s.source, link: s.link, lang: s.lang}))};
  });
}

async function refresh(){
  if (loading) return; loading = true;
  setStatus('Actualisation des sources…'); document.querySelectorAll('#refresh,#refreshTop').forEach(b => b.disabled = true);
  const res = await Promise.allSettled(FEEDS.map(fetchFeed));
  const items = res.flatMap(r => r.status === 'fulfilled' ? r.value : []);
  const ok = res.filter(r => r.status === 'fulfilled').length;
  if (items.length) {
    stories = analyse(items);
    save(LS.items, stories); save(LS.time, Date.now());
    setStatus(`${stories.length} sujets tirés de ${ok} sources sur ${FEEDS.length}, mis à jour à ${new Date().toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'})}`);
  } else if (stories.length) {
    setStatus('Les sources ne répondent pas. Tu vois les derniers articles enregistrés sur cet appareil.', true);
  } else {
    setStatus('Les sources ne répondent pas. Vérifie ta connexion puis touche Actualiser.', true);
  }
  loading = false; document.querySelectorAll('#refresh,#refreshTop').forEach(b => b.disabled = false);
  if (pendingOpen) { const id = pendingOpen; pendingOpen = null; if (stories.some(x => x.id === id)) { render(); openStory(id); return; } }
  if (window.AINC_VIEWS?.[route().name]) { updateSide(); return; }
  render();
}
function setStatus(t, warn){ const s = $('#status'); s.textContent = t; s.classList.toggle('warn', !!warn); }

/* ================= Personnalisation ================= */
function parseAsk(text){
  const t = (text || '').toLowerCase();
  const out = {themes: new Set(), min: null, lang: null, types: new Set(), keys: []};
  if (!t.trim()) return out;
  if (/importan|gros|grosse|majeur|essentiel|principal|incontournable/.test(t)) out.min = 'important';
  if (/outil|tester|essayer|gratuit|pratique|utiliser|app/.test(t)) { out.themes.add('outils'); out.types.add('guide'); }
  if (/france|français|francais|europe|européen|fr\b/.test(t)) out.lang = 'fr';
  if (/anglais|english|us\b|amérique|etats-unis/.test(t)) out.lang = 'en';
  if (/officiel|annonce|labo/.test(t)) out.types.add('officiel');
  if (/comprendre|analyse|pourquoi|explique|fond/.test(t)) out.types.add('analyse');
  for (const th of THEMES) if (th.re.test(t) || t.includes(th.label.toLowerCase().split(' ')[0])) out.themes.add(th.id);
  if (/argent|bourse|business|économie|economie|startup|levée/.test(t)) out.themes.add('business');
  if (/loi|politique|éthique|ethique|danger|sécurité|securite/.test(t)) out.themes.add('regulation');
  if (/science|recherche|santé|sante|médecine/.test(t)) out.themes.add('recherche');
  if (/robot|puce|matériel|materiel|hardware/.test(t)) out.themes.add('materiel');
  if (/image|vidéo|video|musique|art|créa|crea|design/.test(t)) out.themes.add('creation');
  const generic = /^(outils?|tester|essayer|gratuits?|important\w*|majeur\w*|essentiel\w*|france|francais|europe\w*|officiel\w*|annonces?|analyses?|comprendre|explique\w*|science|recherche|business|robots?|images?|videos?|musique|seulement|uniquement|ce|concerne|grosses?|nouvelles?|nouveautes?)$/;
  out.keys = [...words(t)].filter(w => !generic.test(w)).slice(0, 8);
  return out;
}
function askSummary(a){
  const bits = [];
  if (a.themes.size) bits.push('thèmes : ' + [...a.themes].map(id => THEME[id].label.toLowerCase()).join(', '));
  if (a.types.size) bits.push('formats : ' + [...a.types].map(id => TYPE[id].label.toLowerCase()).join(', '));
  if (a.min) bits.push('seulement les infos importantes');
  if (a.lang) bits.push(a.lang === 'fr' ? 'sources françaises en priorité' : 'sources anglophones en priorité');
  if (a.keys.length) bits.push('mots-clés : ' + a.keys.join(', '));
  return bits;
}
function matchesKeys(s, keys){ if (!keys.length) return false; const w = words(s.title + ' ' + s.text.slice(0, 300)); return keys.some(k => [...w].some(x => x.startsWith(k.slice(0, Math.max(4, k.length - 2))))); }
function personal(s){
  const m = MOOD[prefs.mood] || MOOD.curieux, a = parseAsk(prefs.ask);
  let p = s.score;
  for (const th of s.themes) { p += (m.boost?.[th] || 0); if (a.themes.has(th)) p += 18; }
  if (s.official && m.official) p += m.official;
  if (a.types.has(s.type)) p += 12;
  const lang = a.lang || (prefs.lang === 'fr' ? 'fr' : null);
  if (lang && s.lang === lang) p += 12;
  if (matchesKeys(s, a.keys)) p += 26;
  return p;
}
const rank = l => ({majeur:3, important:2, suivre:1})[l];
function forMe(list = stories){
  const m = MOOD[prefs.mood] || MOOD.curieux, a = parseAsk(prefs.ask);
  const min = a.min || m.min;
  return list.filter(s => (!min || rank(s.level) >= rank(min)) && (prefs.lang !== 'fr-only' || s.lang === 'fr'))
             .map(s => ({s, p: personal(s)})).sort((x, y) => y.p - x.p || y.s.date - x.s.date).map(x => x.s);
}

/* ================= Rendu : briques ================= */
const fav = id => !!favs[id];
function favicon(s){ return s.site ? `<img src="https://www.google.com/s2/favicons?domain=${esc(s.site)}&sz=64" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''; }
function media(s){
  const ph = `<div class="ph"><b>${esc((s.source || '?').slice(0, 2))}</b><span>${esc(s.source)}</span></div>`;
  return s.img ? `${ph}<img src="${esc(s.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ph;
}
function lvl(s){ return `<span class="lvl ${s.level}">${LEVELS[s.level]}</span>`; }
function recapLen(){ const m = MOOD[prefs.mood] || MOOD.curieux; return prefs.recapLen === 'tres-court' ? Math.min(110, m.recap) : m.recap; }
function recap(s, max = recapLen()){ return recapOf(s.text, max); }
function srcLine(s){ return `<span class="src">${favicon(s)}${esc(s.source)}</span><span>${ago(s.date)}</span>${s.cover.length > 1 ? `<span>${s.cover.length} sources</span>` : ''}`; }
function favBtn(s){ return `<button class="fav-btn" data-fav="${s.id}" aria-pressed="${fav(s.id)}" aria-label="${fav(s.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}"><svg><use href="#${fav(s.id) ? 'i-star-on' : 'i-star'}"/></svg></button>`; }

function card(s, cls = ''){
  const r = recap(s);
  return `<article class="story ${cls}" data-open="${s.id}" tabindex="0" role="button" aria-label="${esc(s.title)}">
    <div class="story-media">${media(s)}</div>
    <div class="story-body">
      <div class="meta">${lvl(s)}<span class="type">${TYPE[s.type].label}</span></div>
      <h3 class="story-title">${esc(s.title)}</h3>
      ${r ? `<p class="story-recap">${esc(r)}</p>` : ''}
      <div class="story-foot"><div class="meta">${srcLine(s)}</div>${favBtn(s)}</div>
    </div></article>`;
}
function row(s){
  const r = recap(s, 160);
  return `<div class="row" data-open="${s.id}" tabindex="0" role="button" aria-label="${esc(s.title)}">
    <div class="thumb">${media(s)}</div>
    <div><h3>${esc(s.title)}</h3>${r ? `<p>${esc(r)}</p>` : ''}<div class="meta">${lvl(s)}<span class="type">${TYPE[s.type].label}</span>${srcLine(s)}</div></div>
    ${favBtn(s)}</div>`;
}
function emptyBox(title, text, action = ''){ return `<div class="empty"><h2>${title}</h2><p>${text}</p>${action}</div>`; }
function loadingBox(){ return `<div class="mosaic">${'<div class="skeleton story"></div>'.repeat(5)}</div>`; }
function themeCount(id, list = stories){ return list.filter(s => s.themes.includes(id)).length; }

/* ================= Vues ================= */
function viewUne(){
  if (!stories.length) return loading ? loadingBox() : emptyBox('Aucune info pour le moment', 'Touche Actualiser pour aller chercher les dernières actus IA.', '<button class="btn holo" data-act="refresh">Actualiser</button>');
  const m = MOOD[prefs.mood] || MOOD.curieux, a = parseAsk(prefs.ask);
  const list = forMe();
  const top = list.slice(0, Math.min(m.limit, 8));
  // la grande carte et la seconde vont à des sujets illustrés ou résumés
  for (const slot of [0, 1]) { const i = top.findIndex((s, k) => k >= slot && (s.img || s.text.length > 60)); if (i > slot) top.splice(slot, 0, top.splice(i, 1)[0]); }
  const topics = THEMES.filter(t => themeCount(t.id)).map(t => `<a href="#theme/${t.id}">${t.label}</a>`).join('');
  let html = `<nav class="topics" aria-label="Thèmes">${topics}</nav>`;
  html += `<div class="mosaic">${top.map((s, i) => card(s, i === 0 ? 'lead overlay' : i === 1 ? 'second overlay' : '')).join('')}</div>`;
  if (a.keys.length || a.themes.size) {
    const mine = list.filter(s => matchesKeys(s, a.keys) || s.themes.some(t => a.themes.has(t))).filter(s => !top.includes(s)).slice(0, 6);
    if (mine.length) html += `<div class="section-h"><h2>Selon ta demande</h2><p>« ${esc(cut(prefs.ask, 60))} »</p></div><div class="grid">${mine.map(s => card(s)).join('')}</div>`;
  }
  if (m.wide) {
    const rest = list.filter(s => !top.includes(s)).slice(0, 9);
    if (rest.length) html += `<div class="section-h"><h2>Aussi aujourd'hui</h2><p>la suite, au calme</p></div><div class="grid">${rest.map(s => card(s)).join('')}</div>`;
  }
  html += window.AINC_ACADEMY?.teaser?.() || '';
  html += `<p class="note">${list.length < stories.length ? `Ton mode ${m.label} masque ${stories.length - list.length} sujets moins importants. <a href="#fil" style="text-decoration:underline">Tout voir dans le fil</a>.` : ''}</p>`;
  return html;
}

function viewRecap(){
  if (!stories.length) return loading ? loadingBox() : emptyBox('Pas encore de récap', 'Le récap se construit à partir des actus du jour.', '<button class="btn holo" data-act="refresh">Actualiser</button>');
  const m = MOOD[prefs.mood] || MOOD.curieux;
  const list = forMe().filter(s => s.text || s.official).slice(0, Math.min(m.limit, 12));
  const mins = Math.max(1, Math.round(list.reduce((n, s) => n + recap(s).split(' ').length + s.title.split(' ').length, 0) / 220));
  const maj = list.filter(s => s.level === 'majeur').length;
  let html = `<div class="brief-head"><p>${list.length} infos, environ ${mins} min de lecture${maj ? `, dont ${maj} majeure${maj > 1 ? 's' : ''}` : ''}.</p>
    <div class="chips" role="group" aria-label="Longueur du récap">
      <button class="chip" data-len="tres-court" aria-pressed="${prefs.recapLen === 'tres-court'}">Très court</button>
      <button class="chip" data-len="court" aria-pressed="${prefs.recapLen !== 'tres-court'}">Court</button></div></div>`;
  html += `<ol class="brief">${list.map(s => `<li>
      <div><h3><button data-open="${s.id}">${esc(s.title)}</button></h3>
      ${s.text ? `<blockquote>${esc(recap(s))}</blockquote>` : ''}
      <div class="meta">${lvl(s)}${srcLine(s)}</div></div>
      <div class="thumb">${media(s)}</div></li>`).join('')}</ol>`;
  html += `<p class="note">Les récaps reprennent mot pour mot les premières phrases publiées par chaque source, simplement raccourcies. Rien n'est réécrit.</p>`;
  return html;
}

function viewFil(presetTheme){
  if (presetTheme) fil.theme = presetTheme;
  if (!stories.length) return loading ? loadingBox() : emptyBox('Le fil est vide', 'Touche Actualiser pour charger les articles.', '<button class="btn holo" data-act="refresh">Actualiser</button>');
  const chip = (group, val, label, n) => `<button class="chip" data-f="${group}" data-v="${val}" aria-pressed="${fil[group] === val}">${label}${n != null ? `<small>${n}</small>` : ''}</button>`;
  let list = stories.filter(s =>
    (fil.theme === 'all' || s.themes.includes(fil.theme)) && (fil.type === 'all' || s.type === fil.type) &&
    (fil.level === 'all' || rank(s.level) >= rank(fil.level)) && (fil.lang === 'all' || s.lang === fil.lang) &&
    (!fil.q || (s.title + ' ' + s.source + ' ' + s.text).toLowerCase().includes(fil.q.toLowerCase())));
  list = fil.sort === 'recent' ? list.sort((a, b) => b.date - a.date)
       : fil.sort === 'importance' ? list.sort((a, b) => b.score - a.score)
       : list.map(s => ({s, p: personal(s)})).sort((a, b) => b.p - a.p).map(x => x.s);
  const base = stories;
  return `<div class="filters">
    <div class="filter-row"><span>Rechercher</span><input class="search" id="q" type="search" placeholder="Un mot, une marque, une source…" value="${esc(fil.q)}"></div>
    <div class="filter-row"><span>Thème</span><div class="chips">${chip('theme','all','Tous', base.length)}${THEMES.map(t => chip('theme', t.id, t.label, themeCount(t.id))).join('')}</div></div>
    <div class="filter-row"><span>Importance</span><div class="chips">${chip('level','all','Tout')}${chip('level','important','Important et plus')}${chip('level','majeur','Majeur seulement')}</div></div>
    <div class="filter-row"><span>Type</span><div class="chips">${chip('type','all','Tous')}${TYPES.map(t => chip('type', t.id, t.label, base.filter(s => s.type === t.id).length)).join('')}</div></div>
    <div class="filter-row"><span>Trier par</span><div class="chips">${chip('sort','pertinence','Pour toi')}${chip('sort','importance','Importance')}${chip('sort','recent','Plus récent')}<span style="width:14px"></span>${chip('lang','all','Toutes langues')}${chip('lang','fr','Français')}${chip('lang','en','Anglais')}</div></div>
  </div>
  ${list.length ? `<div class="rows">${list.map(row).join('')}</div>` : emptyBox('Aucun article avec ces filtres', 'Retire un filtre pour élargir la recherche.', '<button class="btn holo" data-act="reset-fil">Retirer les filtres</button>')}`;
}

let hebdo = null;
function loadHebdo(){
  fetch('./hebdo/index.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : []).catch(() => [])
    .then(list => { hebdo = Array.isArray(list) ? list : []; if (route().name === 'hebdo') render(); });
}
function viewHebdo(){
  if (!hebdo) { loadHebdo(); return '<div class="skeleton" style="min-height:220px"></div>'; }
  const author = `<p class="note">Tu es l'auteur ? <a href="./ecrire.html" style="text-decoration:underline">Écrire le récap de cette semaine</a>.</p>`;
  if (!hebdo.length) return emptyBox('Le premier récap hebdo arrive bientôt', "Chaque semaine, les infos IA à retenir, choisies et commentées à la main.", '<a class="btn holo" href="./ecrire.html">Écrire le premier récap</a>');
  const [last, ...older] = hebdo;
  const when = i => i.date ? new Date(i.date + 'T12:00').toLocaleDateString('fr-FR', {day:'numeric', month:'long', year:'numeric'}) : i.week;
  return `<article class="hebdo-lead">
      <span class="meta">${esc(when(last))}, ${last.count} sujet${last.count > 1 ? 's' : ''}</span>
      <h2>${esc(last.title)}</h2>${last.intro ? `<p>${esc(last.intro)}</p>` : ''}
      <div class="actions"><a class="btn holo" href="./${esc(last.url)}">Lire le récap</a></div></article>
    ${older.length ? `<div class="section-h"><h2>Les récaps précédents</h2></div><div class="rows">${older.map(i => `<a class="row" href="./${esc(i.url)}" style="grid-template-columns:1fr auto"><div><h3>${esc(i.title)}</h3>${i.intro ? `<p>${esc(i.intro)}</p>` : ''}<div class="meta"><span>${esc(when(i))}</span><span>${i.count} sujets</span></div></div></a>`).join('')}</div>` : ''}
    ${author}`;
}

function viewFavoris(){
  const list = Object.values(favs).sort((a, b) => b.date - a.date), acad = window.AINC_ACADEMY?.favSection?.() || '';
  if (!list.length && !acad) return emptyBox('Aucun favori', "Touche l'étoile d'un article, d'une astuce ou d'un guide pour le garder ici, même après l'actualisation.", '<a class="btn holo" href="#une">Voir la une</a> <a class="btn" href="#academy">Ouvrir l\'Academy</a>');
  return `${acad}${list.length ? `${acad ? '<div class="section-h"><h2>Articles</h2></div>' : ''}<div class="rows">${list.map(row).join('')}</div>` : ''}`;
}

function viewMode(){
  const a = parseAsk(prefs.ask), bits = askSummary(a);
  const ideas = ['Seulement les grosses annonces', 'Des outils IA que je peux tester', 'Ce qui concerne la France et l’Europe', 'Les nouveaux modèles de Claude, GPT et Gemini', 'Explique-moi la recherche'];
  return `<section class="panel"><h2>Comment tu te sens aujourd'hui ?</h2><p>Le mode change ce qui passe en premier, la quantité d'infos et la longueur des récaps. La structure de l'appli reste la même.</p>
    <div class="moods">${MOODS.map(m => `<button class="mood" data-mood="${m.id}" aria-pressed="${prefs.mood === m.id}"><i aria-hidden="true">${m.icon}</i><b>${m.label}</b><span>${m.desc}</span></button>`).join('')}</div></section>
  <section class="panel"><h2>Ta demande</h2><p>Écris ce que tu cherches, avec tes mots. L'appli l'utilise pour trier la une, le récap et le fil.</p>
    <label for="ask" class="side-title" style="padding:0">Ce que tu veux voir</label>
    <textarea class="ask" id="ask" placeholder="Par exemple : les outils IA gratuits pour faire des vidéos">${esc(prefs.ask)}</textarea>
    <div class="chips" style="margin-top:10px">${ideas.map(t => `<button class="chip" data-idea="${esc(t)}">${t}</button>`).join('')}</div>
    <p class="understood" id="understood">${bits.length ? "J'ai compris : " + esc(bits.join(' ; ')) + '.' : ''}</p>
    <div class="actions"><button class="btn holo" data-act="apply">Appliquer et voir la une</button><button class="btn ghost" data-act="clear-ask">Effacer la demande</button></div></section>
  <section class="panel"><h2>Espace auteur</h2><p>Écris ton récap hebdo à partir de tes favoris de la semaine, puis publie-le en un clic.</p><a class="btn holo" href="./ecrire.html">Écrire mon récap</a></section>
  <section class="panel"><h2>Langue des sources</h2><p>Les articles restent dans leur langue d'origine.</p>
    <div class="chips">${[['all','Toutes'],['fr','Français en priorité'],['fr-only','Français uniquement']].map(([v, l]) => `<button class="chip" data-lang="${v}" aria-pressed="${prefs.lang === v}">${l}</button>`).join('')}</div></section>`;
}

/* ================= Détail ================= */
let lastFocus = null;
function openStory(id){
  const s = stories.find(x => x.id === id) || favs[id]; if (!s) return;
  lastFocus = document.activeElement; openId = id;
  const r = recapOf(s.text, 260);
  const points = sentences(s.text).filter(x => !r.includes(x)).slice(0, 3).map(x => cut(x, 220));
  const canAI = 'Summarizer' in self && s.text.length > 300;
  $('#drawerPanel').innerHTML = `
    <div class="d-media">${media(s)}<button class="d-close" data-close aria-label="Fermer"><svg><use href="#i-close"/></svg></button></div>
    <div class="d-body">
      <div class="meta">${lvl(s)}<span class="type">${TYPE[s.type].label}</span>${srcLine(s)}</div>
      <h2 id="dTitle">${esc(s.title)}</h2>
      <div class="tags">${s.themes.map(t => `<a href="#theme/${t}" data-close>${THEME[t].label}</a>`).join('')}</div>
      ${r ? `<section class="d-block"><h3>Récap express</h3><blockquote>${esc(r)}</blockquote><p class="hint">Extrait mot pour mot de ${esc(s.source)}.</p></section>` :
            `<section class="d-block"><h3>Récap express</h3><p style="margin:0">Cette source ne publie pas de résumé. Ouvre l'article pour le lire en entier.</p></section>`}
      ${points.length ? `<section class="d-block"><h3>Points clés</h3><ul>${points.map(p => `<li>${esc(p)}</li>`).join('')}</ul><p class="hint">Phrases reprises telles quelles de l'article.</p></section>` : ''}
      <section class="d-block ask-ai"><h3>Une question sur cet article ?</h3><p style="margin:0 0 10px;color:var(--muted);font-size:14px">L'assistant explique un point, définit un mot ou te guide vers la formation.</p>
        <div class="chips wrap"><button class="chip" data-ask-ai="Résume-moi cet article">Résume-le</button><button class="chip" data-ask-ai="Explique les mots difficiles">Les mots difficiles</button><button class="chip" data-ask-ai="Pourquoi c'est important ?">Pourquoi c'est important ?</button><button class="chip holo-chip" data-ask-ai="">✦ Poser ma question</button></div></section>
      ${canAI ? `<section class="d-block ai" id="aiBlock"><h3>Résumé par l'IA de ton navigateur</h3><p style="margin:0 0 10px;color:var(--muted);font-size:14px">Chrome peut résumer l'article sur ton appareil, sans rien envoyer. Ce résumé est reformulé : vérifie sur la source.</p><button class="btn holo small" data-ai="${s.id}">Résumer avec l'IA de Chrome</button></section>` : ''}
      ${s.cover.length > 1 ? `<section class="d-block cover"><h3>Couvert par ${s.cover.length} sources</h3>${s.cover.map(c => `<a href="${esc(c.link)}" target="_blank" rel="noopener"><span>${esc(c.source)}</span><svg><use href="#i-out"/></svg></a>`).join('')}</section>` : ''}
      <div class="actions">
        <a class="btn holo" href="${esc(s.link)}" target="_blank" rel="noopener"><svg><use href="#i-out"/></svg>Lire l'article sur ${esc(s.source)}</a>
        <button class="btn" data-fav="${s.id}" aria-pressed="${fav(s.id)}"><svg><use href="#${fav(s.id) ? 'i-star-on' : 'i-star'}"/></svg>${fav(s.id) ? 'Dans tes favoris' : 'Ajouter aux favoris'}</button>
        ${navigator.share ? `<button class="btn" data-share="${s.id}"><svg><use href="#i-share"/></svg>Partager</button>` : ''}
      </div>
    </div>`;
  $('#drawer').hidden = false; document.body.style.overflow = 'hidden';
  $('#drawerPanel').scrollTop = 0; $('.d-close').focus();
}
function closeStory(){ openId = null; $('#drawer').hidden = true; document.body.style.overflow = ''; lastFocus?.focus?.(); }
async function aiSummary(id){
  const s = stories.find(x => x.id === id) || favs[id], box = $('#aiBlock'); if (!s || !box) return;
  box.innerHTML = `<h3>Résumé par l'IA de ton navigateur</h3><p style="margin:0;color:var(--muted)">Préparation de l'IA de Chrome… La première fois, Chrome peut télécharger son modèle.</p>`;
  try {
    let sum;
    for (const lang of ['fr', 'en']) { try { sum = await Summarizer.create({type:'key-points', length:'short', format:'plain-text', outputLanguage: lang}); break; } catch (e) { if (lang === 'en') throw e; } }
    const out = await sum.summarize(s.text.slice(0, 4000), {context: "Article d'actualité sur l'intelligence artificielle."});
    box.innerHTML = `<h3>Résumé par l'IA de ton navigateur</h3><ul>${out.split('\n').map(l => l.replace(/^[-*•]\s*/, '').trim()).filter(Boolean).map(l => `<li>${esc(l)}</li>`).join('')}</ul><p class="hint">Généré sur ton appareil par Chrome. Reformulé : en cas de doute, la source fait foi.</p>`;
  } catch (e) {
    box.innerHTML = `<h3>Résumé par l'IA de ton navigateur</h3><p style="margin:0;color:var(--muted)">L'IA de Chrome n'est pas disponible sur cet appareil. Le récap express ci-dessus reste disponible.</p>`;
  }
}

/* ================= Navigation ================= */
const TITLES = {une:'À la une', recap:'Récap express', fil:'Le fil', hebdo:'Récap hebdo', favoris:'Favoris', mode:'Ton mode'};
const PLUS = ['recap', 'hebdo', 'favoris', 'mode', 'histoire'];       // vues rangées dans « Plus » sur mobile
let openId = null, pendingOpen = null;
function route(){
  const [v, arg, sub] = location.hash.replace('#', '').split('/').map(decodeURIComponent);
  if (v === 'theme' && THEME[arg]) return {name:'fil', theme:arg};
  if (v === 'a' && arg) return {name:'une', open:arg};
  if (window.AINC_VIEWS?.[v]) return {name:v, arg, sub};
  return {name: TITLES[v] ? v : 'une'};
}
function updateSide(){
  const r = route();
  $('#sideThemes').innerHTML = THEMES.map(t => `<a class="nav" data-theme-link="${t.id}" href="#theme/${t.id}" ${r.theme === t.id ? 'aria-current="page"' : ''}><span class="dot" style="background:${t.color}"></span>${t.label}<b class="count">${themeCount(t.id) || ''}</b></a>`).join('');
  const nf = Object.keys(favs).length + (window.AINC_ACADEMY?.favCount?.() || 0); $('#favCount').textContent = nf || '';
  const xp = window.AINC_LEARN?.xp?.() || 0; $('#xpCount').textContent = xp ? `${xp} XP` : '';
}
function render(){
  const r = route(), m = MOOD[prefs.mood] || MOOD.curieux;
  document.body.dataset.density = m.density;
  const X = window.AINC_VIEWS?.[r.name];
  const title = r.theme ? THEME[r.theme].label : X ? X.title(r.arg, r.sub) : TITLES[r.name];
  $('#viewTitle').textContent = X ? X.label : title; document.title = `${title} | AI News Center`;
  document.body.dataset.view = r.name;
  const navOn = r.theme ? 'fil' : r.name;
  const navSub = r.name === 'academy' ? (/^tips?$/.test(r.arg || '') ? 'tips' : /^guides?$/.test(r.arg || '') ? 'guides' : '') : '';
  document.querySelectorAll('.nav[data-view],.tab').forEach(a => {
    const on = (a.dataset.view === navOn && (a.classList.contains('tab') || (a.dataset.sub || '') === navSub)) || (a.dataset.view === 'plus' && PLUS.includes(navOn));
    on && (!r.theme || a.classList.contains('tab')) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  });
  updateSide();
  $('#sideMode').textContent = `${m.icon} ${m.label}`; $('#pillMode').textContent = `${m.icon} Mode ${m.label}`;
  view.innerHTML = X ? X.render(r.arg, r.sub) : r.name === 'une' ? viewUne() : r.name === 'recap' ? viewRecap() : r.name === 'fil' ? viewFil(r.theme) : r.name === 'favoris' ? viewFavoris() : r.name === 'hebdo' ? viewHebdo() : viewMode();
  X?.after?.(r.arg, r.sub);
  lastRoute = r.theme ? 'theme' : r.name;
  if (r.open) {
    history.replaceState(null, '', '#une');
    if (stories.some(x => x.id === r.open) || favs[r.open]) openStory(r.open); else pendingOpen = r.open;
  }
}
function plusSheet(){
  lastFocus = document.activeElement;
  const items = [['recap','i-recap','Récap express',"L'essentiel du jour en quelques lignes"],['hebdo','i-hebdo','Récap hebdo','Les sujets qui ont compté cette semaine'],['favoris','i-star','Favoris','Les articles que tu as gardés'],['mode','i-mode','Ton mode','Adapter le site à ton humeur'],['histoire','i-histoire','Chronologie',"Les grandes étapes de l'IA depuis 1943"],['academy/guides','i-guide','AI Guides','Des méthodes complètes, pas à pas']];
  $('#drawerPanel').innerHTML = `<div class="d-body sheet" style="padding-top:26px">
    <button class="d-close" data-close aria-label="Fermer"><svg><use href="#i-close"/></svg></button>
    <h2 id="dTitle">Plus</h2>
    <nav class="sheet-list">${items.map(([v, i, l, d]) => `<a href="#${v}" data-close><svg><use href="#${i}"/></svg><span><b>${l}</b><small>${d}</small></span></a>`).join('')}
      <a href="./apropos.html"><svg><use href="#i-info"/></svg><span><b>À propos</b><small>Comment fonctionne AI News Center</small></span></a>
      ${standalone() ? '' : `<button data-install><svg><use href="#i-install"/></svg><span><b>Installer l'application</b><small>Sur ton écran d'accueil</small></span></button>`}
    </nav></div>`;
  $('#drawer').hidden = false; document.body.style.overflow = 'hidden'; $('.d-close').focus();
}
let lastRoute = '';

/* ================= Événements ================= */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-fav],[data-open],[data-close],[data-act],[data-f],[data-mood],[data-idea],[data-lang],[data-len],[data-ai],[data-share],[data-ask-ai]');
  if (!t) return;
  if (t.dataset.fav) {
    e.stopPropagation(); const id = t.dataset.fav, s = stories.find(x => x.id === id) || favs[id];
    if (favs[id]) delete favs[id]; else if (s) favs[id] = s;
    save(LS.favs, favs);
    if (!$('#drawer').hidden) openStory(id);
    const y = scrollY; render(); scrollTo(0, y); return;
  }
  if ('close' in t.dataset) { closeStory(); return; }
  if (t.dataset.askAi !== undefined) { const c = context(); window.AINC_ASSIST?.open(t.dataset.askAi, c); return; }
  if (t.dataset.open) { openStory(t.dataset.open); return; }
  if (t.dataset.ai) { aiSummary(t.dataset.ai); return; }
  if (t.dataset.share) { const s = stories.find(x => x.id === t.dataset.share) || favs[t.dataset.share]; navigator.share?.({title: s.title, url: s.link}).catch(() => {}); return; }
  if (t.dataset.f) {
    fil[t.dataset.f] = t.dataset.v;
    if (t.dataset.f === 'theme' && location.hash.startsWith('#theme/')) { history.replaceState(null, '', t.dataset.v === 'all' ? '#fil' : '#theme/' + t.dataset.v); }
    const y = scrollY; render(); scrollTo(0, y); return;
  }
  if (t.dataset.mood) { prefs.mood = t.dataset.mood; save(LS.prefs, prefs); render(); return; }
  if (t.dataset.lang) { prefs.lang = t.dataset.lang; save(LS.prefs, prefs); render(); return; }
  if (t.dataset.len) { prefs.recapLen = t.dataset.len; save(LS.prefs, prefs); render(); return; }
  if (t.dataset.idea) { const ta = $('#ask'); ta.value = t.dataset.idea; ta.dispatchEvent(new Event('input')); return; }
  const act = t.dataset.act;
  if (act === 'refresh') refresh();
  if (act === 'plus') { e.preventDefault(); plusSheet(); }
  if (act === 'reset-fil') { fil = {theme:'all', type:'all', level:'all', sort:'pertinence', lang:'all', q:''}; if (location.hash.startsWith('#theme/')) location.hash = '#fil'; else render(); }
  if (act === 'apply') { prefs.ask = $('#ask').value.trim(); save(LS.prefs, prefs); location.hash = '#une'; }
  if (act === 'clear-ask') { prefs.ask = ''; save(LS.prefs, prefs); render(); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#drawer').hidden && !e.target.closest?.('.as-root')) closeStory();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-open][role="button"]')) { e.preventDefault(); openStory(e.target.dataset.open); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'q') { fil.q = e.target.value; clearTimeout(window._qt); window._qt = setTimeout(() => { const pos = e.target.selectionStart; render(); const q = $('#q'); q.focus(); q.setSelectionRange(pos, pos); }, 250); }
  if (e.target.id === 'ask') { const bits = askSummary(parseAsk(e.target.value)); $('#understood').textContent = bits.length ? "J'ai compris : " + bits.join(' ; ') + '.' : ''; }
});
addEventListener('hashchange', () => {
  closeStoryIfOpen();
  const r = route(); if (r.name === 'fil' && !r.theme && lastRoute === 'theme') fil.theme = 'all';
  render(); scrollTo(0, 0); $('#main').focus({preventScroll: true});
});
function closeStoryIfOpen(){ if (!$('#drawer').hidden) closeStory(); }
document.querySelectorAll('#refresh,#refreshTop').forEach(b => b.addEventListener('click', refresh));

/* ================= Installation de l'appli ================= */
let installEvt = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function showInstall(){ document.querySelectorAll('[data-install]').forEach(b => b.hidden = standalone()); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; showInstall(); });
addEventListener('appinstalled', () => { installEvt = null; document.querySelectorAll('[data-install]').forEach(b => b.hidden = true); setStatus("L'application est installée. Tu la retrouves sur ton écran d'accueil ou dans le menu Démarrer."); });
async function install(){
  if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice.catch(() => ({})); if (r.outcome === 'accepted') installEvt = null; return; }
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua), android = /Android/.test(ua), firefox = /Firefox/.test(ua), samsung = /SamsungBrowser/.test(ua);
  const steps = ios ? ['Ouvre ce site dans <b>Safari</b>.', 'Touche le bouton <b>Partager</b> (carré avec une flèche vers le haut).', 'Choisis <b>Sur l\'écran d\'accueil</b>, puis <b>Ajouter</b>.']
    : samsung ? ['Touche <b>☰</b> en bas à droite.', 'Choisis <b>Ajouter la page à</b> puis <b>Écran d\'accueil</b>.']
    : firefox && android ? ['Touche <b>⋮</b>.', 'Choisis <b>Installer</b> ou <b>Ajouter à l\'écran d\'accueil</b>.']
    : firefox ? ['Firefox sur ordinateur ne sait pas installer d\'applis web.', 'Ouvre ce site dans <b>Chrome</b> ou <b>Edge</b>, puis touche à nouveau <b>Installer l\'application</b>.']
    : android ? ['Touche <b>⋮</b> en haut à droite de Chrome.', 'Choisis <b>Installer l\'application</b> ou <b>Ajouter à l\'écran d\'accueil</b>.', 'Confirme avec <b>Installer</b>.']
    : ['Clique sur l\'icône <b>écran avec une flèche</b> à droite de la barre d\'adresse, puis <b>Installer</b>.', 'Sinon : menu <b>⋮</b> &gt; <b>Caster, enregistrer et partager</b> &gt; <b>Installer la page en tant qu\'application</b>.', 'Rien ne s\'affiche ? Tape <b>chrome://apps</b>, supprime l\'ancienne appli AI News (clic droit &gt; Supprimer de Chrome), puis recharge cette page avec <b>Ctrl + F5</b>.'];
  lastFocus = document.activeElement;
  $('#drawerPanel').innerHTML = `<div class="d-body" style="padding-top:28px">
    <button class="d-close" data-close aria-label="Fermer"><svg><use href="#i-close"/></svg></button>
    <img src="./icons/logo-256.png" alt="" width="84" height="84">
    <h2 id="dTitle">Installer AI News Center</h2>
    <p style="margin:0;color:var(--muted)">Ton navigateur ne propose pas l'installation en un clic ici. Voici comment faire :</p>
    <section class="d-block"><ol class="steps">${steps.map(s => `<li>${s}</li>`).join('')}</ol></section>
    <div class="actions"><button class="btn holo" data-close>J'ai compris</button></div></div>`;
  $('#drawer').hidden = false; document.body.style.overflow = 'hidden'; $('.d-close').focus();
}
document.addEventListener('click', e => { if (e.target.closest('[data-install]')) install(); });
showInstall();

/* ================= API partagée (assistant, formation, chronologie) ================= */
function context(){
  if (!openId) return null;
  const s = stories.find(x => x.id === openId) || favs[openId]; if (!s) return null;
  return {type:'article', id:s.id, titre:s.title, texte:s.text, source:s.source, link:s.link, level:s.level, cover:s.cover.length};
}
function filSearch(q){ fil = {theme:'all', type:'all', level:'all', sort:'pertinence', lang:'all', q: String(q || '')}; try { sessionStorage.removeItem('ainc-filq'); } catch {} }
try { const fq = sessionStorage.getItem('ainc-filq'); if (fq) filSearch(fq); } catch {}
window.AINC = {stories: () => stories, openStory, render, context, filSearch, THEMES, THEME};

/* ================= Démarrage ================= */
stories = load(LS.items, []);
const t0 = load(LS.time, 0);
if (stories.length) setStatus(`Derniers articles enregistrés (${ago(t0)}). Actualisation en cours…`);
render();
refresh();
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
})();
