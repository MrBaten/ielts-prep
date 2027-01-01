(function () {
"use strict";
var STORAGE_KEYS = {
CD_MOCKS: "ielts-pro-cdmocks",
MISTAKES: "ielts-pro-mistakes",
MASTERED: "ielts-pro-mistake-mastered",
STUDY_PLAN: "ielts-pro-studyplan"
};
var WIDGET_IDS = {
STYLES: "ap-styles",
WEAKSPOTS: "ap-weakspots-card",
PRACTICE_SUMMARY: "ap-practice-summary",
STUDY_PLAN: "ap-studyplan-card",
RETRY_MODAL: "ap-retry-modal"
};
var OWN_STORAGE_KEYS = {};
OWN_STORAGE_KEYS[STORAGE_KEYS.CD_MOCKS] = true;
OWN_STORAGE_KEYS[STORAGE_KEYS.MISTAKES] = true;
OWN_STORAGE_KEYS[STORAGE_KEYS.MASTERED] = true;
OWN_STORAGE_KEYS[STORAGE_KEYS.STUDY_PLAN] = true;
var uiState = {
filter: "all",
editingPlan: false,
planExpanded: false,
modalOpen: false,
modalQueue: [],
modalIndex: 0,
modalRevealed: false,
modalUserInput: "",
modalSessionMastered: 0,
modalSessionReviewed: 0,
observerPaused: false
};
var FALLBACK_TIPS = {
"True/False/Not Given": "Verify every qualifier (always, only, most). FALSE means the passage directly contradicts the statement; NOT GIVEN means the information is absent—never infer from outside knowledge.",
"Yes/No/Not Given": "Focus on the writer's opinions and claims rather than bare facts. Track attitude markers (however, arguably, fails to) to distinguish NO from NOT GIVEN.",
"Matching Headings": "Read the first and last sentences of each paragraph to capture the main idea, not minor examples. Cross off used headings and watch out for distractor keywords repeated verbatim.",
"Matching Information": "Scan for concrete anchors (dates, names, numbers, technical terms) first, then verify whether the paragraph actually matches the full paraphrase in the prompt.",
"Matching Features": "Underline all occurrences of each listed name/entity in the passage before reading the statements, then compare statements against only those highlighted zones.",
"Matching Sentence Endings": "Predict the grammatical structure and logical link needed after the stem before scanning endings. Check that the completed sentence matches the passage's exact meaning.",
"Summary Completion": "Check the word-limit rule first and identify the required part of speech (noun, verb, adjective) for each blank. Locate the matching section of the passage using synonyms.",
"Sentence Completion": "Respect the exact word/number limit. Copy words directly from the passage without changing spelling, and re-read the completed sentence for grammar agreement.",
"Multiple Choice": "Eliminate clearly wrong options first—especially extremes or half-true distractors. Confirm why the remaining choice matches the passage or audio rather than just sharing a keyword.",
"Short Answer": "Identify the question word (Who, When, How many) and check the word limit. Scan for paraphrases of the key nouns and copy the exact answer words.",
"Diagram/Flowchart Labeling": "Trace the process order or spatial layout first so you know what type of word fits each label. Listen or scan for sequence markers (first, next, connected to).",
"Map/Plan Labeling": "Orient yourself on the compass and starting point before the audio begins. Track directional cues (opposite, just past, clockwise, to the left of) and keep your pencil moving with the speaker.",
"Form Completion": "Predict the data type for every blank (postcode, date, price, surname) during preview time. Watch for self-corrections where the speaker changes a number or spelling.",
"Note/Table Completion": "Use the column headers and bullet hierarchy as signposts to stay synchronized with the speaker. Stick strictly to the word limit and check plural '-s' endings.",
"Matching": "Read the numbered list and lettered options before audio starts; paraphrase the options in your head because the recording rarely repeats the exact phrasing."
};
function safeJsonParse(raw, fallback) {
if (typeof raw !== "string" || !raw) return fallback;
try {
return JSON.parse(raw);
} catch (_e) {
return fallback;
}
}
function safeGetStorage(key, fallback) {
try {
return safeJsonParse(window.localStorage.getItem(key), fallback);
} catch (_e) {
return fallback;
}
}
function safeSetStorage(key, value) {
try {
window.localStorage.setItem(key, JSON.stringify(value));
return true;
} catch (_e) {
return false;
}
}
function escapeHtml(str) {
if (str === null || str === undefined) return "";
return String(str)
.replace(/&/g, "&amp;")
.replace(/</g, "&lt;")
.replace(/>/g, "&gt;")
.replace(/"/g, "&quot;")
.replace(/'/g, "&#39;");
}
function formatDateKey(date) {
var d = date instanceof Date ? date : new Date(date);
if (isNaN(d.getTime())) d = new Date();
var y = d.getFullYear();
var m = String(d.getMonth() + 1).padStart(2, "0");
var day = String(d.getDate()).padStart(2, "0");
return y + "-" + m + "-" + day;
}
function parseDateKey(str) {
if (!str || typeof str !== "string") return null;
var match = str.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
if (!match) {
var parsed = new Date(str);
return isNaN(parsed.getTime()) ? null : new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}
var y = parseInt(match[1], 10);
var m = parseInt(match[2], 10) - 1;
var d = parseInt(match[3], 10);
var dt = new Date(y, m, d);
return isNaN(dt.getTime()) ? null : dt;
}
function getTodayMidnight() {
var now = new Date();
return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}
function daysBetween(startDate, endDate) {
var msPerDay = 86400000;
return Math.round((endDate.getTime() - startDate.getTime()) / msPerDay);
}
function addDays(date, offset) {
var d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
d.setDate(d.getDate() + offset);
return d;
}
function clamp(num, min, max) {
return Math.max(min, Math.min(max, num));
}
function normalizeTextForCompare(str) {
return String(str || "")
.toLowerCase()
.replace(/[^a-z0-9\s]/g, " ")
.replace(/\s+/g, " ")
.trim();
}
function simpleHash(str) {
var h = 5381;
var s = String(str || "");
for (var i = 0; i < s.length; i++) {
h = ((h << 5) + h) ^ s.charCodeAt(i);
}
return "m_" + (h >>> 0).toString(36);
}
function normalizeSkill(rawSkill, rawType) {
var s = String(rawSkill || "").toLowerCase().trim();
if (s === "r" || s.indexOf("read") !== -1) return "reading";
if (s === "l" || s.indexOf("listen") !== -1) return "listening";
if (s === "w" || s.indexOf("writ") !== -1) return "writing";
if (s === "s" || s.indexOf("speak") !== -1) return "speaking";
var t = String(rawType || "").toLowerCase();
if (
t.indexOf("tfng") !== -1 ||
t.indexOf("true/false") !== -1 ||
t.indexOf("true false") !== -1 ||
t.indexOf("ynng") !== -1 ||
t.indexOf("yes/no") !== -1 ||
t.indexOf("heading") !== -1 ||
t.indexOf("paragraph") !== -1 ||
t.indexOf("passage") !== -1
) {
return "reading";
}
if (
t.indexOf("map") !== -1 ||
t.indexOf("plan") !== -1 ||
t.indexOf("form") !== -1 ||
t.indexOf("audio") !== -1 ||
t.indexOf("section 1") !== -1 ||
t.indexOf("section 2") !== -1 ||
t.indexOf("section 3") !== -1 ||
t.indexOf("section 4") !== -1 ||
t.indexOf("part 1") !== -1 ||
t.indexOf("part 2") !== -1
) {
return "listening";
}
return "reading";
}
function normalizeQuestionType(rawType, skill) {
var raw = String(rawType || "").trim();
if (!raw) return skill === "listening" ? "Note/Table Completion" : "Multiple Choice";
var lower = raw.toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
if (lower === "tfng" || lower.indexOf("t/f/ng") !== -1 || lower.indexOf("true false") !== -1 || lower.indexOf("true/false") !== -1) {
return "True/False/Not Given";
}
if (lower === "ynng" || lower.indexOf("y/n/ng") !== -1 || lower.indexOf("yes no") !== -1 || lower.indexOf("yes/no") !== -1) {
return "Yes/No/Not Given";
}
if (lower.indexOf("heading") !== -1) {
return "Matching Headings";
}
if (lower.indexOf("matching info") !== -1 || lower.indexOf("match info") !== -1 || lower.indexOf("paragraph info") !== -1) {
return "Matching Information";
}
if (lower.indexOf("matching feature") !== -1 || lower.indexOf("match feature") !== -1 || lower.indexOf("classification") !== -1) {
return "Matching Features";
}
if (lower.indexOf("sentence ending") !== -1) {
return "Matching Sentence Endings";
}
if (lower.indexOf("summary") !== -1) {
return "Summary Completion";
}
if (lower.indexOf("sentence comp") !== -1 || lower === "sentence") {
return "Sentence Completion";
}
if (lower.indexOf("form") !== -1) {
return "Form Completion";
}
if (lower.indexOf("map") !== -1 || lower.indexOf("plan") !== -1) {
return "Map/Plan Labeling";
}
if (lower.indexOf("diagram") !== -1 || lower.indexOf("flowchart") !== -1 || lower.indexOf("flow chart") !== -1 || lower.indexOf("label") !== -1) {
return "Diagram/Flowchart Labeling";
}
if (lower.indexOf("table") !== -1 || lower.indexOf("note") !== -1) {
return "Note/Table Completion";
}
if (lower === "mcq" || lower === "mc" || lower.indexOf("multiple choice") !== -1 || lower.indexOf("multi choice") !== -1) {
return "Multiple Choice";
}
if (lower.indexOf("short answer") !== -1 || lower === "saq") {
return "Short Answer";
}
if (lower.indexOf("match") !== -1) {
return "Matching";
}
if (raw === raw.toLowerCase()) {
return raw.replace(/\b\w/g, function (c) { return c.toUpperCase(); });
}
return raw;
}
function discoverAppStore() {
var best = null;
var bestScore = -1;
try {
for (var i = 0; i < window.localStorage.length; i++) {
var key = window.localStorage.key(i);
if (!key || OWN_STORAGE_KEYS[key]) continue;
var val = window.localStorage.getItem(key);
if (!val || val.charAt(0) !== "{") continue;
if (val.indexOf('"docs"') === -1) continue;
var parsed = safeJsonParse(val, null);
if (!parsed || typeof parsed !== "object" || !parsed.docs || typeof parsed.docs !== "object") {
continue;
}
var docs = parsed.docs;
var score = 1;
if (docs.drills) score += 3;
if (docs.settings) score += 3;
if (docs.mocks) score += 2;
var docKeys = Object.keys(docs);
for (var j = 0; j < docKeys.length; j++) {
if (docKeys[j].indexOf("m_") === 0) {
score += 2;
break;
}
}
if (score > bestScore) {
bestScore = score;
best = { key: key, data: parsed, docs: docs };
}
}
} catch (_e) {
}
return best || { key: null, data: null, docs: {} };
}
function getMasteredState() {
var raw = safeGetStorage(STORAGE_KEYS.MASTERED, null);
var state = {
mastered: {},
stats: { retryStreak: 0, bestStreak: 0, totalMastered: 0, totalRetries: 0 }
};
if (!raw) return state;
if (Array.isArray(raw)) {
for (var i = 0; i < raw.length; i++) {
state.mastered[String(raw[i])] = { masteredAt: Date.now() };
}
state.stats.totalMastered = raw.length;
return state;
}
if (typeof raw === "object") {
if (raw.mastered && typeof raw.mastered === "object") {
state.mastered = raw.mastered;
if (raw.stats && typeof raw.stats === "object") {
state.stats.retryStreak = Number(raw.stats.retryStreak) || 0;
state.stats.bestStreak = Number(raw.stats.bestStreak) || 0;
state.stats.totalMastered = Number(raw.stats.totalMastered) || Object.keys(state.mastered).length;
state.stats.totalRetries = Number(raw.stats.totalRetries) || 0;
} else {
state.stats.totalMastered = Object.keys(state.mastered).length;
}
} else {
var keys = Object.keys(raw);
for (var k = 0; k < keys.length; k++) {
if (raw[keys[k]]) state.mastered[keys[k]] = raw[keys[k]];
}
state.stats.totalMastered = Object.keys(state.mastered).length;
}
}
return state;
}
function saveMasteredState(state) {
state.stats.totalMastered = Object.keys(state.mastered).length;
safeSetStorage(STORAGE_KEYS.MASTERED, state);
}
function extractMistakeObject(item, fallbackId, sourceLabel) {
if (!item || typeof item !== "object") return null;
var rawSkill = item.skill || item.module || item.section || item.domain || "";
var rawType = item.qtype || item.qType || item.questionType || item.type || item.category || item.tag || item.topic || "";
// The app's own mistake notes keep the type in "source", and the question and answer in "wrong" and "right".
var own = item.wrong != null && item.right != null;
if (own && !rawType && item.source && item.source !== "AI feedback") rawType = item.source;
var skill = normalizeSkill(rawSkill, rawType);
if (skill !== "reading" && skill !== "listening") return null;
var qtype = rawType ? normalizeQuestionType(rawType, skill) : "Other";
if (own) {
var parts = String(item.wrong).split(" \u2192 I answered: ");
item = { id: item.id, date: item.date, explanation: item.note || "", answer: item.right, question: parts[0], userAnswer: parts[1] || "" };
}
var question = item.question || item.prompt || item.q || item.text || item.stem || item.title || "";
var context = item.context || item.passage || item.excerpt || item.transcript || item.snippet || "";
var answer = item.answer || item.correctAnswer || item.correct || item.solution || item.key || "";
var userAnswer = item.userAnswer || item.yourAnswer || item.wrongAnswer || item.given || "";
var explanation = item.explanation || item.why || item.note || item.notes || item.reason || item.tip || "";
if (!question && !context && !answer && !explanation) return null;
if (!question) {
question = context ? "Review this logged " + qtype + " item:" : "Self-test on " + qtype + " mistake";
}
var id = item.id || item._id || fallbackId || simpleHash(skill + "|" + qtype + "|" + question + "|" + answer);
return {
id: String(id),
skill: skill,
qtype: qtype,
question: String(question),
context: String(context),
answer: String(answer),
userAnswer: String(userAnswer),
explanation: String(explanation),
source: sourceLabel || "app",
createdAt: item.date || item.ts || item.createdAt || item.timestamp || null
};
}
function collectAnalyticsData() {
var app = discoverAppStore();
var docs = app.docs || {};
var drillsList = [];
if (docs.drills) {
if (Array.isArray(docs.drills.list)) drillsList = docs.drills.list;
else if (Array.isArray(docs.drills)) drillsList = docs.drills;
}
var mocksList = [];
if (docs.mocks) {
if (Array.isArray(docs.mocks.list)) mocksList = docs.mocks.list;
else if (Array.isArray(docs.mocks)) mocksList = docs.mocks;
}
var cdMocksRaw = safeGetStorage(STORAGE_KEYS.CD_MOCKS, []);
var cdMocks = Array.isArray(cdMocksRaw)
? cdMocksRaw
: (cdMocksRaw && (cdMocksRaw.list || cdMocksRaw.history || cdMocksRaw.attempts || cdMocksRaw.results)) || [];
if (!Array.isArray(cdMocks)) cdMocks = [];
var extMistakesRaw = safeGetStorage(STORAGE_KEYS.MISTAKES, []);
var extMistakesList = [];
if (Array.isArray(extMistakesRaw)) {
extMistakesList = extMistakesRaw;
} else if (extMistakesRaw && typeof extMistakesRaw === "object") {
if (Array.isArray(extMistakesRaw.list)) extMistakesList = extMistakesRaw.list;
else if (Array.isArray(extMistakesRaw.items)) extMistakesList = extMistakesRaw.items;
else {
Object.keys(extMistakesRaw).forEach(function (k) {
var v = extMistakesRaw[k];
if (v && typeof v === "object") extMistakesList.push(Object.assign({ id: k }, v));
});
}
}
var mistakeMap = {};
var allMistakes = [];
function registerMistake(m) {
if (!m) return;
if (!mistakeMap[m.id]) {
mistakeMap[m.id] = m;
allMistakes.push(m);
}
}
Object.keys(docs).forEach(function (docKey) {
if (docKey.indexOf("m_") !== 0) return;
var doc = docs[docKey];
if (!doc) return;
if (Array.isArray(doc)) {
doc.forEach(function (entry, idx) {
registerMistake(extractMistakeObject(entry, docKey + "_" + idx, "app"));
});
} else if (Array.isArray(doc.list) || Array.isArray(doc.items) || Array.isArray(doc.mistakes)) {
var arr = doc.list || doc.items || doc.mistakes;
arr.forEach(function (entry, idx) {
registerMistake(extractMistakeObject(entry, docKey + "_" + idx, "app"));
});
} else {
registerMistake(extractMistakeObject(doc, docKey, "app"));
}
});
extMistakesList.forEach(function (entry, idx) {
registerMistake(extractMistakeObject(entry, "ext_" + idx, "ielts-pro-mistakes"));
});
var buckets = {};
function ensureBucket(skill, qtype) {
var key = skill + "::" + qtype;
if (!buckets[key]) {
buckets[key] = {
key: key,
skill: skill,
qtype: qtype,
correct: 0,
total: 0,
mistakes: 0,
loggedMistakes: 0
};
}
return buckets[key];
}
drillsList.forEach(function (d) {
if (!d || typeof d !== "object") return;
var rawSkill = d.skill || d.module || d.section || d.domain || "";
var rawType = d.qtype || d.questionType || d.type || d.category || d.topic || d.name || "";
var skill = normalizeSkill(rawSkill, rawType);
if (skill !== "reading" && skill !== "listening") return;
var qtype = normalizeQuestionType(rawType, skill);
var total = Number(d.total != null ? d.total : (d.count != null ? d.count : (d.questions != null ? d.questions : 0))) || 0;
var correct = Number(d.correct != null ? d.correct : (d.score != null ? d.score : (d.right != null ? d.right : 0))) || 0;
var wrong = Number(d.wrong != null ? d.wrong : (d.mistakes != null ? d.mistakes : Math.max(0, total - correct))) || 0;
if (total === 0 && (correct > 0 || wrong > 0)) {
total = correct + wrong;
}
if (total === 0 && typeof d.pct === "number") {
total = 10;
correct = Math.round((d.pct / 100) * 10);
wrong = total - correct;
}
if (total > 0) {
var b = ensureBucket(skill, qtype);
b.correct += Math.min(correct, total);
b.total += total;
b.mistakes += Math.max(0, total - Math.min(correct, total));
}
if (Array.isArray(d.wrongItems)) {
d.wrongItems.forEach(function (wi, idx) {
registerMistake(extractMistakeObject(
Object.assign({ skill: skill, qtype: qtype }, wi),
"drill_" + (d.id || d.ts || idx) + "_" + idx,
"drill"
));
});
}
});
cdMocks.forEach(function (mock, mIdx) {
if (!mock || typeof mock !== "object") return;
var sections = [];
if (Array.isArray(mock.breakdown)) sections = sections.concat(mock.breakdown);
if (Array.isArray(mock.questions)) sections = sections.concat(mock.questions);
if (mock.reading && Array.isArray(mock.reading.questions)) {
mock.reading.questions.forEach(function (q) {
sections.push(Object.assign({ skill: "reading" }, q));
});
}
if (mock.listening && Array.isArray(mock.listening.questions)) {
mock.listening.questions.forEach(function (q) {
sections.push(Object.assign({ skill: "listening" }, q));
});
}
sections.forEach(function (q, qIdx) {
if (!q || typeof q !== "object") return;
var skill = normalizeSkill(q.skill || q.section, q.qtype || q.type);
if (skill !== "reading" && skill !== "listening") return;
var qtype = normalizeQuestionType(q.qtype || q.questionType || q.type, skill);
var b = ensureBucket(skill, qtype);
if (typeof q.total === "number" && q.total > 0) {
var c = Number(q.correct) || 0;
b.correct += Math.min(c, q.total);
b.total += q.total;
b.mistakes += Math.max(0, q.total - Math.min(c, q.total));
} else if (typeof q.isCorrect === "boolean" || typeof q.correct === "boolean") {
var ok = q.isCorrect === true || q.correct === true;
b.total += 1;
if (ok) b.correct += 1;
else {
b.mistakes += 1;
registerMistake(extractMistakeObject(
Object.assign({ skill: skill, qtype: qtype }, q),
"cdmock_" + mIdx + "_" + qIdx,
"cdmock"
));
}
}
});
});
allMistakes.forEach(function (m) {
if (m.qtype === "Other") return;
var b = ensureBucket(m.skill, m.qtype);
b.loggedMistakes += 1;
if (b.mistakes < b.loggedMistakes) {
b.mistakes = b.loggedMistakes;
}
if (b.total < b.mistakes) {
b.total = b.mistakes;
}
});
var statsList = Object.keys(buckets).map(function (k) {
var b = buckets[k];
var accuracy = b.total > 0 ? Math.round((b.correct / b.total) * 100) : 0;
return {
key: b.key,
skill: b.skill,
qtype: b.qtype,
correct: b.correct,
total: b.total,
mistakes: b.mistakes,
loggedMistakes: b.loggedMistakes,
accuracy: accuracy
};
});
statsList.sort(function (a, b) {
if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
if (b.mistakes !== a.mistakes) return b.mistakes - a.mistakes;
return b.total - a.total;
});
var masteredState = getMasteredState();
var activeMistakes = allMistakes.filter(function (m) {
return !masteredState.mastered[m.id];
});
return {
appKey: app.key,
docs: docs,
settings: docs.settings || {},
drillsList: drillsList,
mocksList: mocksList,
cdMocks: cdMocks,
statsList: statsList,
allMistakes: allMistakes,
activeMistakes: activeMistakes,
masteredState: masteredState
};
}
function getActionableTip(qtype, skill) {
var d4 = window.IELTS_DATA4;
var normTarget = normalizeTextForCompare(qtype);
function extractTipFromEntry(entry) {
if (!entry) return "";
if (typeof entry === "string") return entry;
if (Array.isArray(entry.tips) && entry.tips.length) return entry.tips[0];
return entry.tip || entry.strategy || entry.advice || entry.desc || entry.description || entry.how || "";
}
function searchPool(pool) {
if (!pool) return "";
if (Array.isArray(pool)) {
for (var i = 0; i < pool.length; i++) {
var item = pool[i];
if (!item || typeof item !== "object") continue;
var label = item.name || item.title || item.type || item.qtype || item.id || "";
var normLabel = normalizeTextForCompare(normalizeQuestionType(label, skill));
if (normLabel === normTarget || normalizeTextForCompare(label) === normTarget) {
var found = extractTipFromEntry(item);
if (found) return found;
}
}
} else if (typeof pool === "object") {
var keys = Object.keys(pool);
for (var k = 0; k < keys.length; k++) {
var key = keys[k];
var normKey = normalizeTextForCompare(normalizeQuestionType(key, skill));
if (normKey === normTarget || normalizeTextForCompare(key) === normTarget) {
var foundVal = extractTipFromEntry(pool[key]);
if (foundVal) return foundVal;
}
}
}
return "";
}
if (d4 && typeof d4 === "object") {
var primaryPool = skill === "listening" ? d4.LQ : d4.RQ;
var secondaryPool = skill === "listening" ? d4.RQ : d4.LQ;
var tip = searchPool(primaryPool) || searchPool(secondaryPool);
if (tip) return tip;
}
return FALLBACK_TIPS[qtype] || "Review your logged errors for this question type, focus on paraphrased keywords in the prompt, and time yourself strictly on a 10-question focused drill.";
}
function estimateCurrentBandFromMocks(mocksList, cdMocks) {
var bands = [];
var combined = (mocksList || []).concat(cdMocks || []);
combined.forEach(function (m) {
if (!m || typeof m !== "object") return;
var b = Number(m.overall != null ? m.overall : (m.band != null ? m.band : m.score));
if (!isNaN(b) && b >= 1 && b <= 9) bands.push(b);
});
if (!bands.length) return null;
var recent = bands.slice(-3);
var avg = recent.reduce(function (a, c) { return a + c; }, 0) / recent.length;
return Math.round(avg * 2) / 2;
}
function loadStudyPlan(data) {
var settings = window.IELTSApp ? window.IELTSApp.settings() : ((data && data.settings) || {});
var saved = safeGetStorage(STORAGE_KEYS.STUDY_PLAN, null);
var today = getTodayMidnight();
var todayKey = formatDateKey(today);
var appExamDate = settings.exam || settings.examDate || settings.testDate || "";
var appTargetBand = Number(settings.target || settings.targetBand);
if (isNaN(appTargetBand) || appTargetBand < 4 || appTargetBand > 9) appTargetBand = 7.5;
var appCurrentBand = Number(settings.current || settings.currentBand);
if (isNaN(appCurrentBand) || appCurrentBand < 3 || appCurrentBand > 9) {
appCurrentBand = estimateCurrentBandFromMocks(data.mocksList, data.cdMocks);
}
var defaultExamDate = formatDateKey(addDays(today, 45));
var hasConfiguredExamDate = Boolean(appExamDate);
var plan = {
examDate: appExamDate || defaultExamDate, // the app settings are the only source of the exam date
hasConfiguredExamDate: hasConfiguredExamDate,
targetBand: appTargetBand,
currentBandSet: Boolean(saved && (saved.currentBandSet || (saved.currentBandSet == null && typeof saved.currentBand === "number" && saved.currentBand !== 6))),
currentBand: appCurrentBand,
dailyMinsSet: Boolean(saved && (saved.dailyMinsSet || (saved.dailyMinsSet == null && typeof saved.dailyMins === "number" && saved.dailyMins !== 90))),
dailyMins: { tired: 30, normal: 90, good: 150 }[settings.dayType] || 90,
studyDaysPerWeek: (saved && typeof saved.studyDaysPerWeek === "number") ? clamp(saved.studyDaysPerWeek, 1, 7) : 6,
completedLog: (saved && saved.completedLog && typeof saved.completedLog === "object") ? saved.completedLog : {},
planStartDate: (saved && saved.planStartDate) || todayKey,
rebalanceResetAt: (saved && saved.rebalanceResetAt) || null
};
if (plan.currentBandSet) plan.currentBand = saved.currentBand;
if (plan.dailyMinsSet) plan.dailyMins = clamp(saved.dailyMins, 20, 360);
if (!saved && !(window.IELTSApp && window.IELTSApp.isWelcome())) {
safeSetStorage(STORAGE_KEYS.STUDY_PLAN, plan);
}
return plan;
}
function saveStudyPlan(plan) {
safeSetStorage(STORAGE_KEYS.STUDY_PLAN, plan);
}
function getExamPhase(daysLeft) {
if (daysLeft > 60) {
return { name: "Foundation", label: "Building basics", tone: "accent", desc: "Build core vocabulary, grammar range, and untimed accuracy." };
}
if (daysLeft >= 30) {
return { name: "Skill Building", label: "Building skills", tone: "good", desc: "Target weak question types and build section-level pacing." };
}
if (daysLeft >= 14) {
return { name: "Exam Sprint", label: "Exam practice", tone: "warn", desc: "High-frequency timed drills, full CD mocks, and mistake elimination." };
}
return { name: "Final Taper", label: "Final review", tone: "bad", desc: "Sharpen weak spots, review mistake bank, and avoid burnout." };
}
function computeRebalance(plan, data) {
var today = getTodayMidnight();
var startDate = parseDateKey(plan.rebalanceResetAt || plan.planStartDate) || today;
var windowDays = 0;
var activeDays = 0;
var appActivityDates = {};
(data.drillsList || []).concat(data.cdMocks || [], data.mocksList || []).forEach(function (item) {
if (!item || typeof item !== "object") return;
var rawTs = item.date || item.ts || item.createdAt || item.timestamp;
if (!rawTs) return;
var d = typeof rawTs === "number" ? new Date(rawTs) : parseDateKey(String(rawTs));
if (d && !isNaN(d.getTime())) {
appActivityDates[formatDateKey(d)] = true;
}
});
for (var offset = 1; offset <= 7; offset++) {
var day = addDays(today, -offset);
if (day.getTime() < startDate.getTime()) continue;
windowDays += 1;
var key = formatDateKey(day);
var log = plan.completedLog[key];
var completedCount = 0;
if (log && typeof log === "object") {
Object.keys(log).forEach(function (k) {
if (k !== "minsCompleted" && k !== "updatedAt" && log[k] === true) completedCount += 1;
});
}
if (completedCount > 0 || appActivityDates[key]) {
activeDays += 1;
}
}
var expectedDays = windowDays > 0 ? Math.max(1, Math.round((windowDays * plan.studyDaysPerWeek) / 7)) : 0;
var missedDays = Math.max(0, expectedDays - activeDays);
var extraMins = 0;
if (missedDays > 0) {
var rawExtra = Math.round((missedDays * plan.dailyMins * 0.25) / Math.max(2, plan.studyDaysPerWeek - 1));
var maxCap = Math.min(30, Math.max(15, Math.round(plan.dailyMins * 0.35)));
extraMins = clamp(Math.max(10, rawExtra), 10, maxCap);
extraMins = Math.round(extraMins / 5) * 5;
}
return {
windowDays: windowDays,
activeDays: activeDays,
expectedDays: expectedDays,
missedDays: missedDays,
extraMins: extraMins
};
}
function computeStudyStreak(plan) {
var today = getTodayMidnight();
var streak = 0;
function hasActivity(dateKey) {
var log = plan.completedLog[dateKey];
if (!log || typeof log !== "object") return false;
return Object.keys(log).some(function (k) {
return k !== "minsCompleted" && k !== "updatedAt" && log[k] === true;
});
}
var todayKey = formatDateKey(today);
var startOffset = hasActivity(todayKey) ? 0 : 1;
for (var i = startOffset; i < 365; i++) {
var key = formatDateKey(addDays(today, -i));
if (hasActivity(key)) streak += 1;
else break;
}
return streak;
}
function buildAdaptiveQuotas(plan, phase, bandGap, rebalance, data) {
var effectiveMins = plan.dailyMins + rebalance.extraMins;
var weakest = data.statsList.length > 0 ? data.statsList[0] : null;
var unmasteredCount = data.activeMistakes.length;
var weights = {
Foundation: { vocab: 0.25, weakDrill: 0.30, write: 0.25, speak: 0.20 },
"Skill Building": { vocab: 0.18, weakDrill: 0.37, write: 0.25, speak: 0.20 },
"Exam Sprint": { vocab: 0.12, weakDrill: 0.40, write: 0.28, speak: 0.20 },
"Final Taper": { vocab: 0.15, weakDrill: 0.40, write: 0.25, speak: 0.20 }
}[phase.name] || { vocab: 0.20, weakDrill: 0.35, write: 0.25, speak: 0.20 };
if (bandGap >= 1.5) {
weights.weakDrill += 0.05;
weights.vocab = Math.max(0.10, weights.vocab - 0.05);
}
var vocabMins = Math.max(10, Math.round((effectiveMins * weights.vocab) / 5) * 5);
var drillMins = Math.max(15, Math.round((effectiveMins * weights.weakDrill) / 5) * 5);
var writeMins = Math.max(15, Math.round((effectiveMins * weights.write) / 5) * 5);
var speakMins = Math.max(10, effectiveMins - vocabMins - drillMins - writeMins);
var vocabCards = clamp(Math.round(vocabMins * 1.4), 10, 45);
var drillQuestions = clamp(Math.round(drillMins * 0.65), 8, 30);
var weakTitle = weakest
? "Weakest type: " + weakest.qtype + " (" + (weakest.skill === "reading" ? "Reading" : "Listening") + ")"
: "Reading or Listening exercise";
var weakMeta = weakest
? "About " + drillQuestions + " questions, " + drillMins + " min. You get " + weakest.accuracy + "% right now"
: "About " + drillQuestions + " questions, " + drillMins + " min";
var writeTitle = phase.name === "Final Taper"
? "Review your essays and mistakes"
: (bandGap >= 1.0 ? "Write one timed essay" : "Writing Task 1 or Task 2");
var speakTitle = phase.name === "Exam Sprint" || phase.name === "Final Taper"
? "Full speaking practice, Parts 1 to 3"
: "Speaking cue card";
var todayDow = new Date().getDay();
var mockScheduleMap = {
Foundation: { freq: "Once a week, Saturday or Sunday", dueDays: [0, 6] },
"Skill Building": { freq: "Once or twice a week, Wednesday and Saturday", dueDays: [3, 6] },
"Exam Sprint": { freq: "Twice a week, Wednesday and Saturday", dueDays: [3, 6] },
"Final Taper": { freq: "Once, on Saturday", dueDays: [6] }
};
var mockSched = mockScheduleMap[phase.name] || mockScheduleMap["Skill Building"];
var isMockDueToday = mockSched.dueDays.indexOf(todayDow) !== -1;
var quotas = [
{
id: "vocab",
title: "Flashcards: " + vocabCards + " cards",
meta: vocabMins + " min",
mins: vocabMins,
actionLabel: "Cards",
actionType: "hash",
target: "#cards"
},
{
id: "weakDrill",
title: weakTitle,
meta: weakMeta,
mins: drillMins,
actionLabel: unmasteredCount > 0 ? "Practice" : "Drill",
actionType: "hash",
target: "#practice"
},
{
id: "write",
title: writeTitle,
meta: writeMins + " min",
mins: writeMins,
actionLabel: "Write",
actionType: "hash",
target: "#write"
},
{
id: "speak",
title: speakTitle,
meta: "Record yourself, " + speakMins + " min",
mins: speakMins,
actionLabel: "Speak",
actionType: "hash",
target: "#speak"
},
{
id: "cdMock",
title: isMockDueToday ? "Full mock exam (planned for today)" : "Full mock exam",
meta: mockSched.freq + (isMockDueToday ? "" : ", optional today"),
mins: isMockDueToday ? 45 : 0,
actionLabel: "Mock",
actionType: "cdmock",
target: "#cdMockHeaderBtn, #cdMockLaunchBtn"
}
];
return {
effectiveMins: effectiveMins,
quotas: quotas,
mockFreq: mockSched.freq
};
}
function injectStyles() {
if (document.getElementById(WIDGET_IDS.STYLES)) return;
var style = document.createElement("style");
style.id = WIDGET_IDS.STYLES;
style.textContent = [
".ap-card { background: var(--surface, #171a21); color: var(--ink, #e8ecf1); border: 1px solid var(--line, rgba(255,255,255,0.1)); border-radius: 14px; padding: 18px; margin: 14px 0; box-sizing: border-box; }",
".ap-card * { box-sizing: border-box; }",
".ap-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; }",
".ap-title { margin: 0; font-size: 1.08rem; font-weight: 700; color: var(--ink, #e8ecf1); display: flex; align-items: center; gap: 8px; }",
".ap-subtitle { margin: 2px 0 0; font-size: 0.84rem; color: var(--muted, #9aa4b2); }",
".ap-countdown-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }",
".ap-countdown-value { margin-top: 2px; font-size: 1.7rem; line-height: 1.1; font-weight: 800; color: var(--accent, #4f8cff); font-variant-numeric: tabular-nums; }",
".ap-details { margin: 0; }",
".ap-details > summary { cursor: pointer; color: var(--muted, #9aa4b2); font-size: 0.86rem; font-weight: 700; }",
".ap-details-body { display: grid; gap: 12px; margin-top: 12px; }",
".ap-plan-actions { justify-content: flex-end; }",
".ap-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }",
".ap-btn { appearance: none; border: 1px solid var(--line, rgba(255,255,255,0.12)); background: var(--surface-2, #1f2430); color: var(--ink, #e8ecf1); padding: 7px 12px; border-radius: 9px; font-size: 0.84rem; font-weight: 600; cursor: pointer; transition: opacity 0.15s ease, transform 0.1s ease, border-color 0.15s ease; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; }",
".ap-btn:hover { border-color: var(--accent, #4f8cff); }",
".ap-btn:active { transform: translateY(1px); }",
".ap-btn:disabled { opacity: 0.45; cursor: not-allowed; }",
".ap-btn-primary { background: var(--accent, #4f8cff); color: #fff; border-color: transparent; }",
".ap-btn-primary:hover { opacity: 0.92; border-color: transparent; }",
".ap-btn-good { background: var(--good, #22c55e); color: #0b130e; border-color: transparent; }",
".ap-btn-warn { background: var(--warn, #f59e0b); color: #161105; border-color: transparent; }",
".ap-btn { min-height: 44px; display: inline-flex; align-items: center; justify-content: center; text-decoration: none; }",
".ap-btn-sm { min-height: 40px; padding: 8px 12px; font-size: 0.82rem; border-radius: 9px; }",
".ap-pill { min-height: 40px; }",
".ap-pills { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }",
".ap-pill { border: 1px solid var(--line, rgba(255,255,255,0.12)); background: var(--surface-2, #1f2430); color: var(--muted, #9aa4b2); padding: 5px 12px; border-radius: 999px; font-size: 0.8rem; font-weight: 600; cursor: pointer; }",
".ap-pill.ap-pill-active { background: var(--accent-soft, rgba(79,140,255,0.16)); color: var(--accent, #4f8cff); border-color: var(--accent, #4f8cff); }",
".ap-badge { display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border-radius: 999px; font-size: 0.74rem; font-weight: 700; letter-spacing: 0.01em; background: var(--surface-2, #1f2430); color: var(--muted, #9aa4b2); border: 1px solid var(--line, rgba(255,255,255,0.1)); }",
".ap-badge-accent { background: var(--accent-soft, rgba(79,140,255,0.16)); color: var(--accent, #4f8cff); border-color: transparent; }",
".ap-badge-good { background: rgba(34,197,94,0.14); color: var(--good, #22c55e); border-color: transparent; }",
".ap-badge-warn { background: rgba(245,158,11,0.16); color: var(--warn, #f59e0b); border-color: transparent; }",
".ap-badge-bad { background: rgba(239,68,68,0.16); color: var(--bad, #ef4444); border-color: transparent; }",
".ap-bars { display: flex; flex-direction: column; gap: 10px; }",
".ap-bar-row { background: var(--surface-2, #1f2430); border: 1px solid var(--line, rgba(255,255,255,0.08)); border-radius: 10px; padding: 10px 12px; }",
".ap-bar-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 6px; font-size: 0.86rem; }",
".ap-bar-label { font-weight: 600; color: var(--ink, #e8ecf1); display: inline-flex; align-items: center; gap: 6px; }",
".ap-bar-metrics { display: inline-flex; align-items: center; gap: 8px; font-size: 0.8rem; color: var(--muted, #9aa4b2); }",
".ap-bar-pct { font-weight: 700; }",
".ap-track { width: 100%; height: 8px; background: var(--bg, #0f1115); border-radius: 999px; overflow: hidden; }",
".ap-fill { height: 100%; border-radius: 999px; transition: width 0.25s ease; }",
".ap-tone-good { color: var(--good, #22c55e); }",
".ap-tone-warn { color: var(--warn, #f59e0b); }",
".ap-tone-bad { color: var(--bad, #ef4444); }",
".ap-fill-good { background: var(--good, #22c55e); }",
".ap-fill-warn { background: var(--warn, #f59e0b); }",
".ap-fill-bad { background: var(--bad, #ef4444); }",
".ap-tip-box { margin-top: 14px; padding: 12px 14px; border-radius: 10px; background: var(--accent-soft, rgba(79,140,255,0.12)); border-left: 3px solid var(--accent, #4f8cff); font-size: 0.85rem; line-height: 1.45; }",
".ap-tip-label { font-weight: 700; color: var(--accent, #4f8cff); margin-bottom: 4px; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.04em; }",
".ap-empty { padding: 16px; border-radius: 10px; background: var(--surface-2, #1f2430); border: 1px dashed var(--line, rgba(255,255,255,0.16)); text-align: center; color: var(--muted, #9aa4b2); font-size: 0.88rem; }",
".ap-empty p { margin: 0 0 10px; }",
".ap-compact-banner { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 16px; }",
".ap-stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; margin-bottom: 14px; }",
".ap-stat-tile { background: var(--surface-2, #1f2430); border: 1px solid var(--line, rgba(255,255,255,0.08)); border-radius: 10px; padding: 10px 12px; }",
".ap-stat-k { font-size: 0.74rem; color: var(--muted, #9aa4b2); text-transform: uppercase; letter-spacing: 0.04em; }",
".ap-stat-v { font-size: 1.15rem; font-weight: 800; margin-top: 3px; color: var(--ink, #e8ecf1); }",
".ap-stat-sub { font-size: 0.75rem; color: var(--muted, #9aa4b2); margin-top: 2px; }",
".ap-edit-form { background: var(--surface-2, #1f2430); border: 1px solid var(--line, rgba(255,255,255,0.12)); border-radius: 10px; padding: 12px; margin-bottom: 14px; display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px; }",
".ap-field { display: flex; flex-direction: column; gap: 4px; font-size: 0.78rem; color: var(--muted, #9aa4b2); }",
".ap-input { background: var(--bg, #0f1115); color: var(--ink, #e8ecf1); border: 1px solid var(--line, rgba(255,255,255,0.16)); border-radius: 8px; padding: 7px 9px; font-size: 0.86rem; width: 100%; }",
".ap-edit-actions { grid-column: 1 / -1; display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }",
".ap-progress-wrap { margin-bottom: 12px; }",
".ap-progress-meta { display: flex; justify-content: space-between; align-items: center; font-size: 0.8rem; color: var(--muted, #9aa4b2); margin-bottom: 5px; }",
".ap-quota-list { display: flex; flex-direction: column; gap: 8px; }",
".ap-quota-item { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 12px; border-radius: 10px; background: var(--surface-2, #1f2430); border: 1px solid var(--line, rgba(255,255,255,0.08)); }",
".ap-quota-item.ap-done { opacity: 0.68; }",
".ap-quota-item.ap-done .ap-quota-title { text-decoration: line-through; }",
".ap-quota-left { display: flex; align-items: flex-start; gap: 10px; cursor: pointer; flex: 1; }",
".ap-checkbox { width: 22px; height: 22px; margin-top: 2px; accent-color: var(--accent, #4f8cff); cursor: pointer; flex-shrink: 0; }",
".ap-quota-title { font-size: 0.88rem; font-weight: 600; color: var(--ink, #e8ecf1); }",
".ap-quota-meta { font-size: 0.78rem; color: var(--muted, #9aa4b2); margin-top: 2px; }",
".ap-modal-backdrop { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.72); z-index: 99999; display: flex; align-items: center; justify-content: center; padding: 16px; }",
".ap-modal { background: var(--surface, #171a21); color: var(--ink, #e8ecf1); border: 1px solid var(--line, rgba(255,255,255,0.14)); border-radius: 16px; width: 100%; max-width: 600px; max-height: 90vh; overflow-y: auto; padding: 20px; box-shadow: 0 20px 50px rgba(0,0,0,0.45); }",
".ap-modal-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; }",
".ap-modal-close { background: transparent; border: none; color: var(--muted, #9aa4b2); font-size: 1.4rem; line-height: 1; cursor: pointer; padding: 4px 8px; border-radius: 6px; }",
".ap-modal-close:hover { color: var(--ink, #e8ecf1); background: var(--surface-2, #1f2430); }",
".ap-modal-context { background: var(--bg, #0f1115); border: 1px solid var(--line, rgba(255,255,255,0.1)); border-radius: 10px; padding: 12px; font-size: 0.85rem; color: var(--muted, #9aa4b2); line-height: 1.5; margin-bottom: 12px; max-height: 180px; overflow-y: auto; }",
".ap-modal-question { font-size: 0.98rem; font-weight: 600; line-height: 1.45; margin-bottom: 12px; }",
".ap-modal-answer-box { margin-top: 12px; padding: 12px; border-radius: 10px; background: var(--surface-2, #1f2430); border: 1px solid var(--line, rgba(255,255,255,0.12)); }",
".ap-modal-footer { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; margin-top: 14px; }"
].join("\n");
document.head.appendChild(style);
}
function getCurrentRoute() {
var hash = (window.location.hash || "").replace(/^#/, "").split("?")[0].trim().toLowerCase();
return hash || "today";
}
function findRouteContainer(routeName) {
var direct = document.getElementById(routeName);
if (direct && direct.id !== "view") {
return direct;
}
var view = document.getElementById("view");
if (!view) return null;
if (getCurrentRoute() === routeName) {
return view;
}
return null;
}
function withObserverPaused(fn) {
uiState.observerPaused = true;
try {
fn();
} finally {
uiState.observerPaused = false;
}
}
function navigateToModule(actionType, target) {
if (actionType === "cdmock") {
if (window.CDMock && window.CDMock.open) window.CDMock.open();
else window.location.hash = "#practice";
return;
}
if (target) {
window.location.hash = target;
}
}
function getAccuracyTone(pct) {
if (pct < 60) return "bad";
if (pct < 80) return "warn";
return "good";
}
function renderWeakSpotsCard(container, data) {
var existing = document.getElementById(WIDGET_IDS.WEAKSPOTS);
var card = existing || document.createElement("section");
card.id = WIDGET_IDS.WEAKSPOTS;
card.className = "card ap-card";
card.setAttribute("data-ap-widget", "weakspots");
var filtered = data.statsList.filter(function (row) {
if (uiState.filter === "all") return true;
return row.skill === uiState.filter;
});
var activeCount = data.activeMistakes.length;
var masteredCount = Object.keys(data.masteredState.mastered).length;
var retryStreak = data.masteredState.stats.retryStreak || 0;
var headerHtml = [
'<div class="ap-header">',
'  <div>',
'    <h3 class="ap-title">Your weak points</h3>',
'    <p class="ap-subtitle">Question types you get wrong most often come first.</p>',
'  </div>',
'  <div class="ap-actions">',
masteredCount > 0 ? '<span class="ap-badge ap-badge-good">&#10003; ' + masteredCount + ' learned</span>' : "",
retryStreak > 0 ? '<span class="ap-badge ap-badge-accent">Streak: ' + retryStreak + '</span>' : "",
activeCount > 0 ? '<button type="button" class="ap-btn ap-btn-primary" data-ap-action="open-retry">Retry my mistakes (' + activeCount + ')</button>' : "",
'  </div>',
'</div>'
].join("");
var pillsHtml = [
'<div class="ap-pills" role="group" aria-label="Show weak points for">',
'  <button type="button" class="ap-pill' + (uiState.filter === "all" ? " ap-pill-active" : "") + '" aria-pressed="' + (uiState.filter === "all") + '" data-ap-filter="all">All</button>',
'  <button type="button" class="ap-pill' + (uiState.filter === "reading" ? " ap-pill-active" : "") + '" aria-pressed="' + (uiState.filter === "reading") + '" data-ap-filter="reading">Reading</button>',
'  <button type="button" class="ap-pill' + (uiState.filter === "listening" ? " ap-pill-active" : "") + '" aria-pressed="' + (uiState.filter === "listening") + '" data-ap-filter="listening">Listening</button>',
'</div>'
].join("");
var bodyHtml = "";
if (filtered.length === 0) {
bodyHtml = [
'<div class="ap-empty">',
'  <p>No ' + (uiState.filter === "all" ? "Reading or Listening" : uiState.filter) + ' results yet. Do an exercise and your weak points will show here.</p>',
'  <button type="button" class="ap-btn ap-btn-sm" data-ap-nav="#practice">Do an exercise</button>',
'</div>'
].join("");
} else {
var rowsHtml = filtered.map(function (row) {
var tone = getAccuracyTone(row.accuracy);
var skillTag = row.skill === "reading" ? "Reading" : "Listening";
var mistakeLabel = row.mistakes === 1 ? "1 mistake" : row.mistakes + " mistakes";
return [
'<div class="ap-bar-row">',
'  <div class="ap-bar-top">',
'    <span class="ap-bar-label">',
'      <span>' + escapeHtml(row.qtype) + '</span>',
'      <span class="ap-badge">' + skillTag + '</span>',
'    </span>',
'    <span class="ap-bar-metrics">',
'      <span class="ap-bar-pct ap-tone-' + tone + '">' + row.accuracy + '%</span>',
'      <span>' + row.correct + '/' + row.total + '</span>',
'      <span class="ap-badge ap-badge-' + (row.mistakes > 0 ? tone : "good") + '">' + mistakeLabel + '</span>',
'    </span>',
'  </div>',
'  <div class="ap-track" aria-hidden="true">',
'    <div class="ap-fill ap-fill-' + tone + '" style="width:' + clamp(row.accuracy, 4, 100) + '%"></div>',
'  </div>',
'</div>'
].join("");
}).join("");
var weakest = filtered[0];
var tip = getActionableTip(weakest.qtype, weakest.skill);
var tipHtml = weakest.mistakes === 0 ? "" : [
'<div class="ap-tip-box">',
'  <div class="ap-tip-label">Work on this first: ' + escapeHtml(weakest.qtype) + ' (' + weakest.accuracy + '%)</div>',
'  <div>' + escapeHtml(tip) + '</div>',
'</div>'
].join("");
bodyHtml = '<div class="ap-bars">' + rowsHtml + '</div>' + tipHtml;
}
card.innerHTML = headerHtml + pillsHtml + bodyHtml;
if (!existing) {
container.appendChild(card);
}
var filterBtns = card.querySelectorAll("[data-ap-filter]");
for (var i = 0; i < filterBtns.length; i++) {
filterBtns[i].addEventListener("click", function (ev) {
uiState.filter = ev.currentTarget.getAttribute("data-ap-filter") || "all";
renderAll();
});
}
var retryBtn = card.querySelector('[data-ap-action="open-retry"]');
if (retryBtn) {
retryBtn.addEventListener("click", function () {
openRetryModal();
});
}
var navBtns = card.querySelectorAll("[data-ap-nav]");
for (var j = 0; j < navBtns.length; j++) {
navBtns[j].addEventListener("click", function (ev) {
window.location.hash = ev.currentTarget.getAttribute("data-ap-nav");
});
}
}
function renderPracticeSummary(container, data) {
var existing = document.getElementById(WIDGET_IDS.PRACTICE_SUMMARY);
var card = existing || document.createElement("div");
card.id = WIDGET_IDS.PRACTICE_SUMMARY;
card.className = "card ap-card ap-compact-banner";
card.setAttribute("data-ap-widget", "practice-summary");
var weakest = data.statsList.length > 0 ? data.statsList[0] : null;
var activeCount = data.activeMistakes.length;
if (weakest && !weakest.mistakes) weakest = null;
if (!weakest && !activeCount) { if (existing) existing.remove(); return; }
var leftHtml = weakest
? '<div><strong>Weakest type: ' + escapeHtml(weakest.qtype) + '</strong> <span class="ap-badge ap-badge-' + getAccuracyTone(weakest.accuracy) + '">' + weakest.accuracy + '%</span><div class="ap-subtitle">' + activeCount + ' mistake' + (activeCount === 1 ? "" : "s") + ' to retry.</div></div>'
: '<div><strong>' + activeCount + ' mistake' + (activeCount === 1 ? "" : "s") + ' to retry</strong></div>';
var rightHtml = [
'<div class="ap-actions">',
activeCount > 0
? '<button type="button" class="ap-btn ap-btn-primary ap-btn-sm" data-ap-action="open-retry">Retry mistakes (' + activeCount + ')</button>'
: "",
'  <a href="#progress" class="ap-btn ap-btn-sm">See all</a>',
'</div>'
].join("");
card.innerHTML = leftHtml + rightHtml;
if (!existing) {
if (container.firstChild) {
container.insertBefore(card, container.firstChild);
} else {
container.appendChild(card);
}
}
var retryBtn = card.querySelector('[data-ap-action="open-retry"]');
if (retryBtn) {
retryBtn.addEventListener("click", function () {
openRetryModal();
});
}
}
function openRetryModal() {
var data = collectAnalyticsData();
uiState.modalQueue = data.activeMistakes.slice();
uiState.modalIndex = 0;
uiState.modalRevealed = false;
uiState.modalUserInput = "";
uiState.modalSessionMastered = 0;
uiState.modalSessionReviewed = 0;
uiState.modalOpen = true;
renderRetryModal();
}
function closeRetryModal() {
uiState.modalOpen = false;
var existing = document.getElementById(WIDGET_IDS.RETRY_MODAL);
if (existing && existing.parentNode) {
existing.parentNode.removeChild(existing);
}
renderAll();
}
function renderRetryModal() {
if (!uiState.modalOpen) return;
var existing = document.getElementById(WIDGET_IDS.RETRY_MODAL);
var backdrop = existing || document.createElement("div");
backdrop.id = WIDGET_IDS.RETRY_MODAL;
backdrop.className = "ap-modal-backdrop";
backdrop.setAttribute("role", "dialog");
backdrop.setAttribute("aria-modal", "true");
backdrop.setAttribute("aria-label", "Retry my mistakes");
backdrop.setAttribute("data-ap-widget", "retry-modal");
var masteredState = getMasteredState();
var totalMastered = Object.keys(masteredState.mastered).length;
var streak = masteredState.stats.retryStreak || 0;
var bestStreak = masteredState.stats.bestStreak || 0;
var html = "";
if (uiState.modalIndex >= uiState.modalQueue.length) {
var remaining = collectAnalyticsData().activeMistakes.length;
html = [
'<div class="ap-modal">',
'  <div class="ap-modal-top">',
'    <h3 class="ap-title">Finished</h3>',
'    <button type="button" class="ap-modal-close" data-ap-modal="close" aria-label="Close">&times;</button>',
'  </div>',
'  <div class="ap-stats-grid">',
'    <div class="ap-stat-tile"><div class="ap-stat-k">Learned now</div><div class="ap-stat-v ap-tone-good">' + uiState.modalSessionMastered + '</div></div>',
'    <div class="ap-stat-tile"><div class="ap-stat-k">Right in a row</div><div class="ap-stat-v">' + streak + '</div><div class="ap-stat-sub">Best: ' + bestStreak + '</div></div>',
'    <div class="ap-stat-tile"><div class="ap-stat-k">Learned in total</div><div class="ap-stat-v">' + totalMastered + '</div><div class="ap-stat-sub">Still to practise: ' + remaining + '</div></div>',
'  </div>',
'  <div class="ap-modal-footer">',
totalMastered > 0 ? '<button type="button" class="ap-btn ap-btn-sm" data-ap-modal="reset-mastered">Practise learned ones again</button>' : '<span></span>',
'    <button type="button" class="ap-btn ap-btn-primary" data-ap-modal="close">Done</button>',
'  </div>',
'</div>'
].join("");
} else {
var item = uiState.modalQueue[uiState.modalIndex];
var skillLabel = item.skill === "reading" ? "Reading" : "Listening";
var typedNorm = normalizeTextForCompare(uiState.modalUserInput);
var ansNorm = normalizeTextForCompare(item.answer);
var isExactMatch = Boolean(typedNorm && ansNorm && (typedNorm === ansNorm || (ansNorm.indexOf(typedNorm) !== -1 && typedNorm.length >= 2)));
var answerRevealHtml = "";
if (uiState.modalRevealed) {
var matchBadge = typedNorm && ansNorm
? (isExactMatch
? '<span class="ap-badge ap-badge-good">Correct</span>'
: '<span class="ap-badge ap-badge-warn">Not the same. Check it</span>')
: "";
var expl = item.explanation || getActionableTip(item.qtype, item.skill);
answerRevealHtml = [
'<div class="ap-modal-answer-box">',
'  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">',
'    <strong>Correct answer: ' + escapeHtml(item.answer || "See the explanation below") + '</strong>',
matchBadge,
'  </div>',
item.userAnswer ? '<div class="ap-subtitle" style="margin-bottom:6px;">You answered: ' + escapeHtml(item.userAnswer) + '</div>' : "",
'  <div style="font-size:0.86rem;line-height:1.45;">' + escapeHtml(expl) + '</div>',
'</div>'
].join("");
}
html = [
'<div class="ap-modal">',
'  <div class="ap-modal-top">',
'    <div class="ap-actions">',
'      <span class="ap-badge ap-badge-accent">' + (uiState.modalIndex + 1) + ' / ' + uiState.modalQueue.length + '</span>',
'      <span class="ap-badge">' + skillLabel + '</span>',
'      <span class="ap-badge">' + escapeHtml(item.qtype) + '</span>',
'    </div>',
'    <button type="button" class="ap-modal-close" data-ap-modal="close" aria-label="Close">&times;</button>',
'  </div>',
item.context ? '<div class="ap-modal-context">' + escapeHtml(item.context) + '</div>' : "",
'  <div class="ap-modal-question">' + escapeHtml(item.question) + '</div>',
'  <div>',
'    <input type="text" class="ap-input" id="ap-retry-input" placeholder="Type your answer" value="' + escapeHtml(uiState.modalUserInput) + '" ' + (uiState.modalRevealed ? "readonly" : "") + ' />',
'  </div>',
answerRevealHtml,
'  <div class="ap-modal-footer">',
!uiState.modalRevealed
? '<span class="ap-subtitle">Say or type your answer, then check.</span><button type="button" class="ap-btn ap-btn-primary" data-ap-modal="reveal">Show answer</button>'
: '<button type="button" class="ap-btn ap-btn-warn" data-ap-modal="tricky">Practise again later</button><button type="button" class="ap-btn ap-btn-good" data-ap-modal="mastered">I know it now</button>',
'  </div>',
'</div>'
].join("");
}
backdrop.innerHTML = html;
if (!existing) {
document.body.appendChild(backdrop);
backdrop.addEventListener("click", function (ev) {
if (ev.target === backdrop) closeRetryModal();
});
}
var inputEl = backdrop.querySelector("#ap-retry-input");
if (inputEl && !uiState.modalRevealed) {
inputEl.focus();
inputEl.addEventListener("input", function (ev) {
uiState.modalUserInput = ev.target.value;
});
inputEl.addEventListener("keydown", function (ev) {
if (ev.key === "Enter") {
ev.preventDefault();
uiState.modalRevealed = true;
renderRetryModal();
}
});
}
var closeBtns = backdrop.querySelectorAll('[data-ap-modal="close"]');
for (var i = 0; i < closeBtns.length; i++) {
closeBtns[i].addEventListener("click", closeRetryModal);
}
var revealBtn = backdrop.querySelector('[data-ap-modal="reveal"]');
if (revealBtn) {
revealBtn.addEventListener("click", function () {
uiState.modalRevealed = true;
renderRetryModal();
});
}
var masteredBtn = backdrop.querySelector('[data-ap-modal="mastered"]');
if (masteredBtn) {
masteredBtn.addEventListener("click", function () {
var current = uiState.modalQueue[uiState.modalIndex];
var st = getMasteredState();
st.mastered[current.id] = { masteredAt: Date.now(), qtype: current.qtype, skill: current.skill };
st.stats.retryStreak = (st.stats.retryStreak || 0) + 1;
st.stats.bestStreak = Math.max(st.stats.bestStreak || 0, st.stats.retryStreak);
st.stats.totalRetries = (st.stats.totalRetries || 0) + 1;
saveMasteredState(st);
uiState.modalSessionMastered += 1;
uiState.modalSessionReviewed += 1;
uiState.modalIndex += 1;
uiState.modalRevealed = false;
uiState.modalUserInput = "";
renderRetryModal();
});
}
var trickyBtn = backdrop.querySelector('[data-ap-modal="tricky"]');
if (trickyBtn) {
trickyBtn.addEventListener("click", function () {
var st = getMasteredState();
st.stats.retryStreak = 0;
st.stats.totalRetries = (st.stats.totalRetries || 0) + 1;
saveMasteredState(st);
uiState.modalSessionReviewed += 1;
uiState.modalIndex += 1;
uiState.modalRevealed = false;
uiState.modalUserInput = "";
renderRetryModal();
});
}
var resetMasteredBtn = backdrop.querySelector('[data-ap-modal="reset-mastered"]');
if (resetMasteredBtn) {
resetMasteredBtn.addEventListener("click", function () {
saveMasteredState({
mastered: {},
stats: { retryStreak: 0, bestStreak: masteredState.stats.bestStreak || 0, totalMastered: 0, totalRetries: masteredState.stats.totalRetries || 0 }
});
openRetryModal();
});
}
}
function renderStudyPlanCard(container, data) {
var existing = document.getElementById(WIDGET_IDS.STUDY_PLAN);
if (existing) {
var existingDetails = existing.querySelector(".ap-details");
if (existingDetails) uiState.planExpanded = existingDetails.open;
}
var card = existing || document.createElement("section");
card.id = WIDGET_IDS.STUDY_PLAN;
card.className = "card ap-card";
card.setAttribute("data-ap-widget", "studyplan");
var plan = loadStudyPlan(data);
var today = getTodayMidnight();
var todayKey = formatDateKey(today);
var examDt = parseDateKey(plan.examDate) || addDays(today, 45);
var daysLeft = daysBetween(today, examDt);
var phase = getExamPhase(daysLeft);
var bandKnown = typeof plan.currentBand === "number";
var bandGap = bandKnown ? Math.max(0, Math.round((plan.targetBand - plan.currentBand) * 10) / 10) : 0;
var rebalance = computeRebalance(plan, data);
var streak = computeStudyStreak(plan);
var adaptive = buildAdaptiveQuotas(plan, phase, bandGap, rebalance, data);
var todayLog = plan.completedLog[todayKey] || {};
var completedCount = 0;
var completedMins = 0;
var totalTaskMins = 0;
adaptive.quotas.forEach(function (q) {
totalTaskMins += q.mins;
if (todayLog[q.id]) {
completedCount += 1;
completedMins += q.mins;
}
});
var progressPct = adaptive.quotas.length > 0 ? Math.round((completedCount / adaptive.quotas.length) * 100) : 0;
var countdownDisplay = daysLeft > 0
? daysLeft + " day" + (daysLeft === 1 ? "" : "s")
: (daysLeft === 0 ? "Exam Day!" : "Passed");
var headerHtml = '';
var editFormHtml = "";
if (uiState.editingPlan) {
editFormHtml = [
'<form class="ap-edit-form" id="ap-plan-form">',
'  <label class="ap-field">Your band now<input class="ap-input" type="number" name="currentBand" step="0.5" min="3" max="9" value="' + (bandKnown ? escapeHtml(plan.currentBand) : "") + '" placeholder="If you know it" /></label>',
'  <label class="ap-field">Minutes a day<input class="ap-input" type="number" name="dailyMins" step="5" min="20" max="360" value="' + escapeHtml(plan.dailyMins) + '" required /></label>',
'  <label class="ap-field">Study days a week<input class="ap-input" type="number" name="studyDaysPerWeek" step="1" min="1" max="7" value="' + escapeHtml(plan.studyDaysPerWeek) + '" required /></label>',
'  <div class="ap-edit-actions">',
'    <button type="submit" class="ap-btn ap-btn-primary ap-btn-sm">Save changes</button>',
'  </div>',
'</form>'
].join("");
}
var tilesHtml = [
'<div class="ap-stats-grid">',
'  <div class="ap-stat-tile">',
'    <div class="ap-stat-k">Stage</div>',
'    <div class="ap-stat-v"><span class="ap-badge ap-badge-' + phase.tone + '">' + escapeHtml(plan.hasConfiguredExamDate ? phase.label : "No exam date yet") + '</span></div>',
'    <div class="ap-stat-sub">' + plan.studyDaysPerWeek + ' days a week, ' + adaptive.effectiveMins + ' min a day</div>',
'  </div>',
'  <div class="ap-stat-tile">',
'    <div class="ap-stat-k">To improve</div>',
'    <div class="ap-stat-v">' + (!bandKnown ? "Not known yet" : (bandGap > 0 ? "+" + bandGap.toFixed(1) : "At target")) + '</div>',
'    <div class="ap-stat-sub">' + (bandKnown ? "from " + plan.currentBand.toFixed(1) + " to " + plan.targetBand.toFixed(1) : "Take a mock exam to find your band") + '</div>',
'  </div>',
'  <div class="ap-stat-tile">',
'    <div class="ap-stat-k">Done today</div>',
'    <div class="ap-stat-v">' + completedCount + ' of ' + adaptive.quotas.length + '</div>',
'  </div>',
'</div>'
].join("");
var progressHtml = [
'<div class="ap-progress-wrap">',
'  <div class="ap-progress-meta">',
'    <span>Done today: ' + completedCount + ' of ' + adaptive.quotas.length + '</span>',
'    <span>' + completedMins + ' / ' + totalTaskMins + ' min (' + progressPct + '%)</span>',
'  </div>',
'  <div class="ap-track"><div class="ap-fill ap-fill-' + (progressPct >= 80 ? "good" : (progressPct >= 40 ? "warn" : "bad")) + '" style="width:' + progressPct + '%"></div></div>',
'</div>'
].join("");
var quotasHtml = adaptive.quotas.map(function (q) {
var checked = Boolean(todayLog[q.id]);
return [
'<div class="ap-quota-item' + (checked ? " ap-done" : "") + '">',
'  <label class="ap-quota-left">',
'    <input type="checkbox" class="ap-checkbox" data-ap-quota="' + escapeHtml(q.id) + '" ' + (checked ? "checked" : "") + ' />',
'    <div>',
'      <div class="ap-quota-title">' + escapeHtml(q.title) + '</div>',
'      <div class="ap-quota-meta">' + escapeHtml(q.meta) + '</div>',
'    </div>',
'  </label>',
'  <button type="button" class="ap-btn ap-btn-sm" data-ap-jump-type="' + escapeHtml(q.actionType) + '" data-ap-jump-target="' + escapeHtml(q.target) + '">' + escapeHtml(q.actionLabel) + '</button>',
'</div>'
].join("");
}).join("");
card.innerHTML = headerHtml +
'<details class="ap-details"' + (uiState.planExpanded || uiState.editingPlan ? " open" : "") + '><summary><b>More detailed plan</b><span>' + escapeHtml(plan.hasConfiguredExamDate ? phase.label : "Optional") + '</span></summary><p class="ap-subtitle">Extra targets worked out from your time, your exam date and your results. Use it if you want more than today’s list.</p><div class="ap-details-body">' +
(rebalance.extraMins > 0 ? '<p class="ap-badge ap-badge-warn" title="Adjusted for ' + rebalance.missedDays + ' missed study day(s) in the last 7 days">You missed ' + rebalance.missedDays + ' day' + (rebalance.missedDays === 1 ? "" : "s") + ', so today has ' + rebalance.extraMins + ' extra minutes</p>' : "") +
editFormHtml + '<div class="ap-actions ap-plan-actions"><button type="button" class="ap-btn ap-btn-sm" data-ap-plan="toggle-edit">' + (uiState.editingPlan ? "Cancel" : "Change times") + '</button><button type="button" class="ap-btn ap-btn-sm" data-ap-plan="rebalance-reset">Forget missed days</button></div>' +
tilesHtml + progressHtml + '<div class="ap-quota-list">' + quotasHtml + '</div></div></details>';
var planDetails = card.querySelector(".ap-details");
if (planDetails) planDetails.addEventListener("toggle", function () { uiState.planExpanded = planDetails.open; });
if (!existing) container.appendChild(card);
var toggleEditBtn = card.querySelector('[data-ap-plan="toggle-edit"]');
if (toggleEditBtn) {
toggleEditBtn.addEventListener("click", function () {
uiState.editingPlan = !uiState.editingPlan;
if (uiState.editingPlan) uiState.planExpanded = true;
renderAll();
});
}
var resetBtn = card.querySelector('[data-ap-plan="rebalance-reset"]');
if (resetBtn) {
resetBtn.addEventListener("click", function () {
var latest = loadStudyPlan(data);
latest.rebalanceResetAt = formatDateKey(getTodayMidnight());
latest.planStartDate = latest.rebalanceResetAt;
saveStudyPlan(latest);
renderAll();
});
}
var formEl = card.querySelector("#ap-plan-form");
if (formEl) {
formEl.addEventListener("submit", function (ev) {
ev.preventDefault();
var fd = new FormData(formEl);
var latest = loadStudyPlan(data);
var typedBand = parseFloat(fd.get("currentBand"));
if (!isNaN(typedBand) && typedBand !== latest.currentBand) { latest.currentBand = clamp(typedBand, 3, 9); latest.currentBandSet = true; }
var typedMins = parseInt(fd.get("dailyMins"), 10);
if (typedMins && typedMins !== latest.dailyMins) { latest.dailyMins = clamp(typedMins, 20, 360); latest.dailyMinsSet = true; }
latest.studyDaysPerWeek = clamp(parseInt(fd.get("studyDaysPerWeek"), 10) || latest.studyDaysPerWeek, 1, 7);
saveStudyPlan(latest);
uiState.editingPlan = false;
renderAll();
});
}
var checkboxes = card.querySelectorAll("[data-ap-quota]");
for (var i = 0; i < checkboxes.length; i++) {
checkboxes[i].addEventListener("change", function (ev) {
var qId = ev.currentTarget.getAttribute("data-ap-quota");
var isChecked = ev.currentTarget.checked;
var latest = loadStudyPlan(data);
if (!latest.completedLog[todayKey]) {
latest.completedLog[todayKey] = {};
}
latest.completedLog[todayKey][qId] = isChecked;
latest.completedLog[todayKey].updatedAt = Date.now();
saveStudyPlan(latest);
renderAll();
});
}
var jumpBtns = card.querySelectorAll("[data-ap-jump-target]");
for (var j = 0; j < jumpBtns.length; j++) {
jumpBtns[j].addEventListener("click", function (ev) {
var type = ev.currentTarget.getAttribute("data-ap-jump-type");
var target = ev.currentTarget.getAttribute("data-ap-jump-target");
navigateToModule(type, target);
});
}
}
var renderTimer = null;
function renderAll() {
withObserverPaused(function () {
injectStyles();
var data = collectAnalyticsData();
var progressContainer = findRouteContainer("progress");
if (progressContainer) {
renderWeakSpotsCard(progressContainer, data);
}
var practiceContainer = findRouteContainer("practice");
if (practiceContainer) {
renderPracticeSummary(practiceContainer, data);
}
var todayContainer = findRouteContainer("today");
if (todayContainer && !(window.IELTSApp && window.IELTSApp.isWelcome())) {
renderStudyPlanCard(todayContainer, data);
}
});
}
function scheduleRender() {
if (renderTimer) clearTimeout(renderTimer);
renderTimer = setTimeout(function () {
renderTimer = null;
renderAll();
}, 30);
}
function attachViewObserver() {
var view = document.getElementById("view");
if (!view || view.getAttribute("data-ap-observed") === "1") return Boolean(view);
view.setAttribute("data-ap-observed", "1");
var observer = new MutationObserver(function (mutations) {
if (uiState.observerPaused) return;
for (var i = 0; i < mutations.length; i++) {
var target = mutations[i].target;
if (target && target.closest && target.closest("[data-ap-widget]")) {
continue;
}
scheduleRender();
break;
}
});
observer.observe(view, { childList: true, subtree: true });
return true;
}
function init() {
injectStyles();
if (!attachViewObserver()) {
var bootObserver = new MutationObserver(function () {
if (attachViewObserver()) {
bootObserver.disconnect();
scheduleRender();
}
});
if (document.body) {
bootObserver.observe(document.body, { childList: true, subtree: true });
}
}
window.addEventListener("hashchange", scheduleRender);
window.addEventListener("storage", scheduleRender);
document.addEventListener("keydown", function (ev) {
if (ev.key === "Escape" && uiState.modalOpen) {
closeRetryModal();
}
});
scheduleRender();
}
if (document.readyState === "loading") {
document.addEventListener("DOMContentLoaded", init);
} else {
init();
}
})();
