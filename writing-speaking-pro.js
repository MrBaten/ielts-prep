(function () {
'use strict';
if (window.__IELTS_WS_PRO_LOADED__) return;
window.__IELTS_WS_PRO_LOADED__ = true;
const STORAGE_AI_KEY = 'ielts-ai-key';
const STORAGE_SPEAKING = 'ielts-pro-speaking';
const STORAGE_WRITING_HIST = 'ielts-pro-writing-history';
const STOP_WORDS = new Set([
'a','an','the','and','or','but','if','then','else','when','at','by','for','with',
'about','against','between','into','through','during','before','after','above','below',
'to','from','up','down','in','out','on','off','over','under','again','further','once',
'here','there','where','why','how','all','any','both','each','few','more','most',
'other','some','such','no','nor','not','only','own','same','so','than','too','very',
's','t','can','will','just','don','should','now','is','am','are','was','were','be',
'been','being','have','has','had','having','do','does','did','doing','would','could',
'ought','i','me','my','myself','we','our','ours','ourselves','you','your','yours',
'yourself','he','him','his','himself','she','her','hers','herself','it','its','itself',
'they','them','their','theirs','themselves','what','which','who','whom','this','that',
'these','those','of','as','until','while','also','because','since','may','might','must',
'shall','one','two','three','first','second','third','however','therefore','thus'
]);
const BASIC_LINKERS = ['and', 'but', 'so', 'also', 'because', 'then'];
const FALLBACK_LINKERS = [
'however','nevertheless','nonetheless','whereas','although','even though','despite',
'in spite of','on the other hand','in contrast','conversely','yet','still',
'furthermore','moreover','in addition','additionally','besides','not only',
'therefore','consequently','as a result','hence','thus','accordingly','for this reason',
'for instance','for example','such as','namely','specifically','in particular',
'in conclusion','to conclude','to summarize','overall','ultimately','in summary',
'firstly','secondly','thirdly','finally','subsequently','meanwhile','simultaneously',
'provided that','unless','assuming that','in order to','so that','due to','owing to'
];
const FALLBACK_ACADEMIC_WORDS = [
'ubiquitous','mitigate','exacerbate','detrimental','beneficial','substantial','significant',
'considerable','predominantly','inevitably','consequently','furthermore','nevertheless',
'infrastructure','sustainable','sustainability','innovation','innovative','allocate',
'allocation','comprehensive','fundamental','contemporary','phenomenon','proliferate',
'proliferation','disparity','disparities','incentive','incentives','implement',
'implementation','vulnerable','resilient','resilience','adversely','alleviate',
'deteriorate','deterioration','facilitate','foster','hinder','impede','jeopardize',
'paramount','pivotal','prevalent','repercussion','repercussions','stringent','viable',
'unprecedented','undermine','correlation','empirical','demographic','urbanization',
'globalization','regulation','legislation','subsidize','subsidies','productivity',
'efficiency','autonomous','obsolete','indispensable','lucrative','pragmatic','ambiguous',
'coherent','compelling','consensus','controversial','curriculum','deprivation',
'diversify','ecological','emissions','ethical','fluctuate','fluctuation','hierarchy',
'hypothesis','ideology','implication','implications','indigenous','inequality',
'integrate','integration','intervention','longevity','marginalize','methodology',
'migration','monetary','negligible','obesity','optimize','paradox','perception',
'persuasive','plausible','polarization','poverty','prioritize','prosperity','rationale',
'reform','rehabilitate','renewable','revenue','scarcity','sedentary','socioeconomic',
'speculate','stagnation','stereotype','stimulus','surplus','tangible','threshold',
'trajectory','transition','transparency','utilization','welfare'
];
const SYNONYM_SUGGESTIONS = {
good: ['beneficial', 'advantageous', 'favorable', 'commendable', 'constructive'],
bad: ['detrimental', 'adverse', 'harmful', 'counterproductive', 'unfavorable'],
important: ['crucial', 'pivotal', 'paramount', 'vital', 'indispensable'],
big: ['substantial', 'considerable', 'significant', 'extensive', 'major'],
small: ['minimal', 'negligible', 'modest', 'marginal', 'limited'],
people: ['individuals', 'citizens', 'residents', 'the public', 'populations'],
many: ['numerous', 'a multitude of', 'a wide range of', 'countless', 'abundant'],
problem: ['issue', 'challenge', 'dilemma', 'obstacle', 'predicament'],
problems: ['issues', 'challenges', 'dilemmas', 'obstacles', 'complications'],
very: ['extremely', 'remarkably', 'considerably', 'profoundly', 'exceptionally'],
thing: ['aspect', 'factor', 'element', 'phenomenon', 'matter'],
things: ['aspects', 'factors', 'elements', 'phenomena', 'considerations'],
make: ['generate', 'produce', 'foster', 'create', 'establish'],
get: ['obtain', 'acquire', 'attain', 'achieve', 'gain'],
use: ['utilize', 'employ', 'adopt', 'apply', 'harness'],
show: ['demonstrate', 'illustrate', 'indicate', 'reveal', 'highlight'],
think: ['contend', 'maintain', 'argue', 'believe', 'assert'],
say: ['state', 'assert', 'claim', 'emphasize', 'suggest'],
help: ['assist', 'facilitate', 'support', 'enable', 'contribute to'],
change: ['transform', 'alter', 'modify', 'shift', 'reform'],
increase: ['escalate', 'surge', 'expand', 'rise', 'grow'],
decrease: ['decline', 'diminish', 'plummet', 'reduce', 'curb'],
society: ['community', 'the public', 'modern civilization', 'the wider population'],
government: ['authorities', 'policymakers', 'the state', 'public officials'],
technology: ['digital innovation', 'modern advancements', 'automation', 'tech tools'],
education: ['schooling', 'academic instruction', 'higher learning', 'pedagogy'],
environment: ['ecosystem', 'natural surroundings', 'biosphere', 'ecological health'],
money: ['funding', 'financial resources', 'capital', 'expenditure', 'revenue'],
work: ['employment', 'occupation', 'profession', 'labor', 'career'],
time: ['duration', 'period', 'era', 'schedule', 'interval'],
different: ['diverse', 'distinct', 'varied', 'contrasting', 'disparate'],
better: ['superior', 'more effective', 'enhanced', 'improved', 'preferable'],
worse: ['more severe', 'inferior', 'deteriorating', 'more detrimental'],
hard: ['challenging', 'arduous', 'demanding', 'complex', 'daunting'],
easy: ['straightforward', 'effortless', 'accessible', 'uncomplicated'],
fast: ['rapid', 'swift', 'accelerated', 'prompt'],
new: ['novel', 'emerging', 'contemporary', 'innovative', 'modern'],
old: ['traditional', 'outdated', 'established', 'elderly', 'conventional'],
young: ['youthful', 'adolescent', 'younger generations', 'juvenile'],
children: ['youth', 'minors', 'young learners', 'offspring', 'adolescents'],
country: ['nation', 'state', 'region', 'homeland'],
world: ['globe', 'international community', 'planet', 'worldwide'],
really: ['genuinely', 'significantly', 'markedly', 'truly', 'substantially'],
lot: ['a great deal', 'a substantial amount', 'considerable', 'extensive']
};
const COMPLEX_MARKERS = [
'although', 'though', 'even though', 'whereas', 'while', 'which', 'who', 'whom',
'whose', 'despite', 'in spite of', 'because', 'since', 'unless', 'provided that',
'if', 'whether', 'whenever', 'wherever', 'not only', 'nevertheless', 'nonetheless',
'consequently', 'whereby', 'albeit', 'inasmuch as', 'assuming that', 'even if'
];
const FILLER_WORDS = [
'um', 'uh', 'er', 'ah', 'hmm', 'like', 'you know', 'basically',
'actually', 'literally', 'sort of', 'kind of', 'i mean', 'well'
];
const EXTRA_P3_PROBES = [
'Why do you think that is?',
'How might this change in the future?',
'Do you think older generations view this differently?',
'What role should governments or schools play in addressing this?',
'Are there any potential drawbacks or unintended consequences to that?',
'How does the situation in your country compare with other parts of the world?'
];
const FALLBACK_PART1 = [
{ topic: 'Work & Studies', qs: ['Do you work or are you a student?', 'What do you enjoy most about your daily routine?', 'Would you like to change your career or field of study in the future?'] },
{ topic: 'Hometown & Living', qs: ['Where is your hometown, and what is it known for?', 'Has your hometown changed much since you were a child?', 'Do you think it is a good place for young people to live?'] },
{ topic: 'Technology & Daily Life', qs: ['How often do you use your smartphone during the day?', 'Which app or website do you find most useful?', 'Do you think people rely too heavily on technology nowadays?'] },
{ topic: 'Free Time & Hobbies', qs: ['How do you usually spend your weekends?', 'Have your hobbies changed since you were younger?', 'Do you prefer indoor or outdoor activities?'] }
];
const FALLBACK_PART2 = [
{ title: 'A skill you learned that took a long time', prompt: 'Describe a useful skill you learned that took you a long time to master.', bullets: ['What the skill is', 'How and where you learned it', 'Why it took a long time to master', 'And explain how this skill has benefited your life'], p3: ['What practical skills should schools prioritize teaching children today?', 'Do you think online tutorials can fully replace in-person teachers?', 'Why do some people give up easily when learning something difficult?', 'How has technology changed the skills employers value most?'] },
{ title: 'A place in your city that needs improvement', prompt: 'Describe a public place in your city or town that you think could be improved.', bullets: ['Where this place is', 'What it is currently like', 'What improvements you would suggest', 'And explain how these changes would benefit local residents'], p3: ['Why are well-maintained public spaces important for urban communities?', 'Should city budgets prioritize public parks or transportation infrastructure?', 'How can local residents be encouraged to take better care of public areas?', 'How do you think cities will be designed differently in fifty years?'] }
];
function escHtml(str) {
return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function roundIeltsBand(val) {
const num = val == null || val === '' ? NaN : Number(val);
const clamped = isFinite(num) ? Math.max(0, Math.min(9.0, num)) : 5.0;
return Math.round(clamped * 2) / 2;
}
function formatBand(val) {
if (val == null) return '–';
const n = roundIeltsBand(val);
return Number.isInteger(n) ? n.toFixed(1) : String(n);
}
function formatMMSS(sec) {
const s = Math.max(0, Math.floor(sec));
const m = Math.floor(s / 60);
const r = s % 60;
return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}
function readStorage(key, fallback) {
try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (_) { return fallback; }
}
function writeStorage(key, value) {
try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
}
function debounce(fn, ms) {
let timer = null;
return function () { const ctx = this, args = arguments; clearTimeout(timer); timer = setTimeout(() => fn.apply(ctx, args), ms); };
}
function activeHash() {
return (window.location.hash || '').replace(/^#/, '').split('?')[0].trim().toLowerCase() || 'today';
}
function getAcademicVocabSet() {
const map = new Map();
FALLBACK_ACADEMIC_WORDS.forEach((w) => map.set(w.toLowerCase(), w.toLowerCase()));
const sources = [];
if (window.IELTS_DATA && Array.isArray(window.IELTS_DATA.CARDS)) sources.push(window.IELTS_DATA.CARDS);
if (window.IELTS_X8 && Array.isArray(window.IELTS_X8.CARDS)) sources.push(window.IELTS_X8.CARDS);
sources.forEach((arr) => {
arr.forEach((item) => {
if (!item) return;
let raw = '';
if (typeof item === 'string') raw = item;
else if (Array.isArray(item)) raw = item[1] || item[0] || '';
else raw = item.w || item.word || item.term || item.front || item.vocab || item.headword || '';
const cleaned = String(raw).trim().toLowerCase().replace(/\s*\([^)]*\)/g, '');
if (cleaned && cleaned.length >= 4 && !STOP_WORDS.has(cleaned)) map.set(cleaned, cleaned);
});
});
return map;
}
function getLinkersList() {
const set = new Set(FALLBACK_LINKERS.map((s) => s.toLowerCase()));
const rawLinkers = window.IELTS_DATA && window.IELTS_DATA.LINKERS;
const addToken = (s) => {
if (typeof s !== 'string') return;
s.split(/[,;/]/).forEach((part) => {
const c = part.trim().toLowerCase().replace(/[.!?]+$/, '');
if (c && c.length >= 3) set.add(c);
});
};
if (Array.isArray(rawLinkers)) {
rawLinkers.forEach((item) => {
if (typeof item === 'string') addToken(item);
else if (item && typeof item === 'object') {
if (item.word) addToken(item.word);
if (item.phrase) addToken(item.phrase);
if (item.w) addToken(item.w);
if (Array.isArray(item.items)) item.items.forEach(addToken);
if (Array.isArray(item.list)) item.list.forEach(addToken);
if (Array.isArray(item.words)) item.words.forEach(addToken);
if (Array.isArray(item.examples)) item.examples.forEach(addToken);
}
});
} else if (rawLinkers && typeof rawLinkers === 'object') {
Object.values(rawLinkers).forEach((val) => {
if (Array.isArray(val)) val.forEach((x) => addToken(typeof x === 'string' ? x : (x && (x.word || x.w || x.phrase))));
});
}
return Array.from(set).sort((a, b) => b.length - a.length);
}
function collectPart1Topics() {
const out = [], seen = new Set();
const ingest = (arr) => {
if (!Array.isArray(arr)) return;
arr.forEach((item) => {
if (!item) return;
const topic = item.topic || item.title || item.name || item.cat || 'General';
const qs = item.qs || item.questions || item.q || item.items || [];
const cleanQs = (Array.isArray(qs) ? qs : [qs]).map((q) => (typeof q === 'string' ? q.trim() : (q && (q.q || q.text || q.question)) || '')).filter(Boolean);
if (cleanQs.length && !seen.has(topic)) { seen.add(topic); out.push({ topic, qs: cleanQs }); }
});
};
if (window.IELTS_DATA) ingest(window.IELTS_DATA.PART1);
if (window.IELTS_X8) ingest(window.IELTS_X8.PART1);
return out.length >= 2 ? out : FALLBACK_PART1;
}
function collectPart2Cards() {
const out = [], seen = new Set();
const ingest = (arr) => {
if (!Array.isArray(arr)) return;
arr.forEach((item) => {
if (!item) return;
const title = item.title || item.topic || item.cue || item.prompt || 'Speaking Cue Card';
const prompt = item.prompt || item.cue || item.q || title;
let bullets = Array.isArray(item.say) ? item.say.slice()
: Array.isArray(item.bullets) ? item.bullets.slice()
: Array.isArray(item.points) ? item.points.slice()
: Array.isArray(item.prompts) ? item.prompts.slice() : [];
if (item.explain) bullets.push('and explain ' + item.explain);
const rawP3 = item.p3 || item.part3 || item.followups || item.p3Questions || [];
const p3 = (Array.isArray(rawP3) ? rawP3 : [rawP3]).map((q) => (typeof q === 'string' ? q.trim() : (q && (q.q || q.text || q.question)) || '')).filter(Boolean);
const key = String(title).toLowerCase().slice(0, 60);
if (!seen.has(key)) { seen.add(key); out.push({ title: String(title), prompt: String(prompt), bullets: bullets.map(String), p3 }); }
});
};
if (window.IELTS_DATA) ingest(window.IELTS_DATA.PART2);
if (window.IELTS_X8) ingest(window.IELTS_X8.PART2);
return out.length ? out : FALLBACK_PART2;
}
function detectWritingTask() {
const activeBtn = document.querySelector('[data-act="wTask"][aria-pressed="true"]');
if (activeBtn) {
const hint = ((activeBtn.dataset && (activeBtn.dataset.n || activeBtn.dataset.val || activeBtn.dataset.task || activeBtn.dataset.id)) || activeBtn.textContent || '').toLowerCase();
if (hint.includes('1') || hint.includes('task 1') || hint.includes('t1')) return 1;
if (hint.includes('2') || hint.includes('task 2') || hint.includes('t2')) return 2;
}
return 2;
}
function getEssayText() {
const box = document.getElementById('essayBox');
if (!box) return '';
return typeof box.value === 'string' ? box.value : (box.textContent || '');
}
function getWritingPromptText() {
const selectors = ['#view .prompt', '#write #wPrompt', '#write .w-prompt', '[data-role="prompt"]', '.prompt-text', '.prompt-box', '.prompt-card', '#view blockquote'];
for (let i = 0; i < selectors.length; i++) {
const el = document.querySelector(selectors[i]);
if (el && el.textContent && el.textContent.trim().length > 15) return el.textContent.trim();
}
return '(No specific prompt detected in view)';
}
function tokenizeWords(text) {
const matches = String(text || '').toLowerCase().match(/[a-z]+(?:['’-][a-z]+)*/g);
return matches ? matches.map((w) => w.replace(/’/g, "'")) : [];
}
function splitSentences(text) {
const cleaned = String(text || '').replace(/\b(e\.g|i\.e|Mr|Mrs|Ms|Dr|Prof|St|vs|etc|U\.S|U\.K)\./gi, '$1<DOT>').replace(/\n+/g, '. ');
return cleaned.split(/[.!?]+/).map((s) => s.replace(/<DOT>/g, '.').trim()).filter((s) => tokenizeWords(s).length >= 2);
}
function computeMATTR(words, windowSize) {
if (!words.length) return 0;
if (words.length <= windowSize) return new Set(words).size / words.length;
let sum = 0;
const count = words.length - windowSize + 1;
for (let i = 0; i < count; i++) sum += new Set(words.slice(i, i + windowSize)).size / windowSize;
return sum / count;
}
function analyzeEssayOffline(rawText, taskNum) {
const text = String(rawText || '').trim();
const targetWords = taskNum === 1 ? 150 : 250;
const words = tokenizeWords(text);
const wordCount = words.length;
const rawParas = text ? text.split(/\n\s*\n+/).map((p) => p.trim()).filter(Boolean) : [];
const lineParas = rawParas.length <= 1 && text.includes('\n') ? text.split(/\n+/).map((p) => p.trim()).filter(Boolean) : rawParas;
const paraCount = text ? Math.max(1, lineParas.length) : 0;
const singleBlockWarning = wordCount >= 100 && paraCount === 1;
const uniqueWords = new Set(words);
const rawTTR = wordCount ? uniqueWords.size / wordCount : 0;
const mattr = computeMATTR(words, 50);
const vocabMap = getAcademicVocabSet();
const lowerText = ' ' + text.toLowerCase() + ' ';
const vocabHits = [], vocabSeen = new Set();
vocabMap.forEach((display, key) => {
if (vocabSeen.has(key)) return;
if (key.includes(' ')) {
if (lowerText.includes(' ' + key + ' ') || lowerText.includes(key)) { vocabSeen.add(key); vocabHits.push(display); }
} else {
const base = key.length >= 5 ? key.replace(/(e|y)$/, '') : key;
const re = new RegExp(`\\b${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:s|es|ed|d|ing|ly)?\\b`, 'i');
if (re.test(text)) { vocabSeen.add(key); vocabHits.push(display); }
else if (base.length >= 5 && base !== key) {
const reStem = new RegExp(`\\b${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:ies|ied|ing|ed|s)\\b`, 'i');
if (reStem.test(text)) { vocabSeen.add(key); vocabHits.push(display); }
}
}
});
const linkersList = getLinkersList();
const linkerHits = [];
linkersList.forEach((lk) => {
const escaped = lk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const m = text.match(new RegExp(`\\b${escaped}\\b`, 'gi'));
if (m && m.length) linkerHits.push({ phrase: lk, count: m.length });
});
const basicCounts = {};
let basicTotal = 0;
BASIC_LINKERS.forEach((b) => {
const m = text.match(new RegExp(`\\b${b}\\b`, 'gi'));
const c = m ? m.length : 0;
if (c > 0) { basicCounts[b] = c; basicTotal += c; }
});
const basicRatio = wordCount ? basicTotal / wordCount : 0;
const basicOverReliance = wordCount >= 80 && (basicRatio > 0.065 || (basicTotal >= 8 && linkerHits.length < 3));
const freq = {};
words.forEach((w) => { if (w.length < 3 || STOP_WORDS.has(w)) return; freq[w] = (freq[w] || 0) + 1; });
const overused = Object.entries(freq).filter(([, count]) => count >= 4).sort((a, b) => b[1] - a[1]).slice(0, 12)
.map(([word, count]) => ({ word, count, synonyms: SYNONYM_SUGGESTIONS[word] || SYNONYM_SUGGESTIONS[word.replace(/s$/, '')] || [] }));
const sentences = splitSentences(text);
const sentCount = sentences.length;
const sentLengths = sentences.map((s) => tokenizeWords(s).length);
const avgSentLen = sentCount ? sentLengths.reduce((a, b) => a + b, 0) / sentCount : 0;
let shortSent = 0, medSent = 0, longSent = 0, complexSentCount = 0;
const complexMarkersFound = new Set();
sentences.forEach((s, idx) => {
const len = sentLengths[idx];
if (len < 12) shortSent++; else if (len <= 22) medSent++; else longSent++;
let isComplex = false;
COMPLEX_MARKERS.forEach((mk) => {
if (new RegExp(`\\b${mk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(s)) { isComplex = true; complexMarkersFound.add(mk); }
});
if (isComplex) complexSentCount++;
});
const complexPct = sentCount ? Math.round((complexSentCount / sentCount) * 100) : 0;
let tr = 5.0;
if (wordCount >= targetWords) tr += 1.5; else if (wordCount >= targetWords * 0.8) tr += 0.5; else if (wordCount < targetWords * 0.5) tr -= 1.0;
if (paraCount >= 4 && paraCount <= 5) tr += 1.0; else if (paraCount >= 3) tr += 0.5; else if (singleBlockWarning) tr -= 0.5;
if (wordCount >= targetWords + 40 && paraCount >= 4) tr += 0.5;
let cc = 5.0;
if (paraCount >= 4 && paraCount <= 5) cc += 1.0; else if (paraCount >= 3) cc += 0.5;
if (linkerHits.length >= 6) cc += 1.5; else if (linkerHits.length >= 3) cc += 1.0; else if (linkerHits.length >= 1) cc += 0.5;
if (basicOverReliance) cc -= 0.5;
let lr = 5.0;
if (mattr >= 0.76) lr += 1.0; else if (mattr >= 0.68) lr += 0.5;
if (vocabHits.length >= 10) lr += 1.5; else if (vocabHits.length >= 5) lr += 1.0; else if (vocabHits.length >= 2) lr += 0.5;
if (overused.length >= 4) lr -= 0.5;
const avgWordLen = wordCount ? words.reduce((a, w) => a + w.length, 0) / wordCount : 0;
if (avgWordLen >= 5.2) lr += 0.5;
let gra = 5.0;
if (complexPct >= 50 && complexMarkersFound.size >= 4) gra += 1.5; else if (complexPct >= 30 && complexMarkersFound.size >= 2) gra += 1.0; else if (complexPct >= 15) gra += 0.5;
if (shortSent > 0 && medSent > 0 && longSent > 0) gra += 1.0; else if ((medSent > 0 && longSent > 0) || (shortSent > 0 && medSent > 0)) gra += 0.5;
if (avgSentLen >= 14 && avgSentLen <= 24) gra += 0.5;
let cap = wordCount < 40 ? 4.5 : wordCount < 100 ? 5.5 : 8.5;
const allWords = String(text || '').toLowerCase().match(/[a-z']+/g) || [];
const variety = allWords.length ? new Set(allWords).size / allWords.length : 0;
if (allWords.length <= 20) cap = Math.min(cap, 1);
else if (allWords.length >= 50 && variety < 0.1) cap = Math.min(cap, 1);
else if (allWords.length >= 50 && variety < 0.2) cap = Math.min(cap, 2.5);
else if (allWords.length >= 50 && variety < 0.3) cap = Math.min(cap, 4);
const bands = { TR: roundIeltsBand(Math.min(cap, tr)), CC: roundIeltsBand(Math.min(cap, cc)), LR: roundIeltsBand(Math.min(cap, lr)), GRA: roundIeltsBand(Math.min(cap, gra)) };
bands.overall = roundIeltsBand((bands.TR + bands.CC + bands.LR + bands.GRA) / 4);
return { taskNum, targetWords, wordCount, paraCount, singleBlockWarning, rawTTR: Math.round(rawTTR * 100), mattr: Math.round(mattr * 100), vocabHits, linkerHits, basicCounts, basicTotal, basicOverReliance, overused, sentCount, avgSentLen: Math.round(avgSentLen * 10) / 10, shortSent, medSent, longSent, complexPct, complexMarkersFound: Array.from(complexMarkersFound), bands };
}
function getAiConfig() {
const cfg = readStorage(STORAGE_AI_KEY, null);
if (!cfg || typeof cfg !== 'object') return null;
const key = String(cfg.key || '').trim();
const provider = String(cfg.provider || 'openrouter').toLowerCase();
return key ? { provider, key } : null;
}
function extractJsonPayload(text) {
const raw = String(text || '').trim();
const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
const candidate = fenced ? fenced[1].trim() : raw;
const start = candidate.indexOf('{'), end = candidate.lastIndexOf('}');
if (start === -1 || end === -1 || end <= start) throw new Error('AI response did not contain valid JSON.');
return JSON.parse(candidate.slice(start, end + 1));
}
async function requestAiRubric(essay, promptText, taskNum) {
const cfg = getAiConfig();
if (!cfg) throw new Error('NO_KEY');
const systemPrompt = 'You are a senior certified IELTS Writing examiner. Evaluate the candidate essay strictly against the official 4 IELTS Writing Band Descriptors (TR/TA, CC, LR, GRA). Respond ONLY with valid JSON matching this exact schema (no markdown commentary outside JSON): {"overall":7.0,"TR":{"band":7.0,"strengths":["..."],"weaknesses":["..."]},"CC":{"band":7.0,"strengths":["..."],"weaknesses":["..."]},"LR":{"band":6.5,"strengths":["..."],"weaknesses":["..."]},"GRA":{"band":7.0,"strengths":["..."],"weaknesses":["..."]},"rewrites":[{"original":"exact weak sentence from essay","improved":"Band 8.5+ upgraded version","reason":"concise explanation of lexical/grammatical/cohesion upgrade"}]}. Provide 3 to 5 high-impact sentence-by-sentence rewrites taken directly from the essay.';
const userPrompt = `IELTS Academic Writing Task ${taskNum}\nPrompt: ${promptText}\n\nCandidate Essay (${tokenizeWords(essay).length} words):\n${essay}`;
if (cfg.provider === 'anthropic') {
const models = ['claude-sonnet-4-20250514', 'claude-sonnet-5-5', 'claude-3-5-sonnet-20241022'];
let lastErr = null;
for (let i = 0; i < models.length; i++) {
try {
const res = await fetch('https://api.anthropic.com/v1/messages', {
method: 'POST',
headers: { 'content-type': 'application/json', 'x-api-key': cfg.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
body: JSON.stringify({ model: models[i], max_tokens: 1800, temperature: 0.2, system: systemPrompt, messages: [{ role: 'user', content: userPrompt }] })
});
if (!res.ok) {
const errTxt = await res.text().catch(() => '');
if (res.status === 404 || errTxt.toLowerCase().includes('model')) { lastErr = new Error(`Model ${models[i]} unavailable (${res.status})`); continue; }
throw new Error(`Anthropic API error ${res.status}: ${errTxt.slice(0, 180)}`);
}
const data = await res.json();
return extractJsonPayload((data.content && data.content[0] && data.content[0].text) || '');
} catch (err) { lastErr = err; if (!String(err.message || '').includes('unavailable')) throw err; }
}
throw lastErr || new Error('Anthropic request failed.');
}
const orModels = ['anthropic/claude-sonnet-4', 'anthropic/claude-3.5-sonnet'];
let lastOrErr = null;
for (let i = 0; i < orModels.length; i++) {
try {
const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
method: 'POST',
headers: { 'content-type': 'application/json', 'authorization': `Bearer ${cfg.key}`, 'HTTP-Referer': window.location.href || 'https://ielts-prep.local', 'X-Title': 'IELTS Prep Writing Rubric Pro' },
body: JSON.stringify({ model: orModels[i], temperature: 0.2, max_tokens: 1800, messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }] })
});
if (!res.ok) {
const errTxt = await res.text().catch(() => '');
if (res.status === 404 || errTxt.toLowerCase().includes('model')) { lastOrErr = new Error(`OpenRouter model ${orModels[i]} unavailable (${res.status})`); continue; }
throw new Error(`OpenRouter API error ${res.status}: ${errTxt.slice(0, 180)}`);
}
const data = await res.json();
return extractJsonPayload((data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '');
} catch (err) { lastOrErr = err; if (!String(err.message || '').includes('unavailable')) throw err; }
}
throw lastOrErr || new Error('OpenRouter request failed.');
}
function updateAiSection(panel) {
const hasKey = !!getAiConfig();
const section = panel.querySelector('.ws-ai-section');
if (section) section.classList.toggle('ws-no-key', !hasKey);
}
function aiErrorText(err) {
const msg = String((err && err.message) || '');
const code = (msg.match(/error (\d{3})/) || [])[1];
if (code === '401' || code === '403') return 'Your API key was not accepted. Check it in Settings.';
if (code === '402') return 'Your AI account has no credit left.';
if (code === '429') return 'Too many requests. Wait a minute and try again.';
if (!navigator.onLine || /failed to fetch|networkerror|load failed/i.test(msg)) return 'Check your internet connection and try again.';
return 'Please try again. If it keeps failing, check your key in Settings.';
}
function renderWritingAnalysis(panel) {
const outEl = panel.querySelector('#wsOfflineOut');
const taskBadge = panel.querySelector('#wsTaskBadge');
if (!outEl) return;
const taskNum = detectWritingTask();
const essay = getEssayText();
if (taskBadge) taskBadge.textContent = `Task ${taskNum} · Target ${taskNum === 1 ? '150+' : '250+'} words`;
const r = analyzeEssayOffline(essay, taskNum);
const isEmpty = r.wordCount === 0;
panel.classList.toggle('ws-is-empty', isEmpty);
updateAiSection(panel);
if (isEmpty) {
outEl.innerHTML = `<p class="ws-empty">Write or paste your Task ${taskNum} essay above to check it.</p>`;
return;
}
const wcPct = Math.min(100, Math.round((r.wordCount / r.targetWords) * 100));
const wcState = r.wordCount >= r.targetWords ? 'good' : r.wordCount >= r.targetWords * 0.75 ? 'warn' : 'bad';
const paraState = r.paraCount >= 4 && r.paraCount <= 5 ? 'good' : r.paraCount >= 3 ? 'warn' : 'bad';
const totalSents = Math.max(1, r.sentCount);
const shortPct = Math.round((r.shortSent / totalSents) * 100);
const medPct = Math.round((r.medSent / totalSents) * 100);
const longPct = Math.max(0, 100 - shortPct - medPct);
const vocabChips = r.vocabHits.length ? r.vocabHits.slice(0, 24).map((w) => `<span class="ws-vocab-chip">${escHtml(w)}</span>`).join('') : '<span class="ws-muted-note">None found yet. Try a few more exact, formal words.</span>';
const linkerChips = r.linkerHits.length ? r.linkerHits.slice(0, 18).map((l) => `<span class="ws-linker-chip">${escHtml(l.phrase)} <em>×${l.count}</em></span>`).join('') : '<span class="ws-muted-note">None found yet. Try words like <em>however, furthermore, whereas</em>.</span>';
const overusedHtml = r.overused.length ? r.overused.map((item) => `<div class="ws-overused-chip"><span class="ws-overused-word">${escHtml(item.word)} <strong>×${item.count}</strong></span>${item.synonyms.length ? `<span class="ws-overused-syns">Try: ${escHtml(item.synonyms.slice(0, 4).join(', '))}</span>` : '<span class="ws-overused-syns">Use another word or a pronoun</span>'}</div>`).join('') : '<span class="ws-muted-note">No word is repeated 4 or more times. Good.</span>';
const basicWarnHtml = r.basicOverReliance ? `<div class="ws-warn-banner"><strong>Linking words:</strong> You use many simple ones (${Object.entries(r.basicCounts).map(([k, v]) => `"${k}" ×${v}`).join(', ')}). Change some to <em>however, whereas, furthermore, consequently</em>.</div>` : '';
const singleBlockHtml = r.singleBlockWarning ? `<div class="ws-warn-banner ws-warn-bad"><strong>Add paragraphs:</strong> Your ${r.wordCount} words are in one block. Use 4–5 paragraphs: introduction, 2–3 body paragraphs, conclusion. Leave an empty line between them.</div>` : '';
outEl.innerHTML = `<div class="ws-band-strip"><div class="ws-band-overall"><span class="ws-band-label">Estimated band</span><strong class="ws-band-num">${formatBand(r.bands.overall)}</strong></div><div class="ws-band-pills"><div class="ws-band-pill"><span>${taskNum === 1 ? 'TA' : 'TR'}</span><strong>${formatBand(r.bands.TR)}</strong></div><div class="ws-band-pill"><span>CC</span><strong>${formatBand(r.bands.CC)}</strong></div><div class="ws-band-pill"><span>LR</span><strong>${formatBand(r.bands.LR)}</strong></div><div class="ws-band-pill"><span>GRA</span><strong>${formatBand(r.bands.GRA)}</strong></div></div><span class="ws-disclaimer">A rough guess from word and sentence patterns, not an IELTS score. TR/TA = task, CC = coherence and cohesion, LR = vocabulary, GRA = grammar.</span></div>${singleBlockHtml}${basicWarnHtml}<div class="ws-metrics-grid"><div class="ws-metric-card"><div class="ws-metric-top"><span class="ws-metric-title">Length and paragraphs</span><span class="ws-pill ws-pill-${wcState}">${r.wordCount} / ${r.targetWords}+</span></div><div class="ws-progress-track"><div class="ws-progress-fill ws-fill-${wcState}" style="width:${wcPct}%"></div></div><div class="ws-metric-meta"><span>Paragraphs: <strong class="ws-txt-${paraState}">${r.paraCount}</strong> (aim for 4–5)</span><span>${r.wordCount >= r.targetWords ? 'Long enough' : `${r.targetWords - r.wordCount} more words needed`}</span></div></div><div class="ws-metric-card"><div class="ws-metric-top"><span class="ws-metric-title">Word variety</span><span class="ws-pill ws-pill-${r.mattr >= 72 ? 'good' : r.mattr >= 62 ? 'warn' : 'bad'}">${r.mattr}%</span></div><div class="ws-metric-meta"><span>Different words: <strong>${r.rawTTR}%</strong></span><span>Academic words: <strong>${r.vocabHits.length}</strong></span></div></div><div class="ws-metric-card"><div class="ws-metric-top"><span class="ws-metric-title">Sentence variety</span><span class="ws-pill ws-pill-${r.complexPct >= 40 ? 'good' : r.complexPct >= 20 ? 'warn' : 'bad'}">${r.complexPct}% complex</span></div><div class="ws-sentence-bar" aria-hidden="true"><span class="ws-sb-short" style="width:${shortPct}%"></span><span class="ws-sb-med" style="width:${medPct}%"></span><span class="ws-sb-long" style="width:${longPct}%"></span></div><div class="ws-metric-meta"><span>Average: <strong>${r.avgSentLen}</strong> words (${r.sentCount} sentences)</span><span>Short ${r.shortSent} · Medium ${r.medSent} · Long ${r.longSent}</span></div></div></div><div class="ws-detail-blocks"><div class="ws-detail-block"><div class="ws-detail-head"><span>Academic words you used (${r.vocabHits.length})</span></div><div class="ws-chips">${vocabChips}</div></div><div class="ws-detail-block"><div class="ws-detail-head"><span>Linking words (${r.linkerHits.length} different)</span></div><div class="ws-chips">${linkerChips}</div></div><div class="ws-detail-block"><div class="ws-detail-head"><span>Words you repeat (4 or more times)</span></div><div class="ws-overused-list">${overusedHtml}</div></div></div>`;
}
function renderAiResult(container, data, taskNum) {
const critLabels = { TR: taskNum === 1 ? 'Task Achievement (TA)' : 'Task Response (TR)', CC: 'Coherence & Cohesion (CC)', LR: 'Lexical Resource (LR)', GRA: 'Grammatical Range & Accuracy (GRA)' };
const critHtml = ['TR', 'CC', 'LR', 'GRA'].map((code) => {
const c = data[code] || {};
const band = c.band != null ? formatBand(c.band) : '—';
const strengths = Array.isArray(c.strengths) ? c.strengths : (c.strengths ? [c.strengths] : []);
const weaknesses = Array.isArray(c.weaknesses) ? c.weaknesses : (c.weaknesses ? [c.weaknesses] : []);
return `<div class="ws-ai-crit"><div class="ws-ai-crit-head"><strong>${escHtml(critLabels[code])}</strong><span class="ws-ai-band-badge">Band ${escHtml(band)}</span></div>${strengths.length ? `<div class="ws-ai-list ws-ai-str"><span>Strengths</span><ul>${strengths.map((s) => `<li>${escHtml(s)}</li>`).join('')}</ul></div>` : ''}${weaknesses.length ? `<div class="ws-ai-list ws-ai-wk"><span>To improve</span><ul>${weaknesses.map((w) => `<li>${escHtml(w)}</li>`).join('')}</ul></div>` : ''}</div>`;
}).join('');
const rewrites = Array.isArray(data.rewrites) ? data.rewrites : [];
const rewritesHtml = rewrites.length ? rewrites.map((rw, idx) => `<div class="ws-rewrite-card"><div class="ws-rewrite-num">Sentence ${idx + 1}</div><div class="ws-diff-orig"><span>Your sentence</span><p>${escHtml(rw.original || '')}</p></div><div class="ws-diff-imp"><span>Better version</span><p>${escHtml(rw.improved || '')}</p></div>${rw.reason ? `<div class="ws-diff-reason"><strong>Why it is better:</strong> ${escHtml(rw.reason)}</div>` : ''}</div>`).join('') : '<div class="ws-muted-note">No improved sentences were returned.</div>';
container.innerHTML = `<div class="ws-ai-result"><div class="ws-ai-overall-bar"><div><span class="ws-band-label">AI estimated band</span><div class="ws-muted-note">Task ${taskNum} · Four marking criteria. An estimate, not an IELTS score.</div></div><div class="ws-ai-overall-score">Band <strong>${formatBand(data.overall)}</strong></div></div><div class="ws-ai-grid">${critHtml}</div><div class="ws-rewrite-section"><div class="ws-detail-head"><span>Better versions of your sentences</span></div><div class="ws-rewrite-list">${rewritesHtml}</div></div></div>`;
}
function injectWritingAnalyzer() {
const writeSection = document.getElementById('write') || (activeHash() === 'write' ? document.getElementById('view') : null);
if (!writeSection) return;
if (document.getElementById('wsRubricPanel')) return;
const anchor = document.getElementById('essayStats') || document.getElementById('essayBox');
if (!anchor || !anchor.parentNode) return;
const panel = document.createElement('section');
panel.id = 'wsRubricPanel';
panel.className = 'ws-panel';
panel.setAttribute('aria-label', 'Check my writing');
panel.innerHTML = `<div class="ws-header"><div><h3 class="ws-title">Check my writing</h3><span id="wsTaskBadge" class="ws-task-badge">Task 2 · Target 250+ words</span></div><button type="button" class="ws-btn-secondary" id="wsAnalyzeBtn">Check again</button></div><div id="wsOfflineOut"></div><div class="ws-ai-section"><p class="ws-ai-nokey">AI marking needs your own API key. <a href="#settings">Open Settings</a></p><div class="ws-ai-bar"><button type="button" class="ws-ai-btn" id="wsAiBtn">Get AI band estimate and better sentences</button><span id="wsAiStatus" class="ws-ai-status" role="status"></span></div><div id="wsAiOut" aria-live="polite"></div></div>`;
anchor.parentNode.insertBefore(panel, anchor.nextSibling);
const runLive = debounce(() => renderWritingAnalysis(panel), 220);
const essayBox = document.getElementById('essayBox');
if (essayBox && !essayBox.dataset.wsBound) {
essayBox.dataset.wsBound = '1';
essayBox.addEventListener('input', runLive);
essayBox.addEventListener('change', runLive);
}
writeSection.querySelectorAll('[data-act="wTask"]').forEach((btn) => {
if (!btn.dataset.wsBound) {
btn.dataset.wsBound = '1';
btn.addEventListener('click', () => setTimeout(() => renderWritingAnalysis(panel), 60));
}
});
panel.querySelector('#wsAnalyzeBtn').addEventListener('click', () => renderWritingAnalysis(panel));
panel.querySelector('#wsAiBtn').addEventListener('click', async () => {
const aiOut = panel.querySelector('#wsAiOut');
const aiStatus = panel.querySelector('#wsAiStatus');
const aiBtn = panel.querySelector('#wsAiBtn');
const essay = getEssayText().trim();
const taskNum = detectWritingTask();
const cfg = getAiConfig();
if (!cfg) {
updateAiSection(panel);
return;
}
if (tokenizeWords(essay).length < 40) {
aiOut.innerHTML = '<div class="ws-ai-callout">Write at least <strong>40 words</strong> first, then try again.</div>';
return;
}
aiBtn.disabled = true;
aiStatus.textContent = `Sending your essay to ${cfg.provider === 'anthropic' ? 'Anthropic' : 'OpenRouter'}…`;
aiOut.innerHTML = '<div class="ws-loading">Reading your essay. This can take a minute…</div>';
try {
const result = await requestAiRubric(essay, getWritingPromptText(), taskNum);
renderAiResult(aiOut, result, taskNum);
aiStatus.textContent = 'Done';
const hist = readStorage(STORAGE_WRITING_HIST, []);
hist.unshift({ date: new Date().toISOString(), task: taskNum, words: tokenizeWords(essay).length, overall: roundIeltsBand(result.overall), TR: result.TR && result.TR.band, CC: result.CC && result.CC.band, LR: result.LR && result.LR.band, GRA: result.GRA && result.GRA.band });
writeStorage(STORAGE_WRITING_HIST, hist.slice(0, 10));
} catch (err) {
aiStatus.textContent = '';
aiOut.innerHTML = `<div class="ws-ai-callout ws-callout-err" role="alert"><strong>AI marking did not work.</strong> ${escHtml(aiErrorText(err))} <a href="#settings">Open Settings</a></div>`;
} finally {
aiBtn.disabled = false;
}
});
renderWritingAnalysis(panel);
}
function pickBestEnglishVoice() {
if (!('speechSynthesis' in window)) return null;
const voices = window.speechSynthesis.getVoices() || [];
if (!voices.length) return null;
const preferred = [
(v) => /en-GB/i.test(v.lang) && /Google|Daniel|Serena|Martha|Arthur|Natural/i.test(v.name),
(v) => /en-GB/i.test(v.lang),
(v) => /en-AU/i.test(v.lang) && /Karen|Google|Natural/i.test(v.name),
(v) => /en-US/i.test(v.lang) && /Google|Samantha|Alex|Natural/i.test(v.name),
(v) => /^en/i.test(v.lang)
];
for (let i = 0; i < preferred.length; i++) {
const match = voices.find(preferred[i]);
if (match) return match;
}
return voices[0];
}
function shuffle(arr) {
const a = arr.slice();
for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const tmp = a[i]; a[i] = a[j]; a[j] = tmp; }
return a;
}
function countFillers(transcript) {
const text = String(transcript || '').toLowerCase();
const breakdown = {};
let total = 0;
FILLER_WORDS.forEach((fw) => {
const m = text.match(new RegExp(`\\b${fw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi'));
if (m && m.length) { breakdown[fw] = m.length; total += m.length; }
});
return { total, breakdown };
}
class SpeakingExaminerSession {
constructor() {
this.overlay = null; this.phase = 'intro'; this.ttsEnabled = true; this.timerId = null;
this.sessionStartMs = Date.now(); this.elapsedSec = 0; this.phaseSec = 0;
this.speakingSec = { p1: 0, p2: 0, p3: 0 }; this.speakingTickId = null;
const p1Pool = shuffle(collectPart1Topics());
this.p1Questions = [];
p1Pool.slice(0, 2).forEach((t) => { shuffle(t.qs).slice(0, 2).forEach((q) => { this.p1Questions.push({ topic: t.topic, question: q }); }); });
this.p1Idx = 0;
const p2Pool = collectPart2Cards();
const withP3 = p2Pool.filter((c) => c.p3 && c.p3.length >= 2);
const pickPool = withP3.length ? withP3 : p2Pool;
this.p2Card = pickPool[Math.floor(Math.random() * pickPool.length)];
this.p2Notes = '';
const linkedP3 = (this.p2Card.p3 && this.p2Card.p3.length) ? this.p2Card.p3.slice() : [`Why is "${this.p2Card.title}" significant for people in your country?`, 'How have attitudes toward this changed over the last twenty years?', 'What might happen in the future regarding this topic?'];
this.p3Questions = linkedP3.concat(shuffle(EXTRA_P3_PROBES).slice(0, 2));
this.p3Idx = 0; this.p3ProbeIdx = 0;
this.mediaStream = null; this.recorder = null; this.chunks = []; this.isRecording = false; this.micDenied = false;
this.recordings = { p1: null, p2: null, p3: null };
this.recognition = null; this.srSupported = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
this.srActive = false; this.transcripts = { p1: '', p2: '', p3: '' }; this.interimText = '';
this.rubric = { FC: 6.5, LR: 6.5, GRA: 6.5, PR: 6.5 }; this.sessionSaved = false;
}
open() {
const existing = document.getElementById('spExaminerOverlay');
if (existing) existing.remove();
const ov = document.createElement('div');
ov.id = 'spExaminerOverlay'; ov.className = 'ex-overlay';
ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'exTitle');
ov.innerHTML = '<div class="ex-shell"><header class="ex-topbar"><strong class="ex-brand" id="exTitle">Speaking practice test</strong><div class="ex-top-actions"><span class="ex-clock" id="exTotalClock">00:00</span><button type="button" class="ex-icon-btn" id="exTtsToggle" aria-pressed="true" aria-label="Read questions aloud">🔊 On</button><button type="button" class="ex-close-btn" id="exExitBtn">Leave test</button></div><div class="ex-stepper" id="exStepper"><span class="ex-step" data-step="p1">Part 1</span><span class="ex-step" data-step="p2">Part 2</span><span class="ex-step" data-step="p3">Part 3</span><span class="ex-step" data-step="scorecard">Result</span></div></header><main class="ex-stage" id="exStage"></main></div>';
document.body.appendChild(ov); document.body.classList.add('ex-modal-open'); this.overlay = ov;
ov.querySelector('#exExitBtn').addEventListener('click', () => this.requestClose());
ov.querySelector('#exTtsToggle').addEventListener('click', (e) => {
this.ttsEnabled = !this.ttsEnabled;
e.currentTarget.textContent = this.ttsEnabled ? '🔊 On' : '🔇 Off';
e.currentTarget.setAttribute('aria-pressed', String(this.ttsEnabled));
if (!this.ttsEnabled && window.IELTSVoice) window.IELTSVoice.stop();
if (!this.ttsEnabled && 'speechSynthesis' in window) window.speechSynthesis.cancel();
});
this.onKeydown = (e) => this.handleKey(e);
this.onHashChange = () => this.requestClose();
this.onBeforeUnload = (e) => { if (this.hasUnsaved()) { e.preventDefault(); e.returnValue = ''; } };
document.addEventListener('keydown', this.onKeydown);
window.addEventListener('hashchange', this.onHashChange);
window.addEventListener('beforeunload', this.onBeforeUnload);
this.elapsedTimer = setInterval(() => {
this.elapsedSec = Math.floor((Date.now() - this.sessionStartMs) / 1000);
const clk = this.overlay && this.overlay.querySelector('#exTotalClock');
if (clk) clk.textContent = formatMMSS(this.elapsedSec);
}, 1000);
this.startPart1();
}
hasUnsaved() {
if (this.phase !== 'scorecard') return true;
return !this.sessionSaved || Object.values(this.recordings).some(Boolean);
}
requestClose() {
if (this.closed) return;
if (!this.hasUnsaved()) { this.close(); return; }
if (this.confirmEl) return;
const onResult = this.phase === 'scorecard';
const hasAudio = Object.values(this.recordings).some(Boolean);
const title = onResult ? 'Close this result?' : 'Leave the test?';
const body = !onResult ? 'Your answers and recordings from this test will be lost.'
: this.sessionSaved ? 'Your result is saved, but recordings are not. Download any you want to keep first.'
: 'Your result is not saved yet.' + (hasAudio ? ' Your recordings will also be lost.' : '');
const box = document.createElement('div');
box.className = 'ex-confirm';
box.innerHTML = `<div class="ex-confirm-card" role="alertdialog" aria-modal="true" aria-labelledby="exConfirmTitle" aria-describedby="exConfirmText"><h3 id="exConfirmTitle">${title}</h3><p id="exConfirmText">${body}</p><button type="button" class="ex-btn-primary" id="exStayBtn">${onResult ? 'Go back' : 'Keep practising'}</button><button type="button" class="ex-close-btn" id="exLeaveBtn">${onResult ? 'Close anyway' : 'Leave and lose answers'}</button></div>`;
this.beforeConfirm = document.activeElement;
this.overlay.querySelector('.ex-shell').setAttribute('inert', '');
this.overlay.appendChild(box);
this.confirmEl = box;
box.querySelector('#exStayBtn').addEventListener('click', () => this.dismissConfirm());
box.querySelector('#exLeaveBtn').addEventListener('click', () => this.close());
box.querySelector('#exStayBtn').focus();
}
dismissConfirm() {
if (!this.confirmEl) return;
this.confirmEl.remove(); this.confirmEl = null;
this.overlay.querySelector('.ex-shell').removeAttribute('inert');
const back = this.beforeConfirm && this.beforeConfirm.isConnected && this.overlay.contains(this.beforeConfirm) ? this.beforeConfirm : this.overlay.querySelector('#exExitBtn');
back.focus();
}
handleKey(e) {
if (!this.overlay) return;
if (e.key === 'Escape') {
e.preventDefault();
if (this.confirmEl) this.dismissConfirm(); else this.requestClose();
return;
}
if (e.key !== 'Tab') return;
const root = this.confirmEl || this.overlay;
const items = Array.from(root.querySelectorAll('button, a[href], input, textarea, summary, audio[controls]')).filter((el) => !el.disabled && el.getClientRects().length);
if (!items.length) return;
const first = items[0], last = items[items.length - 1];
if (!root.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
focusStage() {
const stage = this.overlay && this.overlay.querySelector('#exStage');
if (!stage) return;
stage.scrollTop = 0;
const target = stage.querySelector('[data-focus]');
if (target && !this.confirmEl) target.focus({ preventScroll: true });
}
close() {
if (this.closed) return;
this.closed = true;
document.removeEventListener('keydown', this.onKeydown);
window.removeEventListener('hashchange', this.onHashChange);
window.removeEventListener('beforeunload', this.onBeforeUnload);
this.stopTimers(); this.stopSpeech(); this.stopRecordingAndSR();
if (this.elapsedTimer) clearInterval(this.elapsedTimer);
if (this.mediaStream) { this.mediaStream.getTracks().forEach((t) => t.stop()); this.mediaStream = null; }
if (this.overlay) { this.overlay.remove(); this.overlay = null; }
document.body.classList.remove('ex-modal-open');
refreshSpeakingCard();
const startBtn = document.getElementById('wsStartExaminerBtn');
if (startBtn) startBtn.focus();
}
stopTimers() {
if (this.timerId) { clearInterval(this.timerId); this.timerId = null; }
if (this.speakingTickId) { clearInterval(this.speakingTickId); this.speakingTickId = null; }
}
stopSpeech() {
this.speechToken = (this.speechToken || 0) + 1;
clearTimeout(this.speechWatchdog);
if (window.IELTSVoice) window.IELTSVoice.stop();
if ('speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (_) {} }
this.setWaveActive(false);
}
setWaveActive(active) {
if (!this.overlay) return;
const w = this.overlay.querySelector('.ex-wave');
if (w) w.classList.toggle('active', !!active);
}
speak(text, onEnd) {
if (this.closed) return;
const token = this.speechToken = (this.speechToken || 0) + 1;
clearTimeout(this.speechWatchdog);
let finished = false;
const done = () => {
if (finished || this.closed || token !== this.speechToken) return;
finished = true; clearTimeout(this.speechWatchdog); this.setWaveActive(false);
if (typeof onEnd === 'function') onEnd();
};
if (!this.ttsEnabled) { done(); return; }
const rec = window.IELTSVoice;
if (rec && rec.has(text)) {
if ('speechSynthesis' in window) window.speechSynthesis.cancel();
this.setWaveActive(true);
this.speechWatchdog = setTimeout(done, 9000 + text.length * 110);
rec.speak(text).then((ended) => { if (ended) done(); }, () => { if (!finished && token === this.speechToken && !this.closed) { clearTimeout(this.speechWatchdog); this.speakDevice(text, token, done); } });
return;
}
this.speakDevice(text, token, done);
}
speakDevice(text, token, done) {
if (!('speechSynthesis' in window)) { done(); return; }
try {
window.speechSynthesis.cancel();
const u = new SpeechSynthesisUtterance(text);
const voice = (window.IELTSApp && window.IELTSApp.pickVoice && window.IELTSApp.pickVoice(0)) || pickBestEnglishVoice();
if (voice) u.voice = voice;
u.lang = (voice && voice.lang) || 'en-GB'; u.rate = 0.96; u.pitch = 1.0;
u.onstart = () => { if (token !== this.speechToken) return; this.setWaveActive(true); clearTimeout(this.speechWatchdog); this.speechWatchdog = setTimeout(done, 4000 + text.length * 100); };
u.onend = done;
u.onerror = done;
this.speechWatchdog = setTimeout(done, 4000);
window.speechSynthesis.speak(u);
} catch (_) { done(); }
}
updateStepper(activeKey) {
if (!this.overlay) return;
const order = ['p1', 'p2', 'p3', 'scorecard'];
const activeIdx = order.indexOf(activeKey);
this.overlay.querySelectorAll('#exStepper .ex-step').forEach((el) => {
const idx = order.indexOf(el.dataset.step);
el.classList.toggle('active', idx === activeIdx);
el.classList.toggle('done', idx < activeIdx);
});
}
async startRecordingFor(partKey) {
if (this.closed) return;
this.stopRecordingAndSR();
const recToken = this.recToken;
this.speakingTickId = setInterval(() => { if (this.isRecording || this.srActive) this.speakingSec[partKey] = (this.speakingSec[partKey] || 0) + 1; }, 1000);
if (this.srSupported && !this.micDenied) {
try {
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const rec = new SR();
rec.continuous = true; rec.interimResults = true; rec.lang = 'en-US';
rec.onresult = (ev) => {
let finalAdd = '', interim = '';
for (let i = ev.resultIndex; i < ev.results.length; i++) {
const r = ev.results[i];
if (r.isFinal) finalAdd += r[0].transcript + ' '; else interim += r[0].transcript;
}
if (finalAdd) this.transcripts[partKey] = (this.transcripts[partKey] + ' ' + finalAdd).trim();
this.interimText = interim;
this.updateLiveTranscriptUI(partKey);
};
rec.onerror = () => {};
rec.onend = () => { if (this.srActive && this.recognition === rec) { try { rec.start(); } catch (_) {} } };
this.recognition = rec; this.srActive = true; rec.start();
} catch (_) { this.srActive = false; }
}
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
this.blockMic('This browser cannot record. You can still answer out loud and finish the test.'); return;
}
try {
if (!this.mediaStream) {
const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
if (this.closed || this.mediaStream) stream.getTracks().forEach((t) => t.stop());
else this.mediaStream = stream;
}
if (this.closed || recToken !== this.recToken) return;
const mimeTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', ''];
const chosenMime = mimeTypes.find((m) => !m || (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m))) || '';
this.chunks = [];
const chunks = this.chunks;
const mr = chosenMime ? new MediaRecorder(this.mediaStream, { mimeType: chosenMime }) : new MediaRecorder(this.mediaStream);
mr.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };
mr.onstop = () => {
if (chunks.length && !this.closed) {
const blob = new Blob(chunks, { type: chosenMime || 'audio/webm' });
this.recordings[partKey] = { url: URL.createObjectURL(blob), blob, ext: (chosenMime || '').includes('mp4') ? 'm4a' : 'webm' };
const list = this.phase === 'scorecard' && this.overlay && this.overlay.querySelector('.ex-audio-list');
if (list) list.innerHTML = this.audioListHtml();
}
};
this.recorder = mr; this.isRecording = true; mr.start();
this.updateRecStatusUI('Recording your answer…');
} catch (err) {
if (this.closed || recToken !== this.recToken) return;
this.isRecording = false;
this.blockMic(err && err.name === 'NotFoundError'
? 'No microphone found. Connect one, then start the test again. You can still answer out loud and finish.'
: 'Microphone is blocked. To record, allow the microphone for this site in your browser settings, then start again. You can still answer out loud and finish.');
}
}
blockMic(message) {
this.micDenied = true; this.micMessage = message;
this.srActive = false;
if (this.recognition) { try { this.recognition.onend = null; this.recognition.stop(); } catch (_) {} this.recognition = null; }
this.updateRecStatusUI(message);
const live = this.overlay && this.overlay.querySelector('#exLiveTranscript');
if (live) live.textContent = 'No live text without a microphone.';
}
recStatusText() {
if (this.micDenied) return this.micMessage;
return this.isRecording ? 'Recording your answer…' : 'Recording starts after the question is read.';
}
audioListHtml() {
return [{ key: 'p1', label: 'Part 1: Questions about you' }, { key: 'p2', label: 'Part 2: Long talk' }, { key: 'p3', label: 'Part 3: Discussion' }].map((p) => {
const rec = this.recordings[p.key], sec = this.speakingSec[p.key] || 0;
if (!rec) return `<div class="ex-audio-item"><strong>${p.label}</strong><span class="ws-muted-note">No recording (${formatMMSS(sec)})</span></div>`;
return `<div class="ex-audio-item"><div class="ex-audio-meta"><strong>${p.label}</strong><span>${formatMMSS(sec)}</span></div><audio controls aria-label="${p.label} recording" src="${rec.url}"></audio><a class="ex-btn-ghost" href="${rec.url}" download="ielts-speaking-${p.key}.${rec.ext}">⬇ Download</a></div>`;
}).join('');
}
stopRecordingAndSR() {
this.recToken = (this.recToken || 0) + 1;
if (this.speakingTickId) { clearInterval(this.speakingTickId); this.speakingTickId = null; }
this.srActive = false;
if (this.recognition) { try { this.recognition.onend = null; this.recognition.stop(); } catch (_) {} this.recognition = null; }
this.interimText = '';
if (this.recorder && this.recorder.state !== 'inactive') { try { this.recorder.stop(); } catch (_) {} }
this.recorder = null; this.isRecording = false;
}
updateRecStatusUI(msg) {
if (!this.overlay) return;
const el = this.overlay.querySelector('#exRecStatus'); if (el) el.textContent = msg;
const dot = this.overlay.querySelector('.ex-rec-dot'); if (dot) dot.classList.toggle('recording', this.isRecording);
}
updateLiveTranscriptUI(partKey) {
if (!this.overlay) return;
const el = this.overlay.querySelector('#exLiveTranscript'); if (!el) return;
el.textContent = (this.transcripts[partKey] + (this.interimText ? ' ' + this.interimText : '')).trim() || 'Listening…';
}
startPart1() { this.phase = 'p1'; this.p1Idx = 0; this.updateStepper('p1'); this.renderPart1Question(true); }
renderPart1Question(isFirst) {
const item = this.p1Questions[this.p1Idx];
const stage = this.overlay.querySelector('#exStage');
stage.innerHTML = `<div class="ex-part-wrap"><div class="ex-examiner-box"><div class="ex-avatar" aria-hidden="true">EX</div><div class="ex-examiner-meta"><strong tabindex="-1" data-focus>Part 1: Questions about you</strong><span>Topic: ${escHtml(item.topic)} · Question ${this.p1Idx + 1} of ${this.p1Questions.length}</span></div><div class="ex-wave" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div></div><div class="ex-question-card"><div class="ex-q-label">Question</div><p class="ex-q-text">${escHtml(item.question)}</p><button type="button" class="ex-btn-ghost" id="exRepeatBtn">🔊 Repeat question</button></div><div class="ex-rec-bar"><span class="ex-rec-dot ${this.isRecording ? 'recording' : ''}" aria-hidden="true"></span><span id="exRecStatus" role="status">${escHtml(this.recStatusText())}</span></div><div class="ex-transcript-box"><div class="ex-tr-label">Live text (${this.srSupported ? 'uses your browser’s speech service, which may send audio online' : 'not available in this browser'})</div><div id="exLiveTranscript" class="ex-tr-text">${escHtml(this.transcripts.p1 || (this.micDenied ? 'No live text without a microphone.' : 'Your words appear here as you speak.'))}</div></div><div class="ex-controls"><button type="button" class="ex-btn-primary" id="exNextP1">${this.p1Idx < this.p1Questions.length - 1 ? 'Next question →' : 'Go to Part 2 →'}</button></div></div>`;
const beginP1 = () => { if (!this.isRecording && !this.micDenied) this.startRecordingFor('p1'); };
const spokenText = isFirst ? `Good morning. My name is Dr. Bennett and I will be your practice examiner today. Let's start Part 1 with a few questions about you. ${item.question}` : item.question;
this.focusStage();
this.speak(spokenText, beginP1);
stage.querySelector('#exRepeatBtn').addEventListener('click', () => this.speak(item.question, beginP1));
stage.querySelector('#exNextP1').addEventListener('click', () => {
this.stopSpeech();
if (this.p1Idx < this.p1Questions.length - 1) { this.p1Idx++; this.renderPart1Question(false); }
else { this.stopRecordingAndSR(); this.startPart2Prep(); }
});
}
startPart2Prep() {
this.phase = 'p2_prep'; this.stopTimers(); this.updateStepper('p2');
let prepLeft = 60;
const card = this.p2Card;
const stage = this.overlay.querySelector('#exStage');
stage.innerHTML = `<div class="ex-part-wrap"><div class="ex-examiner-box"><div class="ex-avatar" aria-hidden="true">EX</div><div class="ex-examiner-meta"><strong tabindex="-1" data-focus>Part 2: Get ready (1 minute)</strong><span>Read the topic card and write short notes</span></div><div class="ex-wave" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div></div><div class="ex-p2-grid"><div class="ex-cue-card"><div class="ex-q-label">Topic card</div><h4>${escHtml(card.prompt)}</h4>${card.bullets.length ? `<p class="ex-cue-sub">You should say:</p><ul>${card.bullets.map((b) => `<li>${escHtml(b)}</li>`).join('')}</ul>` : ''}</div><div class="ex-prep-panel"><div class="ex-timer-box"><span>Time to prepare</span><strong id="exPrepTimer" class="ex-big-timer">01:00</strong></div><label class="ex-notes-label" for="exScratchpad">Your notes (you can see them while you speak):</label><textarea id="exScratchpad" class="ex-scratchpad" rows="6" placeholder="Key words and ideas">${escHtml(this.p2Notes)}</textarea></div></div><div class="ex-controls"><button type="button" class="ex-btn-primary" id="exSkipPrepBtn">Start speaking now →</button></div></div>`;
const notesEl = stage.querySelector('#exScratchpad');
notesEl.addEventListener('input', () => { this.p2Notes = notesEl.value; });
this.focusStage();
this.speak('Thank you. Now we move to Part 2. I am going to give you a topic and I would like you to talk about it for one to two minutes. You have one minute to prepare and make notes.');
this.timerId = setInterval(() => {
if (this.confirmEl) return;
prepLeft--;
const tEl = this.overlay && this.overlay.querySelector('#exPrepTimer');
if (tEl) tEl.textContent = formatMMSS(prepLeft);
if (prepLeft <= 0) { this.stopTimers(); this.startPart2Speak(); }
}, 1000);
stage.querySelector('#exSkipPrepBtn').addEventListener('click', () => { this.stopTimers(); this.stopSpeech(); this.startPart2Speak(); });
}
startPart2Speak() {
this.phase = 'p2_speak'; this.stopTimers();
let speakLeft = 120;
const card = this.p2Card;
const stage = this.overlay.querySelector('#exStage');
stage.innerHTML = `<div class="ex-part-wrap"><div class="ex-examiner-box"><div class="ex-avatar" aria-hidden="true">EX</div><div class="ex-examiner-meta"><strong tabindex="-1" data-focus>Part 2: Talk for up to 2 minutes</strong><span>Keep talking for 1–2 minutes</span></div><div class="ex-wave" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div></div><div class="ex-p2-grid"><div class="ex-cue-card"><div class="ex-q-label">Topic card</div><h4>${escHtml(card.prompt)}</h4>${card.bullets.length ? `<ul>${card.bullets.map((b) => `<li>${escHtml(b)}</li>`).join('')}</ul>` : ''}${this.p2Notes.trim() ? `<div class="ex-saved-notes"><strong>Your notes:</strong><pre>${escHtml(this.p2Notes)}</pre></div>` : ''}</div><div class="ex-prep-panel"><div class="ex-timer-box ex-timer-live"><span>Time left</span><strong id="exSpeakTimer" class="ex-big-timer">02:00</strong></div><div class="ex-rec-bar"><span class="ex-rec-dot ${this.isRecording ? 'recording' : ''}" aria-hidden="true"></span><span id="exRecStatus" role="status">${escHtml(this.recStatusText())}</span></div><div class="ex-transcript-box"><div class="ex-tr-label">Live text (${this.srSupported ? 'uses your browser’s speech service, which may send audio online' : 'not available in this browser'})</div><div id="exLiveTranscript" class="ex-tr-text">${escHtml(this.transcripts.p2 || (this.micDenied ? 'No live text without a microphone.' : 'Your words appear here as you speak.'))}</div></div></div></div><div class="ex-controls"><button type="button" class="ex-btn-primary" id="exFinishP2Btn">I have finished → Part 3</button></div></div>`;
this.focusStage();
this.speak('Your preparation time is up. Please begin speaking now.', () => { this.startRecordingFor('p2'); });
this.timerId = setInterval(() => {
if (this.confirmEl) return;
speakLeft--;
const tEl = this.overlay && this.overlay.querySelector('#exSpeakTimer');
if (tEl) tEl.textContent = formatMMSS(speakLeft);
if (speakLeft <= 0) {
this.stopTimers(); this.stopRecordingAndSR();
this.speak('Thank you. Two minutes are up. Now let us move on to Part 3.', () => { this.startPart3(); });
}
}, 1000);
stage.querySelector('#exFinishP2Btn').addEventListener('click', () => { this.stopTimers(); this.stopSpeech(); this.stopRecordingAndSR(); this.startPart3(); });
}
startPart3() { this.phase = 'p3'; this.p3Idx = 0; this.updateStepper('p3'); this.renderPart3Question(true); }
renderPart3Question(isFirst) {
const q = this.p3Questions[this.p3Idx];
const stage = this.overlay.querySelector('#exStage');
stage.innerHTML = `<div class="ex-part-wrap"><div class="ex-examiner-box"><div class="ex-avatar" aria-hidden="true">EX</div><div class="ex-examiner-meta"><strong tabindex="-1" data-focus>Part 3: Discussion</strong><span>About: ${escHtml(this.p2Card.title)} · Question ${this.p3Idx + 1} of ${this.p3Questions.length}</span></div><div class="ex-wave" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div></div><div class="ex-question-card"><div class="ex-q-label">Question</div><p class="ex-q-text" id="exP3Text">${escHtml(q)}</p><div class="ex-q-actions"><button type="button" class="ex-btn-ghost" id="exRepeatP3">🔊 Repeat question</button><button type="button" class="ex-btn-ghost" id="exProbeBtn">💬 Ask me a follow-up</button></div></div><div class="ex-rec-bar"><span class="ex-rec-dot ${this.isRecording ? 'recording' : ''}" aria-hidden="true"></span><span id="exRecStatus" role="status">${escHtml(this.recStatusText())}</span></div><div class="ex-transcript-box"><div class="ex-tr-label">Live text (${this.srSupported ? 'uses your browser’s speech service, which may send audio online' : 'not available in this browser'})</div><div id="exLiveTranscript" class="ex-tr-text">${escHtml(this.transcripts.p3 || (this.micDenied ? 'No live text without a microphone.' : 'Give longer answers with reasons and examples.'))}</div></div><div class="ex-controls"><button type="button" class="ex-btn-primary" id="exNextP3">${this.p3Idx < this.p3Questions.length - 1 ? 'Next question →' : 'Finish and see result →'}</button></div></div>`;
const spoken = isFirst ? `We have been talking about the topic in Part 2. I would now like to ask you some more general questions related to this. ${q}` : q;
const beginP3 = () => { if (!this.isRecording && !this.micDenied) this.startRecordingFor('p3'); };
this.focusStage();
this.speak(spoken, beginP3);
stage.querySelector('#exRepeatP3').addEventListener('click', () => { this.speak(stage.querySelector('#exP3Text').textContent, beginP3); });
stage.querySelector('#exProbeBtn').addEventListener('click', () => {
const probe = EXTRA_P3_PROBES[this.p3ProbeIdx % EXTRA_P3_PROBES.length];
this.p3ProbeIdx++;
stage.querySelector('#exP3Text').textContent = probe;
this.speak(probe, beginP3);
});
stage.querySelector('#exNextP3').addEventListener('click', () => {
this.stopSpeech();
if (this.p3Idx < this.p3Questions.length - 1) { this.p3Idx++; this.renderPart3Question(false); }
else { this.stopRecordingAndSR(); this.speak('Thank you very much. That is the end of the Speaking test.'); this.renderScorecard(); }
});
}
renderScorecard() {
this.phase = 'scorecard'; this.stopTimers(); this.updateStepper('scorecard');
const totalSpeakSec = (this.speakingSec.p1 || 0) + (this.speakingSec.p2 || 0) + (this.speakingSec.p3 || 0);
const combinedTranscript = [this.transcripts.p1, this.transcripts.p2, this.transcripts.p3].filter(Boolean).join(' ').trim();
const totalWords = tokenizeWords(combinedTranscript).length;
const wpm = totalWords > 0 && totalSpeakSec >= 5 ? Math.round((totalWords / totalSpeakSec) * 60) : null;
const fillers = countFillers(combinedTranscript);
this.rated = this.rated || {};
const ratedBand = () => { const ks = Object.keys(this.rated); return ks.length ? roundIeltsBand(ks.reduce((a, k) => a + this.rubric[k], 0) / ks.length) : null; };
const audioItems = this.audioListHtml();
const fillerHtml = Object.keys(fillers.breakdown).length ? Object.entries(fillers.breakdown).sort((a, b) => b[1] - a[1]).map(([w, c]) => `<span class="ex-filler-chip">"${escHtml(w)}" ×${c}</span>`).join('') : '<span class="ws-muted-note">No filler words found.</span>';
const rubricRows = [
{ key: 'FC', label: 'Fluency & Coherence', desc: 'I kept talking, linked my ideas and did not stop often.' },
{ key: 'LR', label: 'Lexical Resource (vocabulary)', desc: 'I used words that fit the topic and said things in different ways.' },
{ key: 'GRA', label: 'Grammatical Range & Accuracy', desc: 'I used short and long sentences with correct grammar.' },
{ key: 'PR', label: 'Pronunciation', desc: 'I spoke clearly, with natural stress, and was easy to understand.' }
].map((c) => `<div class="ex-rubric-row"><div class="ex-rubric-head"><div><strong>${c.label}</strong><p>${c.desc}</p></div><span class="ex-rubric-val" id="exVal_${c.key}">Not rated</span></div><input type="range" min="4" max="9" step="0.5" value="${this.rubric[c.key]}" data-crit="${c.key}" class="ex-band-slider" aria-label="My band for ${c.label}" /></div>`).join('');
const stage = this.overlay.querySelector('#exStage');
stage.innerHTML = `<div class="ex-scorecard"><div class="ex-score-hero"><div><span class="ex-q-label">Result</span><h3 tabindex="-1" data-focus>Practice test finished</h3><p class="ws-muted-note">The app does not mark your speaking. Rate yourself below.</p><p class="ws-muted-note">Topic: ${escHtml(this.p2Card.title)}</p></div><div class="ex-overall-box"><span>Band from your own ratings</span><strong id="exOverallBand">–</strong></div></div><div class="ex-stats-grid"><div class="ex-stat-card"><span>Speaking time</span><strong>${formatMMSS(totalSpeakSec || this.elapsedSec)}</strong></div><div class="ex-stat-card"><span>Words per minute</span><strong>${wpm != null ? `${wpm}` : 'N/A'}</strong><small>${wpm != null ? (wpm >= 115 && wpm <= 165 ? 'Comfortable speed' : wpm < 115 ? 'A little slow' : 'A little fast') : 'No live text'}</small></div><div class="ex-stat-card"><span>Words heard</span><strong>${totalWords || '—'}</strong></div><div class="ex-stat-card"><span>Filler words</span><strong>${combinedTranscript ? fillers.total : '—'}</strong></div></div>${combinedTranscript ? `<div class="ex-panel-box"><h4>Filler words you used</h4><div class="ex-filler-chips">${fillerHtml}</div></div>` : ''}<div class="ex-panel-box"><h4>Your recordings</h4><p class="ws-muted-note ex-audio-note">Recordings are not saved in the app. Download them before you close.</p><div class="ex-audio-list">${audioItems}</div></div><div class="ex-panel-box"><h4>Rate yourself (4 marking criteria)</h4><div class="ex-rubric-grid">${rubricRows}</div></div>${combinedTranscript ? `<details class="ex-panel-box ex-transcript-details"><summary>Show everything you said</summary><div class="ex-tr-part"><strong>Part 1:</strong> ${escHtml(this.transcripts.p1 || '—')}</div><div class="ex-tr-part"><strong>Part 2:</strong> ${escHtml(this.transcripts.p2 || '—')}</div><div class="ex-tr-part"><strong>Part 3:</strong> ${escHtml(this.transcripts.p3 || '—')}</div></details>` : ''}<div class="ex-controls"><button type="button" class="ex-btn-primary" id="exSaveBtn">Save my result</button><button type="button" class="ex-btn-ghost" id="exDoneBtn">Close</button></div></div>`;
stage.querySelectorAll('.ex-band-slider').forEach((sl) => {
const rate = () => {
const k = sl.dataset.crit;
this.rated[k] = true;
this.rubric[k] = parseFloat(sl.value);
stage.querySelector(`#exVal_${k}`).textContent = `Band ${formatBand(this.rubric[k])}`;
stage.querySelector('#exOverallBand').textContent = formatBand(ratedBand());
};
['input', 'pointerup', 'keyup'].forEach((ev) => sl.addEventListener(ev, (e) => { if (ev !== 'keyup' || e.key !== 'Tab') rate(); }));
});
stage.querySelector('#exSaveBtn').addEventListener('click', (e) => {
if (this.sessionSaved) return;
const ov = ratedBand();
const sessions = readStorage(STORAGE_SPEAKING, []);
sessions.unshift({ id: 'sp_' + Date.now(), date: new Date().toISOString(), cueCard: this.p2Card.title, speakingSec: totalSpeakSec || this.elapsedSec, words: totalWords, wpm, fillers: fillers.total, rubric: Object.assign({}, this.rubric), overall: ov });
writeStorage(STORAGE_SPEAKING, sessions.slice(0, 30));
this.sessionSaved = true;
e.currentTarget.textContent = '✓ Result saved';
e.currentTarget.disabled = true;
refreshSpeakingCard();
});
stage.querySelector('#exDoneBtn').addEventListener('click', () => this.requestClose());
this.focusStage();
}
}
function buildSpeakingCardInner() {
const sessions = readStorage(STORAGE_SPEAKING, []);
const count = sessions.length;
const best = count ? Math.max.apply(null, sessions.map((s) => Number(s.overall) || 0)) : null;
const recentHtml = count ? `<details class="ex-history"><summary>Past results (${count})${best ? `, best self-rating: band ${formatBand(best)}` : ''}</summary><div class="ex-history-list">${sessions.slice(0, 4).map((s) => `<div class="ex-history-row"><span>${escHtml(s.cueCard || 'Speaking practice test')}</span><span>${new Date(s.date).toLocaleDateString()} · ${formatMMSS(s.speakingSec || 0)}${s.wpm ? ` · ${s.wpm} words/min` : ''}</span><strong>${s.overall != null ? `Band ${formatBand(s.overall)}` : 'Not rated'}</strong></div>`).join('')}</div></details>` : '';
return `<h3>Practise a full speaking test</h3><p>Three parts, about 10 minutes. Questions are read aloud and you can record your answers.</p><button type="button" class="ex-btn-primary" id="wsStartExaminerBtn">Start practice test</button>${recentHtml}`;
}
function refreshSpeakingCard() {
const card = document.getElementById('wsExaminerCard');
if (!card) return;
card.innerHTML = buildSpeakingCardInner();
const btn = card.querySelector('#wsStartExaminerBtn');
if (btn) btn.addEventListener('click', () => { new SpeakingExaminerSession().open(); });
}
function injectSpeakingExaminerCard() {
const speakSection = document.getElementById('speak') || (activeHash() === 'speak' ? document.getElementById('view') : null);
if (!speakSection) return;
if (document.getElementById('wsExaminerCard')) return;
const card = document.createElement('section');
card.id = 'wsExaminerCard';
card.className = 'ex-launch-card';
speakSection.insertBefore(card, speakSection.firstChild);
refreshSpeakingCard();
}
function scanAndInject() {
injectWritingAnalyzer();
injectSpeakingExaminerCard();
}
function init() {
scanAndInject();
const viewEl = document.getElementById('view') || document.body;
if (viewEl && typeof MutationObserver !== 'undefined') {
new MutationObserver(() => { scanAndInject(); }).observe(viewEl, { childList: true, subtree: true });
}
window.addEventListener('hashchange', () => { setTimeout(scanAndInject, 40); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();
