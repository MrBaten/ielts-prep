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
const clamped = Math.max(4.0, Math.min(9.0, Number(val) || 5.0));
return Math.round(clamped * 2) / 2;
}
function formatBand(val) {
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
const cap = wordCount < 40 ? 4.5 : wordCount < 100 ? 5.5 : 8.5;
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
function renderWritingAnalysis(panel) {
const outEl = panel.querySelector('#wsOfflineOut');
const taskBadge = panel.querySelector('#wsTaskBadge');
if (!outEl) return;
const taskNum = detectWritingTask();
const essay = getEssayText();
if (taskBadge) taskBadge.textContent = `Task ${taskNum} · Target ${taskNum === 1 ? '150+' : '250+'} words`;
const r = analyzeEssayOffline(essay, taskNum);
if (r.wordCount === 0) {
outEl.innerHTML = `<div class="ws-empty">Start typing or paste your Task ${taskNum} essay above to see live word count, paragraphing, Band 7+ academic vocabulary hits, cohesion checks, overused word alerts, and sentence complexity analysis — 100% offline.</div>`;
return;
}
const wcPct = Math.min(100, Math.round((r.wordCount / r.targetWords) * 100));
const wcState = r.wordCount >= r.targetWords ? 'good' : r.wordCount >= r.targetWords * 0.75 ? 'warn' : 'bad';
const paraState = r.paraCount >= 4 && r.paraCount <= 5 ? 'good' : r.paraCount >= 3 ? 'warn' : 'bad';
const totalSents = Math.max(1, r.sentCount);
const shortPct = Math.round((r.shortSent / totalSents) * 100);
const medPct = Math.round((r.medSent / totalSents) * 100);
const longPct = Math.max(0, 100 - shortPct - medPct);
const vocabChips = r.vocabHits.length ? r.vocabHits.slice(0, 24).map((w) => `<span class="ws-vocab-chip">${escHtml(w)}</span>`).join('') : '<span class="ws-muted-note">No Band 7+ / Academic cards detected yet — try incorporating precise academic collocations.</span>';
const linkerChips = r.linkerHits.length ? r.linkerHits.slice(0, 18).map((l) => `<span class="ws-linker-chip">${escHtml(l.phrase)} <em>×${l.count}</em></span>`).join('') : '<span class="ws-muted-note">No academic linkers detected yet (e.g., <em>however, furthermore, consequently, whereas</em>).</span>';
const overusedHtml = r.overused.length ? r.overused.map((item) => `<div class="ws-overused-chip"><span class="ws-overused-word">${escHtml(item.word)} <strong>×${item.count}</strong></span>${item.synonyms.length ? `<span class="ws-overused-syns">Try: ${escHtml(item.synonyms.slice(0, 4).join(', '))}</span>` : '<span class="ws-overused-syns">Vary with a synonym or pronoun</span>'}</div>`).join('') : '<span class="ws-muted-note">No content words repeated 4+ times — nice lexical control!</span>';
const basicWarnHtml = r.basicOverReliance ? `<div class="ws-warn-banner"><strong>Cohesion Tip:</strong> Heavy reliance on basic linkers (${Object.entries(r.basicCounts).map(([k, v]) => `"${k}" ×${v}`).join(', ')}). Upgrade some to <em>however, whereas, furthermore, consequently</em>.</div>` : '';
const singleBlockHtml = r.singleBlockWarning ? `<div class="ws-warn-banner ws-warn-bad"><strong>Paragraphing Alert:</strong> Your essay is a single block of text (${r.wordCount} words). Split into 4–5 clear paragraphs (Intro, 2–3 Body paragraphs, Conclusion) to protect your Coherence &amp; Cohesion band.</div>` : '';
outEl.innerHTML = `<div class="ws-band-strip"><div class="ws-band-overall"><span class="ws-band-label">Offline Estimate</span><strong class="ws-band-num">${formatBand(r.bands.overall)}</strong></div><div class="ws-band-pills"><div class="ws-band-pill"><span>${taskNum === 1 ? 'TA' : 'TR'}</span><strong>${formatBand(r.bands.TR)}</strong></div><div class="ws-band-pill"><span>CC</span><strong>${formatBand(r.bands.CC)}</strong></div><div class="ws-band-pill"><span>LR</span><strong>${formatBand(r.bands.LR)}</strong></div><div class="ws-band-pill"><span>GRA</span><strong>${formatBand(r.bands.GRA)}</strong></div></div><span class="ws-disclaimer">Offline heuristic estimate — use AI Deep Rubric below for official-style evaluation.</span></div>${singleBlockHtml}${basicWarnHtml}<div class="ws-metrics-grid"><div class="ws-metric-card"><div class="ws-metric-top"><span class="ws-metric-title">Word Count &amp; Paragraphing</span><span class="ws-pill ws-pill-${wcState}">${r.wordCount} / ${r.targetWords}+</span></div><div class="ws-progress-track"><div class="ws-progress-fill ws-fill-${wcState}" style="width:${wcPct}%"></div></div><div class="ws-metric-meta"><span>Paragraphs: <strong class="ws-txt-${paraState}">${r.paraCount}</strong> (ideal 4–5)</span><span>${r.wordCount >= r.targetWords ? 'Target met' : `${r.targetWords - r.wordCount} more needed`}</span></div></div><div class="ws-metric-card"><div class="ws-metric-top"><span class="ws-metric-title">Lexical Diversity (TTR)</span><span class="ws-pill ws-pill-${r.mattr >= 72 ? 'good' : r.mattr >= 62 ? 'warn' : 'bad'}">${r.mattr}% MATTR</span></div><div class="ws-metric-meta"><span>Raw TTR: <strong>${r.rawTTR}%</strong></span><span>Band 7+ Vocab Hits: <strong>${r.vocabHits.length}</strong></span></div></div><div class="ws-metric-card"><div class="ws-metric-top"><span class="ws-metric-title">Sentence Variety &amp; Complexity</span><span class="ws-pill ws-pill-${r.complexPct >= 40 ? 'good' : r.complexPct >= 20 ? 'warn' : 'bad'}">${r.complexPct}% Complex</span></div><div class="ws-sentence-bar" title="Short / Medium / Long sentence mix"><span class="ws-sb-short" style="width:${shortPct}%"></span><span class="ws-sb-med" style="width:${medPct}%"></span><span class="ws-sb-long" style="width:${longPct}%"></span></div><div class="ws-metric-meta"><span>Avg: <strong>${r.avgSentLen}</strong> w/sent (${r.sentCount} sents)</span><span>S:${r.shortSent} · M:${r.medSent} · L:${r.longSent}</span></div></div></div><div class="ws-detail-blocks"><div class="ws-detail-block"><div class="ws-detail-head"><span>Band 7+ &amp; Academic Vocab Hits (${r.vocabHits.length})</span></div><div class="ws-chips">${vocabChips}</div></div><div class="ws-detail-block"><div class="ws-detail-head"><span>Cohesion &amp; Linking Devices (${r.linkerHits.length} unique)</span></div><div class="ws-chips">${linkerChips}</div></div><div class="ws-detail-block"><div class="ws-detail-head"><span>Overused / Repetitive Words (4+ times)</span></div><div class="ws-overused-list">${overusedHtml}</div></div></div>`;
}
function renderAiResult(container, data, taskNum) {
const critLabels = { TR: taskNum === 1 ? 'Task Achievement (TA)' : 'Task Response (TR)', CC: 'Coherence & Cohesion (CC)', LR: 'Lexical Resource (LR)', GRA: 'Grammatical Range & Accuracy (GRA)' };
const critHtml = ['TR', 'CC', 'LR', 'GRA'].map((code) => {
const c = data[code] || {};
const band = c.band != null ? formatBand(c.band) : '—';
const strengths = Array.isArray(c.strengths) ? c.strengths : (c.strengths ? [c.strengths] : []);
const weaknesses = Array.isArray(c.weaknesses) ? c.weaknesses : (c.weaknesses ? [c.weaknesses] : []);
return `<div class="ws-ai-crit"><div class="ws-ai-crit-head"><strong>${escHtml(critLabels[code])}</strong><span class="ws-ai-band-badge">Band ${escHtml(band)}</span></div>${strengths.length ? `<div class="ws-ai-list ws-ai-str"><span>Strengths</span><ul>${strengths.map((s) => `<li>${escHtml(s)}</li>`).join('')}</ul></div>` : ''}${weaknesses.length ? `<div class="ws-ai-list ws-ai-wk"><span>To Improve</span><ul>${weaknesses.map((w) => `<li>${escHtml(w)}</li>`).join('')}</ul></div>` : ''}</div>`;
}).join('');
const rewrites = Array.isArray(data.rewrites) ? data.rewrites : [];
const rewritesHtml = rewrites.length ? rewrites.map((rw, idx) => `<div class="ws-rewrite-card"><div class="ws-rewrite-num">Upgrade #${idx + 1}</div><div class="ws-diff-orig"><span>Original</span><p>${escHtml(rw.original || '')}</p></div><div class="ws-diff-imp"><span>Band 8+ Rewrite</span><p>${escHtml(rw.improved || '')}</p></div>${rw.reason ? `<div class="ws-diff-reason"><strong>Why it scores higher:</strong> ${escHtml(rw.reason)}</div>` : ''}</div>`).join('') : '<div class="ws-muted-note">No sentence rewrites returned.</div>';
container.innerHTML = `<div class="ws-ai-result"><div class="ws-ai-overall-bar"><div><span class="ws-band-label">AI Official 4-Criteria Assessment</span><div class="ws-muted-note">Task ${taskNum} · Evaluated against IELTS Band Descriptors</div></div><div class="ws-ai-overall-score">Band <strong>${formatBand(data.overall)}</strong></div></div><div class="ws-ai-grid">${critHtml}</div><div class="ws-rewrite-section"><div class="ws-detail-head"><span>Sentence-by-Sentence Band 8+ Rewrites</span></div><div class="ws-rewrite-list">${rewritesHtml}</div></div></div>`;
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
panel.innerHTML = `<div class="ws-header"><div><h3 class="ws-title">Writing Rubric Analyzer</h3><span id="wsTaskBadge" class="ws-task-badge">Task 2 · Target 250+ words</span></div><div class="ws-header-actions"><button type="button" class="ws-btn-secondary" id="wsAnalyzeBtn">Refresh Analysis</button></div></div><div id="wsOfflineOut"></div><div class="ws-ai-section"><div class="ws-ai-bar"><button type="button" class="ws-ai-btn" id="wsAiBtn">Deep Rubric Analysis (AI 4-Criteria + Band 8+ Rewrites)</button><span id="wsAiStatus" class="ws-ai-status"></span></div><div id="wsAiOut"></div></div>`;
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
aiOut.innerHTML = '<div class="ws-ai-callout"><strong>Bring Your Own AI Key (Optional):</strong> No API key is configured yet. Add your Anthropic or OpenRouter key in <a href="#progress">Progress → AI Settings</a> to unlock 4-criteria AI grading and Band 8+ sentence rewrites. The offline analyzer above continues to work 100% offline.</div>';
return;
}
if (tokenizeWords(essay).length < 40) {
aiOut.innerHTML = '<div class="ws-ai-callout">Please write at least <strong>40 words</strong> before running AI Deep Rubric Analysis.</div>';
return;
}
aiBtn.disabled = true;
aiStatus.textContent = `Analyzing with ${cfg.provider === 'anthropic' ? 'Anthropic Claude' : 'OpenRouter'}...`;
aiOut.innerHTML = '<div class="ws-loading">Evaluating TR, CC, LR, GRA and crafting Band 8+ rewrites...</div>';
try {
const result = await requestAiRubric(essay, getWritingPromptText(), taskNum);
renderAiResult(aiOut, result, taskNum);
aiStatus.textContent = 'Completed';
const hist = readStorage(STORAGE_WRITING_HIST, []);
hist.unshift({ date: new Date().toISOString(), task: taskNum, words: tokenizeWords(essay).length, overall: roundIeltsBand(result.overall), TR: result.TR && result.TR.band, CC: result.CC && result.CC.band, LR: result.LR && result.LR.band, GRA: result.GRA && result.GRA.band });
writeStorage(STORAGE_WRITING_HIST, hist.slice(0, 10));
} catch (err) {
aiStatus.textContent = '';
aiOut.innerHTML = `<div class="ws-ai-callout ws-callout-err"><strong>AI Analysis failed:</strong> ${escHtml(err.message || 'Network or API error')}. Check your key in <a href="#progress">Progress → AI Settings</a> or verify your connection.</div>`;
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
ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'IELTS Speaking Examiner Simulator');
ov.innerHTML = '<div class="ex-shell"><header class="ex-topbar"><div class="ex-brand"><span class="ex-badge">LIVE SIM</span><strong>IELTS Speaking Examiner</strong></div><div class="ex-stepper" id="exStepper"><span class="ex-step" data-step="p1">1. Part 1</span><span class="ex-step" data-step="p2">2. Part 2</span><span class="ex-step" data-step="p3">3. Part 3</span><span class="ex-step" data-step="scorecard">4. Scorecard</span></div><div class="ex-top-actions"><span class="ex-clock" id="exTotalClock">00:00</span><button type="button" class="ex-icon-btn" id="exTtsToggle" title="Toggle Examiner Voice">🔊 Voice On</button><button type="button" class="ex-close-btn" id="exExitBtn">Exit Exam</button></div></header><main class="ex-stage" id="exStage"></main></div>';
document.body.appendChild(ov); document.body.classList.add('ex-modal-open'); this.overlay = ov;
ov.querySelector('#exExitBtn').addEventListener('click', () => this.close());
ov.querySelector('#exTtsToggle').addEventListener('click', (e) => {
this.ttsEnabled = !this.ttsEnabled;
e.currentTarget.textContent = this.ttsEnabled ? '🔊 Voice On' : '🔇 Voice Off';
if (!this.ttsEnabled && 'speechSynthesis' in window) window.speechSynthesis.cancel();
});
this.elapsedTimer = setInterval(() => {
this.elapsedSec = Math.floor((Date.now() - this.sessionStartMs) / 1000);
const clk = this.overlay && this.overlay.querySelector('#exTotalClock');
if (clk) clk.textContent = formatMMSS(this.elapsedSec);
}, 1000);
this.startPart1();
}
close() {
this.stopTimers(); this.stopSpeech(); this.stopRecordingAndSR();
if (this.elapsedTimer) clearInterval(this.elapsedTimer);
if (this.mediaStream) { this.mediaStream.getTracks().forEach((t) => t.stop()); this.mediaStream = null; }
if (this.overlay) { this.overlay.remove(); this.overlay = null; }
document.body.classList.remove('ex-modal-open');
refreshSpeakingCard();
}
stopTimers() {
if (this.timerId) { clearInterval(this.timerId); this.timerId = null; }
if (this.speakingTickId) { clearInterval(this.speakingTickId); this.speakingTickId = null; }
}
stopSpeech() {
if ('speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (_) {} }
this.setWaveActive(false);
}
setWaveActive(active) {
if (!this.overlay) return;
const w = this.overlay.querySelector('.ex-wave');
if (w) w.classList.toggle('active', !!active);
}
speak(text, onEnd) {
if (!this.ttsEnabled || !('speechSynthesis' in window)) { if (typeof onEnd === 'function') onEnd(); return; }
try {
window.speechSynthesis.cancel();
const u = new SpeechSynthesisUtterance(text);
const voice = pickBestEnglishVoice();
if (voice) u.voice = voice;
u.lang = (voice && voice.lang) || 'en-GB'; u.rate = 0.96; u.pitch = 1.0;
u.onstart = () => this.setWaveActive(true);
u.onend = () => { this.setWaveActive(false); if (typeof onEnd === 'function') onEnd(); };
u.onerror = () => { this.setWaveActive(false); if (typeof onEnd === 'function') onEnd(); };
window.speechSynthesis.speak(u);
} catch (_) { if (typeof onEnd === 'function') onEnd(); }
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
this.stopRecordingAndSR();
this.speakingTickId = setInterval(() => { if (this.isRecording || this.srActive) this.speakingSec[partKey] = (this.speakingSec[partKey] || 0) + 1; }, 1000);
if (this.srSupported) {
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
this.micDenied = true; this.updateRecStatusUI('Mic recording unavailable in this browser — continuing in practice mode.'); return;
}
try {
if (!this.mediaStream) this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
const mimeTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', ''];
const chosenMime = mimeTypes.find((m) => !m || (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m))) || '';
this.chunks = [];
const mr = chosenMime ? new MediaRecorder(this.mediaStream, { mimeType: chosenMime }) : new MediaRecorder(this.mediaStream);
mr.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) this.chunks.push(ev.data); };
mr.onstop = () => {
if (this.chunks.length) {
const blob = new Blob(this.chunks, { type: chosenMime || 'audio/webm' });
this.recordings[partKey] = { url: URL.createObjectURL(blob), blob, ext: (chosenMime || '').includes('mp4') ? 'm4a' : 'webm' };
}
this.chunks = [];
};
this.recorder = mr; this.isRecording = true; mr.start();
this.updateRecStatusUI('Recording your response...');
} catch (_) {
this.micDenied = true; this.isRecording = false; this.updateRecStatusUI('Microphone access denied — continuing without audio recording.');
}
}
stopRecordingAndSR() {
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
el.textContent = (this.transcripts[partKey] + (this.interimText ? ' ' + this.interimText : '')).trim() || 'Listening for speech...';
}
startPart1() { this.phase = 'p1'; this.p1Idx = 0; this.updateStepper('p1'); this.renderPart1Question(true); }
renderPart1Question(isFirst) {
const item = this.p1Questions[this.p1Idx];
const stage = this.overlay.querySelector('#exStage');
stage.innerHTML = `<div class="ex-part-wrap"><div class="ex-examiner-box"><div class="ex-avatar" aria-hidden="true">EX</div><div class="ex-examiner-meta"><strong>Examiner · Part 1 (Interview)</strong><span>Topic: ${escHtml(item.topic)} · Question ${this.p1Idx + 1} of ${this.p1Questions.length}</span></div><div class="ex-wave" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div></div><div class="ex-question-card"><div class="ex-q-label">Examiner asks:</div><p class="ex-q-text">${escHtml(item.question)}</p><button type="button" class="ex-btn-ghost" id="exRepeatBtn">🔊 Repeat Question</button></div><div class="ex-rec-bar"><span class="ex-rec-dot ${this.isRecording ? 'recording' : ''}"></span><span id="exRecStatus">${this.isRecording ? 'Recording your response...' : 'Starting microphone...'}</span></div><div class="ex-transcript-box"><div class="ex-tr-label">Live Transcript ${this.srSupported ? '(Web Speech API)' : '(Unavailable in this browser)'}</div><div id="exLiveTranscript" class="ex-tr-text">${escHtml(this.transcripts.p1 || 'Speak naturally — your answer will appear here if supported.')}</div></div><div class="ex-controls"><button type="button" class="ex-btn-primary" id="exNextP1">${this.p1Idx < this.p1Questions.length - 1 ? 'Next Question →' : 'Proceed to Part 2 (Cue Card) →'}</button></div></div>`;
const spokenText = isFirst ? `Good morning. My name is Dr. Bennett and I will be your IELTS Speaking examiner today. Let's start Part 1 with a few questions about ${item.topic}. ${item.question}` : item.question;
this.speak(spokenText, () => { if (!this.isRecording && !this.micDenied) this.startRecordingFor('p1'); });
if (!this.ttsEnabled && !this.isRecording && !this.micDenied) this.startRecordingFor('p1');
stage.querySelector('#exRepeatBtn').addEventListener('click', () => this.speak(item.question));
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
stage.innerHTML = `<div class="ex-part-wrap"><div class="ex-examiner-box"><div class="ex-avatar" aria-hidden="true">EX</div><div class="ex-examiner-meta"><strong>Examiner · Part 2 (Preparation — 1 Minute)</strong><span>Read the cue card and make brief notes below</span></div><div class="ex-wave" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div></div><div class="ex-p2-grid"><div class="ex-cue-card"><div class="ex-q-label">Candidate Task Card</div><h4>${escHtml(card.prompt)}</h4>${card.bullets.length ? `<p class="ex-cue-sub">You should say:</p><ul>${card.bullets.map((b) => `<li>${escHtml(b)}</li>`).join('')}</ul>` : ''}</div><div class="ex-prep-panel"><div class="ex-timer-box"><span>Preparation Time Remaining</span><strong id="exPrepTimer" class="ex-big-timer">01:00</strong></div><label class="ex-notes-label" for="exScratchpad">Scratchpad Notes (stays visible while you speak):</label><textarea id="exScratchpad" class="ex-scratchpad" rows="6" placeholder="• Keywords, structure, Band 7+ vocabulary...">${escHtml(this.p2Notes)}</textarea></div></div><div class="ex-controls"><button type="button" class="ex-btn-primary" id="exSkipPrepBtn">Start Speaking Now →</button></div></div>`;
const notesEl = stage.querySelector('#exScratchpad');
notesEl.addEventListener('input', () => { this.p2Notes = notesEl.value; });
this.speak('Thank you. Now we move to Part 2. I am going to give you a topic and I would like you to talk about it for one to two minutes. You have one minute to prepare and make notes.');
this.timerId = setInterval(() => {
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
stage.innerHTML = `<div class="ex-part-wrap"><div class="ex-examiner-box"><div class="ex-avatar" aria-hidden="true">EX</div><div class="ex-examiner-meta"><strong>Examiner · Part 2 (Long Turn — 2 Minutes)</strong><span>Speak continuously for 1–2 minutes</span></div><div class="ex-wave" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div></div><div class="ex-p2-grid"><div class="ex-cue-card"><div class="ex-q-label">Candidate Task Card</div><h4>${escHtml(card.prompt)}</h4>${card.bullets.length ? `<ul>${card.bullets.map((b) => `<li>${escHtml(b)}</li>`).join('')}</ul>` : ''}${this.p2Notes.trim() ? `<div class="ex-saved-notes"><strong>Your Notes:</strong><pre>${escHtml(this.p2Notes)}</pre></div>` : ''}</div><div class="ex-prep-panel"><div class="ex-timer-box ex-timer-live"><span>Long Turn Countdown</span><strong id="exSpeakTimer" class="ex-big-timer">02:00</strong></div><div class="ex-rec-bar"><span class="ex-rec-dot recording"></span><span id="exRecStatus">Starting microphone...</span></div><div class="ex-transcript-box"><div class="ex-tr-label">Live Transcript</div><div id="exLiveTranscript" class="ex-tr-text">${escHtml(this.transcripts.p2 || 'Listening...')}</div></div></div></div><div class="ex-controls"><button type="button" class="ex-btn-primary" id="exFinishP2Btn">Finish Part 2 → Part 3 Discussion</button></div></div>`;
this.speak('Your preparation time is up. Please begin speaking now.', () => { this.startRecordingFor('p2'); });
if (!this.ttsEnabled) this.startRecordingFor('p2');
this.timerId = setInterval(() => {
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
stage.innerHTML = `<div class="ex-part-wrap"><div class="ex-examiner-box"><div class="ex-avatar" aria-hidden="true">EX</div><div class="ex-examiner-meta"><strong>Examiner · Part 3 (Two-Way Discussion)</strong><span>Linked to: ${escHtml(this.p2Card.title)} · Question ${this.p3Idx + 1} of ${this.p3Questions.length}</span></div><div class="ex-wave" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div></div><div class="ex-question-card"><div class="ex-q-label">Abstract Follow-up Question:</div><p class="ex-q-text" id="exP3Text">${escHtml(q)}</p><div class="ex-q-actions"><button type="button" class="ex-btn-ghost" id="exRepeatP3">🔊 Repeat Question</button><button type="button" class="ex-btn-ghost" id="exProbeBtn">💬 Ask Probing Follow-up</button></div></div><div class="ex-rec-bar"><span class="ex-rec-dot ${this.isRecording ? 'recording' : ''}"></span><span id="exRecStatus">${this.isRecording ? 'Recording your response...' : 'Starting microphone...'}</span></div><div class="ex-transcript-box"><div class="ex-tr-label">Live Transcript</div><div id="exLiveTranscript" class="ex-tr-text">${escHtml(this.transcripts.p3 || 'Develop extended, analytical answers with examples and comparisons...')}</div></div><div class="ex-controls"><button type="button" class="ex-btn-primary" id="exNextP3">${this.p3Idx < this.p3Questions.length - 1 ? 'Next Question →' : 'Finish Exam & View Scorecard →'}</button></div></div>`;
const spoken = isFirst ? `We have been talking about ${this.p2Card.title}. I would now like to ask you some more general questions related to this. ${q}` : q;
this.speak(spoken, () => { if (!this.isRecording && !this.micDenied) this.startRecordingFor('p3'); });
if (!this.ttsEnabled && !this.isRecording && !this.micDenied) this.startRecordingFor('p3');
stage.querySelector('#exRepeatP3').addEventListener('click', () => { this.speak(stage.querySelector('#exP3Text').textContent); });
stage.querySelector('#exProbeBtn').addEventListener('click', () => {
const probe = EXTRA_P3_PROBES[this.p3ProbeIdx % EXTRA_P3_PROBES.length];
this.p3ProbeIdx++;
stage.querySelector('#exP3Text').textContent = probe;
this.speak(probe);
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
const overallBand = roundIeltsBand((this.rubric.FC + this.rubric.LR + this.rubric.GRA + this.rubric.PR) / 4);
const audioItems = [{ key: 'p1', label: 'Part 1 — Interview' }, { key: 'p2', label: 'Part 2 — Cue Card Long Turn' }, { key: 'p3', label: 'Part 3 — Two-Way Discussion' }].map((p) => {
const rec = this.recordings[p.key], sec = this.speakingSec[p.key] || 0;
if (!rec) return `<div class="ex-audio-item"><strong>${p.label}</strong><span class="ws-muted-note">No audio captured (${formatMMSS(sec)})</span></div>`;
return `<div class="ex-audio-item"><div class="ex-audio-meta"><strong>${p.label}</strong><span>${formatMMSS(sec)}</span></div><audio controls src="${rec.url}"></audio><a class="ex-btn-ghost" href="${rec.url}" download="ielts-speaking-${p.key}.${rec.ext}">⬇ Download</a></div>`;
}).join('');
const fillerHtml = Object.keys(fillers.breakdown).length ? Object.entries(fillers.breakdown).sort((a, b) => b[1] - a[1]).map(([w, c]) => `<span class="ex-filler-chip">"${escHtml(w)}" ×${c}</span>`).join('') : '<span class="ws-muted-note">No filler words detected in transcript.</span>';
const rubricRows = [
{ key: 'FC', label: 'Fluency & Coherence', desc: 'Speaks at length without noticeable effort, logical linking, minimal hesitation.' },
{ key: 'LR', label: 'Lexical Resource', desc: 'Flexible topic-specific vocabulary, idiomatic expressions, effective paraphrasing.' },
{ key: 'GRA', label: 'Grammatical Range & Accuracy', desc: 'Mix of simple and complex structures, accurate tenses & conditionals.' },
{ key: 'PR', label: 'Pronunciation', desc: 'Clear articulation, natural word stress, intonation, effortless to understand.' }
].map((c) => `<div class="ex-rubric-row"><div class="ex-rubric-head"><div><strong>${c.label}</strong><p>${c.desc}</p></div><span class="ex-rubric-val" id="exVal_${c.key}">Band ${formatBand(this.rubric[c.key])}</span></div><input type="range" min="4" max="9" step="0.5" value="${this.rubric[c.key]}" data-crit="${c.key}" class="ex-band-slider" /></div>`).join('');
const stage = this.overlay.querySelector('#exStage');
stage.innerHTML = `<div class="ex-scorecard"><div class="ex-score-hero"><div><span class="ex-q-label">Post-Exam Scorecard</span><h3>Simulated Test Complete</h3><p class="ws-muted-note">Cue Card: ${escHtml(this.p2Card.title)}</p></div><div class="ex-overall-box"><span>Estimated Speaking Band</span><strong id="exOverallBand">${formatBand(overallBand)}</strong></div></div><div class="ex-stats-grid"><div class="ex-stat-card"><span>Total Speaking Time</span><strong>${formatMMSS(totalSpeakSec || this.elapsedSec)}</strong></div><div class="ex-stat-card"><span>Speaking Pace (WPM)</span><strong>${wpm != null ? `${wpm} WPM` : 'N/A'}</strong><small>${wpm != null ? (wpm >= 115 && wpm <= 165 ? 'Ideal IELTS pace' : wpm < 115 ? 'Slightly slow' : 'Slightly fast') : 'Transcript unavailable'}</small></div><div class="ex-stat-card"><span>Transcribed Words</span><strong>${totalWords || '—'}</strong></div><div class="ex-stat-card"><span>Filler Words</span><strong>${combinedTranscript ? fillers.total : '—'}</strong></div></div>${combinedTranscript ? `<div class="ex-panel-box"><h4>Filler Word Breakdown</h4><div class="ex-filler-chips">${fillerHtml}</div></div>` : ''}<div class="ex-panel-box"><h4>Recordings Replay &amp; Download</h4><div class="ex-audio-list">${audioItems}</div></div><div class="ex-panel-box"><h4>4-Criteria IELTS Speaking Self-Check Rubric</h4><div class="ex-rubric-grid">${rubricRows}</div></div>${combinedTranscript ? `<details class="ex-panel-box ex-transcript-details"><summary>View Full Session Transcript</summary><div class="ex-tr-part"><strong>Part 1:</strong> ${escHtml(this.transcripts.p1 || '—')}</div><div class="ex-tr-part"><strong>Part 2:</strong> ${escHtml(this.transcripts.p2 || '—')}</div><div class="ex-tr-part"><strong>Part 3:</strong> ${escHtml(this.transcripts.p3 || '—')}</div></details>` : ''}<div class="ex-controls"><button type="button" class="ex-btn-primary" id="exSaveBtn">Save Session to Progress</button><button type="button" class="ex-btn-ghost" id="exDoneBtn">Close Simulator</button></div></div>`;
stage.querySelectorAll('.ex-band-slider').forEach((sl) => {
sl.addEventListener('input', () => {
const k = sl.dataset.crit;
this.rubric[k] = parseFloat(sl.value);
stage.querySelector(`#exVal_${k}`).textContent = `Band ${formatBand(this.rubric[k])}`;
stage.querySelector('#exOverallBand').textContent = formatBand(roundIeltsBand((this.rubric.FC + this.rubric.LR + this.rubric.GRA + this.rubric.PR) / 4));
});
});
stage.querySelector('#exSaveBtn').addEventListener('click', (e) => {
if (this.sessionSaved) return;
const ov = roundIeltsBand((this.rubric.FC + this.rubric.LR + this.rubric.GRA + this.rubric.PR) / 4);
const sessions = readStorage(STORAGE_SPEAKING, []);
sessions.unshift({ id: 'sp_' + Date.now(), date: new Date().toISOString(), cueCard: this.p2Card.title, speakingSec: totalSpeakSec || this.elapsedSec, words: totalWords, wpm, fillers: fillers.total, rubric: Object.assign({}, this.rubric), overall: ov });
writeStorage(STORAGE_SPEAKING, sessions.slice(0, 30));
this.sessionSaved = true;
e.currentTarget.textContent = '✓ Saved to Speaking History';
e.currentTarget.disabled = true;
refreshSpeakingCard();
});
stage.querySelector('#exDoneBtn').addEventListener('click', () => this.close());
}
}
function buildSpeakingCardInner() {
const sessions = readStorage(STORAGE_SPEAKING, []);
const count = sessions.length;
const best = count ? Math.max.apply(null, sessions.map((s) => Number(s.overall) || 0)) : null;
const recentHtml = count ? `<div class="ex-history-list">${sessions.slice(0, 4).map((s) => `<div class="ex-history-row"><span>${escHtml(s.cueCard || 'Full Speaking Sim')}</span><span>${new Date(s.date).toLocaleDateString()} · ${formatMMSS(s.speakingSec || 0)}${s.wpm ? ` · ${s.wpm} WPM` : ''}</span><strong>Band ${formatBand(s.overall)}</strong></div>`).join('')}</div>` : '';
return `<div class="ex-launch-top"><div><span class="ex-badge">PART 1 → PART 2 → PART 3</span><h3>Full Simulated Examiner Mode</h3><p>Realistic 3-part IELTS Speaking exam with spoken examiner prompts, 1-min prep + 2-min long turn cue card, linked Part 3 abstract discussion, audio replay/download, live transcript pacing, and 4-criteria scorecard.</p></div><div class="ex-launch-actions"><button type="button" class="ex-btn-primary" id="wsStartExaminerBtn">Start Full Examiner Simulation</button>${count ? `<div class="ex-launch-stats">${count} session${count > 1 ? 's' : ''} · Best: <strong>Band ${formatBand(best)}</strong></div>` : ''}</div></div>${recentHtml}`;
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
