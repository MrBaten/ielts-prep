/* cd-mock.js — on-screen full mock exam with an estimated band. Not affiliated with IELTS. */
(function () {
"use strict";
var OVERLAY_ID = "cdMockOverlay";
var STYLE_ID = "cdMockStyles";
var HISTORY_KEY = "ielts-pro-cdmocks";
var MISTAKES_KEY = "ielts-pro-mistakes";
var DRAFTS_KEY = "ielts-pro-cdmock-drafts";
// Section lengths in seconds. The timers and every "how long" sentence use these.
var DUR = { listening: 30 * 60, review: 2 * 60, reading: 60 * 60, writing: 60 * 60 };
var FALLBACK_LISTENING_BANDS = [
[39, 9.0], [37, 8.5], [35, 8.0], [32, 7.5], [30, 7.0],
[26, 6.5], [23, 6.0], [18, 5.5], [16, 5.0], [13, 4.5],
[10, 4.0], [8, 3.5],  [6, 3.0],  [4, 2.5],  [2, 2.0], [1, 1.0], [0, 0.0]
];
var FALLBACK_READING_BANDS = [
[39, 9.0], [37, 8.5], [35, 8.0], [33, 7.5], [30, 7.0],
[27, 6.5], [23, 6.0], [19, 5.5], [15, 5.0], [13, 4.5],
[10, 4.0], [8, 3.5],  [6, 3.0],  [4, 2.5],  [2, 2.0], [1, 1.0], [0, 0.0]
];
var LINKING_WORDS = [
"however", "furthermore", "moreover", "consequently", "therefore", "nevertheless",
"nonetheless", "whereas", "although", "despite", "conversely", "additionally",
"meanwhile", "subsequently", "overall", "notably", "significantly", "primarily",
"similarly", "likewise", "alternatively", "specifically", "ultimately", "hence",
"thus", "accordingly", "in contrast", "on the other hand", "for instance",
"for example", "as a result", "in addition", "in conclusion", "to summarize"
];
var STOP_WORDS = {
the: 1, a: 1, an: 1, and: 1, or: 1, but: 1, in: 1, on: 1, at: 1, to: 1, for: 1,
of: 1, with: 1, by: 1, from: 1, is: 1, are: 1, was: 1, were: 1, be: 1, been: 1,
being: 1, have: 1, has: 1, had: 1, do: 1, does: 1, did: 1, it: 1, its: 1, this: 1,
that: 1, these: 1, those: 1, as: 1, not: 1, no: 1, so: 1, if: 1, we: 1, they: 1,
he: 1, she: 1, i: 1, you: 1, their: 1, our: 1, my: 1, your: 1, can: 1, will: 1
};
var state = {
open: false,
loadingData: false,
dataLoadError: "",
screen: "lobby", // lobby | listening | reading | writing | results
mode: "full",    // full | listening | reading | writing
stages: [],
stageIndex: 0,
fontSize: "md",  // sm | md | lg
contrast: "default", // default | dark
startedAt: 0,
selectedListeningId: "",
selectedReadingId: "",
selectedTask1Idx: 0,
selectedTask2Idx: 0,
listeningTest: null,
readingTest: null,
task1Prompt: null,
task2Prompt: null,
activePartIdx: 0,
activeQNum: 1,
listeningAnswers: {}, // qNum -> string | string[]
readingAnswers: {},
listeningFlags: {},   // qNum -> true
readingFlags: {},
writingTaskTab: 1,    // 1 | 2
writingText1: "",
writingText2: "",
draftSavedAt: 0,
timerId: null,
secondsLeft: 0,
listeningReviewPhase: false,
ttsPlaying: false,
ttsPaused: false,
ttsSentences: [],
ttsIdx: 0,
ttsRate: 1.0,
ttsVoiceName: "",
showTranscript: false,
result: null,
overrideWriting: null,
overrideSpeaking: null,
reviewTab: "listening",
reviewFilter: "all", // all | wrong | flagged
navOpen: false,
returnFocus: null,
renderedView: "",
renderedScreen: ""
};
var observerTimer = null;
var draftTimer = null;
var pendingDraft = null;
function injectStyles() {
if (document.getElementById(STYLE_ID)) return;
var style = document.createElement("style");
style.id = STYLE_ID;
style.textContent = [
".cd-launch-practice{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;margin:0 0 16px;border-radius:12px;background:var(--accent-soft,rgba(37,99,235,.1));border:1px solid var(--accent,#2563eb);color:var(--ink,#0f172a);}",
".cd-launch-practice h3{margin:0 0 4px;font-size:16px;}",
".cd-launch-practice p{margin:0;font-size:13px;color:var(--muted,#64748b);}",
"#cdMockOverlay{position:fixed;inset:0;z-index:9500;display:flex;flex-direction:column;background:var(--bg,#f8fafc);color:var(--ink,#0f172a);font-family:inherit;overflow:hidden;}",
"#cdMockOverlay[data-contrast='dark']{--bg:#0e1411;--surface:#161f1a;--surface-2:#1a251f;--ink:#e7eee9;--muted:#9bada2;--line:#2a3630;--accent:#4fc48c;--accent-ink:#0b1510;--accent-soft:#1b3127;--good:#4fc48c;--warn:#e0a457;--bad:#ef8a78;--warn-soft:#33281a;--bad-soft:#3a2420;color-scheme:dark;}",
"#cdMockOverlay[data-contrast='light']{--bg:#f3f5f3;--surface:#ffffff;--surface-2:#f7f9f7;--ink:#15201a;--muted:#5a6961;--line:#d9e1db;--accent:#1b7a53;--accent-ink:#ffffff;--accent-soft:#e1f1e8;--good:#1b7a53;--warn:#8f5512;--bad:#b3402f;--warn-soft:#fbefdf;--bad-soft:#f8e4e0;color-scheme:light;}",
"#cdMockOverlay[data-font='sm'] .cd-body{font-size:14px;}",
"#cdMockOverlay[data-font='md'] .cd-body{font-size:16px;}",
"#cdMockOverlay[data-font='lg'] .cd-body{font-size:18.5px;}",
".cd-topbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:10px 16px;background:var(--surface,#ffffff);border-bottom:2px solid var(--line,#e2e8f0);flex-shrink:0;}",
".cd-topbar-left{display:flex;align-items:center;gap:10px;min-width:0;}",
".cd-brand{font-weight:800;font-size:14px;letter-spacing:.02em;padding:4px 9px;border-radius:6px;background:var(--accent,#2563eb);color:var(--accent-ink,#ffffff);white-space:nowrap;}",
".cd-title{font-weight:700;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:36vw;}",
".cd-topbar-center{display:flex;align-items:center;gap:8px;}",
".cd-timer{display:inline-flex;align-items:center;gap:6px;font-variant-numeric:tabular-nums;font-weight:800;font-size:16px;padding:5px 12px;border-radius:8px;background:var(--surface-2,#f1f5f9);border:1px solid var(--line,#e2e8f0);}",
".cd-timer.cd-warn{background:var(--warn-soft,#fbefdf);border-color:var(--warn,#d97706);color:var(--warn,#d97706);}",
".cd-timer.cd-danger{background:var(--bad-soft,#f8e4e0);border-color:var(--bad,#dc2626);color:var(--bad,#dc2626);animation:cdPulse 1s infinite;}",
"@keyframes cdPulse{0%,100%{opacity:1;}50%{opacity:.65;}}",
".cd-topbar-right{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}",
".cd-btn{appearance:none;border:1px solid var(--line,#e2e8f0);background:var(--surface,#ffffff);color:var(--ink,#0f172a);border-radius:8px;padding:6px 11px;font-size:13px;font-weight:600;cursor:pointer;line-height:1.3;transition:background .15s,border-color .15s;}",
".cd-btn:hover{border-color:var(--accent,#2563eb);background:var(--accent-soft,rgba(37,99,235,.08));}",
".cd-btn:disabled{opacity:.5;cursor:not-allowed;}",
".cd-btn-primary{background:var(--accent,#2563eb);color:var(--accent-ink,#ffffff);border-color:var(--accent,#2563eb);}",
".cd-btn-primary:hover{filter:brightness(1.08);background:var(--accent,#2563eb);}",
".cd-btn-danger{color:var(--bad,#dc2626);border-color:var(--bad,#dc2626);}",
".cd-btn-danger:hover{background:var(--bad-soft,#f8e4e0);}",
".cd-btn-active{background:var(--accent,#2563eb);color:var(--accent-ink,#ffffff);border-color:var(--accent,#2563eb);}",
".cd-btn-flag.cd-flagged{background:var(--warn-soft,#fbefdf);border-color:var(--warn,#d97706);color:var(--warn,#d97706);}",
".cd-font-group{display:inline-flex;border:1px solid var(--line,#e2e8f0);border-radius:8px;overflow:hidden;}",
".cd-font-group .cd-btn{border:none;border-radius:0;padding:5px 8px;border-right:1px solid var(--line,#e2e8f0);}",
".cd-font-group .cd-btn:last-child{border-right:none;}",
".cd-body{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;}",
".cd-scroll{flex:1;min-height:0;overflow-y:auto;padding:18px 20px;}",
".cd-lobby{max-width:920px;margin:0 auto;display:flex;flex-direction:column;gap:16px;}",
".cd-card{background:var(--surface,#ffffff);border:1px solid var(--line,#e2e8f0);border-radius:12px;padding:16px 18px;}",
".cd-card h2,.cd-card h3{margin:0 0 10px;}",
".cd-muted{color:var(--muted,#64748b);font-size:13px;}",
".cd-mode-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-top:8px;}",
".cd-mode-opt{text-align:left;padding:12px;border-radius:10px;border:2px solid var(--line,#e2e8f0);background:var(--surface-2,#f1f5f9);color:var(--ink,#0f172a);cursor:pointer;}",
".cd-mode-opt.cd-selected{border-color:var(--accent,#2563eb);background:var(--accent-soft,rgba(37,99,235,.1));}",
".cd-mode-opt strong{display:block;font-size:14px;margin-bottom:3px;}",
".cd-mode-opt span{font-size:12px;color:var(--muted,#64748b);}",
".cd-form-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin-top:8px;}",
".cd-field{display:flex;flex-direction:column;gap:5px;}",
".cd-field label{font-size:12.5px;font-weight:700;color:var(--muted,#64748b);}",
".cd-select,.cd-input,.cd-textarea{width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--line,#e2e8f0);border-radius:8px;background:var(--bg,#f8fafc);color:var(--ink,#0f172a);font-family:inherit;font-size:14px;}",
".cd-select:focus,.cd-input:focus,.cd-textarea:focus{outline:none;border-color:var(--accent,#2563eb);}",
".cd-tabs{display:flex;align-items:center;gap:6px;padding:8px 16px;background:var(--surface-2,#f1f5f9);border-bottom:1px solid var(--line,#e2e8f0);flex-wrap:wrap;flex-shrink:0;}",
".cd-tab{padding:6px 12px;border-radius:8px;border:1px solid var(--line,#e2e8f0);background:var(--surface,#ffffff);color:var(--ink,#0f172a);font-size:13px;font-weight:600;cursor:pointer;}",
".cd-tab.cd-tab-active{background:var(--accent,#2563eb);color:var(--accent-ink,#ffffff);border-color:var(--accent,#2563eb);}",
".cd-audio-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 16px;background:var(--surface,#ffffff);border-bottom:1px solid var(--line,#e2e8f0);flex-shrink:0;}",
".cd-audio-status{font-size:12.5px;color:var(--muted,#64748b);margin-left:auto;}",
".cd-transcript-box{margin:0 0 14px;padding:12px 14px;background:var(--surface-2,#f1f5f9);border:1px solid var(--line,#e2e8f0);border-radius:10px;max-height:220px;overflow-y:auto;font-size:13.5px;line-height:1.55;white-space:pre-wrap;}",
".cd-split{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;overflow:hidden;}",
"@media (max-width:860px){.cd-split{grid-template-columns:1fr;grid-template-rows:1fr 1fr;}}",
".cd-pane{min-height:0;overflow-y:auto;padding:16px 20px;}",
".cd-pane-left{border-right:2px solid var(--line,#e2e8f0);background:var(--surface,#ffffff);}",
"@media (max-width:860px){.cd-pane-left{border-right:none;border-bottom:2px solid var(--line,#e2e8f0);}}",
".cd-pane-right{background:var(--bg,#f8fafc);}",
".cd-passage-title{margin:0 0 10px;font-size:1.15em;line-height:1.35;}",
".cd-passage-text p{margin:0 0 12px;line-height:1.7;}",
".cd-qgroup{background:var(--surface,#ffffff);border:1px solid var(--line,#e2e8f0);border-radius:10px;padding:14px 16px;margin-bottom:14px;}",
".cd-qgroup-head{margin:0 0 8px;font-size:14px;font-weight:700;color:var(--accent,#2563eb);}",
".cd-qgroup-inst{margin:0 0 12px;font-size:13px;color:var(--muted,#64748b);}",
".cd-qitem{padding:10px 12px;border:1px solid var(--line,#e2e8f0);border-radius:8px;margin-bottom:10px;background:var(--bg,#f8fafc);transition:border-color .15s;}",
".cd-qitem.cd-q-active{border-color:var(--accent,#2563eb);box-shadow:0 0 0 2px var(--accent-soft,rgba(37,99,235,.15));}",
".cd-qhead{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:8px;}",
".cd-qnum{display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:24px;padding:0 6px;border-radius:6px;background:var(--accent,#2563eb);color:var(--accent-ink,#ffffff);font-weight:700;font-size:12px;flex-shrink:0;}",
".cd-qprompt{flex:1;line-height:1.45;}",
".cd-flag-mini{background:none;border:1px solid var(--line,#e2e8f0);border-radius:6px;padding:2px 6px;font-size:12px;cursor:pointer;color:var(--muted,#64748b);}",
".cd-flag-mini.cd-flagged{border-color:var(--warn,#d97706);color:var(--warn,#d97706);background:var(--warn-soft,#fbefdf);}",
".cd-opts{display:flex;flex-direction:column;gap:6px;}",
".cd-opt-label{display:flex;align-items:flex-start;gap:8px;padding:6px 8px;border-radius:6px;cursor:pointer;border:1px solid transparent;}",
".cd-opt-label:hover{background:var(--surface-2,#f1f5f9);border-color:var(--line,#e2e8f0);}",
".cd-gap-input{display:inline-block;width:150px;max-width:100%;padding:3px 7px;margin:0 3px;border:1px solid var(--accent,#2563eb);border-radius:6px;background:var(--surface,#ffffff);color:var(--ink,#0f172a);font-family:inherit;font-size:inherit;}",
".cd-outline-table{width:100%;border-collapse:collapse;margin:8px 0;font-size:.95em;}",
".cd-outline-table th,.cd-outline-table td{border:1px solid var(--line,#e2e8f0);padding:8px 10px;text-align:left;vertical-align:top;}",
".cd-outline-table th{background:var(--surface-2,#f1f5f9);font-weight:700;}",
".cd-writing-wrap{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;overflow:hidden;}",
"@media (max-width:860px){.cd-writing-wrap{grid-template-columns:1fr;grid-template-rows:auto 1fr;}}",
".cd-writing-editor{display:flex;flex-direction:column;height:100%;gap:8px;}",
".cd-writing-editor textarea{flex:1;min-height:260px;resize:none;padding:12px 14px;line-height:1.65;font-size:15px;}",
".cd-wordbar{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13px;padding:6px 10px;border-radius:8px;background:var(--surface-2,#f1f5f9);border:1px solid var(--line,#e2e8f0);}",
".cd-word-ok{color:var(--good,#16a34a);font-weight:700;}",
".cd-word-warn{color:var(--warn,#d97706);font-weight:700;}",
".cd-navbar{display:flex;align-items:center;gap:10px;padding:8px 14px;background:var(--surface,#ffffff);border-top:2px solid var(--line,#e2e8f0);flex-shrink:0;flex-wrap:wrap;}",
".cd-nav-tiles{display:flex;flex-wrap:wrap;gap:4px;flex:1;min-width:200px;}",
".cd-tile{position:relative;min-width:28px;height:28px;padding:0 5px;border-radius:6px;border:1px solid var(--line,#e2e8f0);background:var(--surface-2,#f1f5f9);color:var(--ink,#0f172a);font-size:12px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;}",
".cd-tile.cd-answered{background:var(--accent-soft,rgba(37,99,235,.16));border-color:var(--accent,#2563eb);color:var(--accent,#2563eb);}",
".cd-tile.cd-current{background:var(--accent,#2563eb);color:var(--accent-ink,#ffffff);border-color:var(--accent,#2563eb);}",
".cd-tile.cd-flagged::after{content:'\\2691';position:absolute;top:-5px;right:-4px;font-size:10px;color:var(--warn,#d97706);background:var(--surface,#ffffff);border-radius:50%;line-height:1;padding:1px;}",
".cd-results{max-width:980px;margin:0 auto;display:flex;flex-direction:column;gap:16px;}",
".cd-band-hero{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;padding:18px 20px;border-radius:14px;background:var(--accent-soft,rgba(37,99,235,.1));border:2px solid var(--accent,#2563eb);}",
".cd-overall-num{font-size:44px;font-weight:900;line-height:1;color:var(--accent,#2563eb);}",
".cd-scores-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;}",
".cd-score-box{background:var(--surface,#ffffff);border:1px solid var(--line,#e2e8f0);border-radius:10px;padding:12px 14px;}",
".cd-score-box .cd-band-val{font-size:26px;font-weight:800;color:var(--accent,#2563eb);}",
".cd-rev-table{width:100%;border-collapse:collapse;font-size:13.5px;}",
".cd-rev-table th,.cd-rev-table td{border-bottom:1px solid var(--line,#e2e8f0);padding:8px 10px;text-align:left;vertical-align:top;}",
".cd-rev-table th{background:var(--surface-2,#f1f5f9);font-weight:700;}",
".cd-pill-ok{display:inline-block;padding:2px 7px;border-radius:999px;background:var(--accent-soft,#e1f1e8);color:var(--good,#16a34a);font-weight:700;font-size:12px;}",
".cd-pill-bad{display:inline-block;padding:2px 7px;border-radius:999px;background:var(--bad-soft,#f8e4e0);color:var(--bad,#dc2626);font-weight:700;font-size:12px;}",
".cd-modal-backdrop{position:fixed;inset:0;z-index:10020;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px;}",
".cd-modal{background:var(--surface,#ffffff);color:var(--ink,#0f172a);border:1px solid var(--line,#e2e8f0);border-radius:12px;max-width:420px;width:100%;padding:18px 20px;box-shadow:0 16px 40px rgba(0,0,0,.28);}",
".cd-modal h3{margin:0 0 8px;}",
".cd-modal-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:16px;}",
"#cdMockOverlay{height:100vh;height:100dvh;}",
"#cdMockOverlay h2,#cdMockOverlay h3{overflow-wrap:anywhere;}",
"#cdMockOverlay .cd-btn,#cdMockOverlay .cd-tab,#cdMockOverlay .cd-select,#cdMockOverlay input.cd-input,#cdMockPracticeBtn .cd-btn{min-height:44px;}",
"#cdMockOverlay .cd-font-group .cd-btn,#cdMockOverlay .cd-btn{min-width:44px;}",
"#cdMockOverlay .cd-gap-input{min-height:40px;}",
"#cdMockOverlay .cd-flag-mini{min-width:44px;min-height:40px;flex-shrink:0;}",
"#cdMockOverlay .cd-opt-label{min-height:40px;align-items:center;}",
"#cdMockOverlay .cd-opt-label input{width:20px;height:20px;flex-shrink:0;accent-color:var(--accent);}",
"#cdMockOverlay .cd-select,#cdMockOverlay .cd-input,#cdMockOverlay .cd-gap-input,#cdMockOverlay .cd-textarea{border-color:var(--muted);font-size:16px;}",
"#cdMockOverlay .cd-field .cd-select{max-width:100%;min-width:0;}",
"#cdMockOverlay .cd-field{min-width:0;}",
"#cdMockOverlay .cd-form-grid{grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));}",
"#cdMockOverlay .passage{font-size:inherit;display:block;}",
"#cdMockOverlay .hl-btn,#cdMockOverlay .hl-toolbar button{min-height:40px;}",
"#cdMockOverlay :is(button,input,select,textarea,[tabindex]):focus-visible,#cdMockPracticeBtn button:focus-visible{outline:3px solid var(--accent);outline-offset:2px;}",
"#cdMockOverlay .cd-title:focus:not(:focus-visible){outline:none;}",
".cd-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;}",
".cd-topbar .cd-topbar-left{flex:1 1 0;}",
"#cdMockOverlay .cd-title{margin:0;font-family:inherit;font-size:15px;max-width:none;min-width:0;}",
".cd-exit{order:2;}",
".cd-intro ul{margin:8px 0;padding-left:20px;line-height:1.6;}",
".cd-intro p{margin:8px 0 0;line-height:1.6;}",
".cd-history{list-style:none;margin:0;padding:0;}",
".cd-history li{padding:8px 0;border-bottom:1px solid var(--line);font-size:14px;}",
".cd-nav-tiles{max-height:100px;overflow-y:auto;padding:5px;}",
"#cdMockOverlay .cd-tile{min-width:40px;height:40px;}",
".cd-tile.cd-flagged::after{top:1px;right:1px;}",
"#cdMockOverlay .cd-nav-toggle{display:none;}",
".cd-modal{max-height:90vh;overflow-y:auto;}",
".cd-modal-actions{flex-wrap:wrap;}",
"@media (max-width:860px){",
"  .cd-brand{display:none;}",
"  #cdMockOverlay .hl-toolbar{padding:6px 8px;gap:6px;}",
"  #cdMockOverlay .hl-toolbar-title{display:none;}",
"  .cd-topbar{padding:8px 10px;gap:8px;}",
"  .cd-topbar .cd-exit{order:0;}",
"  .cd-topbar-right{order:1;flex:1 1 100%;}",
"  .cd-tabs{padding:6px 8px;}",
"  #cdMockOverlay .cd-tabs .cd-tab,#cdMockOverlay .cd-audio-bar .cd-btn{padding-left:9px;padding-right:9px;}",
"  #cdMockOverlay .cd-audio-bar .cd-select{padding-left:4px;padding-right:2px;}",
"  .cd-audio-bar{padding:6px 10px;gap:6px;}",
"  .cd-audio-status{margin-left:0;flex:1 1 100%;}",
"  .cd-scroll,.cd-pane{padding:12px;}",
"  .cd-navbar{padding:6px 10px;gap:8px;justify-content:space-between;}",
"  #cdMockOverlay .cd-nav-toggle{display:inline-block;flex:1;}",
"  .cd-nav-tiles{display:none;order:-1;flex:1 1 100%;min-width:0;max-height:32vh;}",
"  .cd-nav-tiles.cd-nav-open{display:grid;grid-template-columns:repeat(auto-fill,minmax(40px,1fr));gap:6px;}",
"  .cd-writing-wrap{grid-template-rows:minmax(0,2fr) minmax(0,3fr);}",
"  .cd-writing-editor textarea{min-height:110px;}",
"  .cd-outline-table{font-size:.82em;}",
"  .cd-outline-table th,.cd-outline-table td{padding:5px 4px;overflow-wrap:anywhere;}",
"  .cd-rev-table thead{display:none;}",
"  .cd-rev-table,.cd-rev-table tbody,.cd-rev-table tr,.cd-rev-table td{display:block;width:100%;box-sizing:border-box;}",
"  .cd-rev-table tr{border-bottom:2px solid var(--line);padding:8px 0;}",
"  .cd-rev-table td{border:0;padding:2px 0;overflow-wrap:anywhere;}",
"  .cd-rev-table td::before{content:attr(data-label) ': ';font-weight:700;color:var(--muted);}",
"}",
"@media (prefers-reduced-motion:reduce){.cd-timer.cd-danger{animation:none;}}"
].join("\n");
document.head.appendChild(style);
}
function esc(str) {
return String(str == null ? "" : str)
.replace(/&/g, "&amp;")
.replace(/</g, "&lt;")
.replace(/>/g, "&gt;")
.replace(/"/g, "&quot;");
}
function formatTime(sec) {
var s = Math.max(0, Math.floor(sec));
var m = Math.floor(s / 60);
var r = s % 60;
return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
}
function formatDuration(sec) {
var mins = Math.round(sec / 60);
var h = Math.floor(mins / 60);
var m = mins % 60;
var parts = [];
if (h) parts.push(h + (h === 1 ? " hour" : " hours"));
if (m) parts.push(m + " minutes");
return parts.join(" ");
}
function modeDuration(mode) {
var l = DUR.listening + DUR.review;
if (mode === "listening") return l;
if (mode === "reading") return DUR.reading;
if (mode === "writing") return DUR.writing;
return l + DUR.reading + DUR.writing;
}
function inExam() {
return state.screen === "listening" || state.screen === "reading" || state.screen === "writing";
}
function announce(msg) {
var root = document.getElementById(OVERLAY_ID);
var live = root && root.querySelector(".cd-live");
if (live) live.textContent = msg;
}
function flushDraft() {
clearTimeout(draftTimer);
if (!pendingDraft) return;
var drafts = loadJson(DRAFTS_KEY, {});
drafts[pendingDraft.key] = pendingDraft.value;
saveJson(DRAFTS_KEY, drafts);
pendingDraft = null;
state.draftSavedAt = Date.now();
var st = document.getElementById("cdDraftStatus");
if (st) st.textContent = "Saved " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function roundIeltsBand(avg) {
if (typeof avg !== "number" || isNaN(avg)) return 0;
var rounded = Math.floor(avg * 2 + 0.5 + 1e-9) / 2;
return Math.max(0, Math.min(9, rounded));
}
function lookupBandFromTable(rawScore, table, fallbackTable) {
var score = Math.max(0, Math.min(40, Math.round(rawScore || 0)));
if (table) {
if (Array.isArray(table)) {
if (table.length === 41 && typeof table[score] === "number") {
return table[score];
}
var sorted = table.slice().sort(function (a, b) {
var ma = Array.isArray(a) ? a[0] : (a.min != null ? a.min : a.raw || 0);
var mb = Array.isArray(b) ? b[0] : (b.min != null ? b.min : b.raw || 0);
return mb - ma;
});
for (var i = 0; i < sorted.length; i++) {
var row = sorted[i];
var min = Array.isArray(row) ? row[0] : (row.min != null ? row.min : row.raw || 0);
var band = Array.isArray(row) ? row[1] : row.band;
if (score >= min && typeof band === "number") return band;
}
} else if (typeof table === "object") {
if (typeof table[score] === "number") return table[score];
var keys = Object.keys(table).map(Number).filter(function (n) { return !isNaN(n); }).sort(function (a, b) { return b - a; });
for (var k = 0; k < keys.length; k++) {
if (score >= keys[k]) return Number(table[keys[k]]);
}
}
}
for (var f = 0; f < fallbackTable.length; f++) {
if (score >= fallbackTable[f][0]) return fallbackTable[f][1];
}
return 0;
}
function rawToListeningBand(raw) {
var tbl = window.IELTS_DATA && window.IELTS_DATA.LISTENING_BANDS;
return lookupBandFromTable(raw, tbl, FALLBACK_LISTENING_BANDS);
}
function rawToReadingBand(raw) {
var tbl = window.IELTS_DATA && window.IELTS_DATA.READING_BANDS;
return lookupBandFromTable(raw, tbl, FALLBACK_READING_BANDS);
}
function countWords(text) {
var trimmed = String(text || "").trim();
if (!trimmed) return 0;
return trimmed.split(/\s+/).filter(Boolean).length;
}
function loadJson(key, fallback) {
try {
var raw = localStorage.getItem(key);
return raw ? JSON.parse(raw) : fallback;
} catch (e) {
return fallback;
}
}
function saveJson(key, val) {
try {
localStorage.setItem(key, JSON.stringify(val));
} catch (e) {
}
}
var scriptLoads = {};
function loadScriptOnce(src) {
var globalReady = src.indexOf("data6.js") !== -1 ? window.IELTS_EXBANK : window.IELTS_TESTS;
if (globalReady) return Promise.resolve(true);
if (scriptLoads[src]) return scriptLoads[src];
var existing = document.querySelector('script[src*="' + src + '"]');
if (existing && existing.getAttribute("data-load-state") === "error") {
existing.remove();
existing = null;
}
if (existing && existing.getAttribute("data-load-state") === "loaded") {
existing.remove();
existing = null;
}
var s = existing || document.createElement("script");
var promise = new Promise(function (resolve) {
var settled = false;
function finish(ok) {
if (settled) return;
settled = true;
s.setAttribute("data-load-state", ok ? "loaded" : "error");
resolve(ok);
}
s.addEventListener("load", function () { finish(true); }, { once: true });
s.addEventListener("error", function () { finish(false); }, { once: true });
if (!existing) {
s.src = src;
s.async = false;
s.setAttribute("data-load-state", "loading");
document.head.appendChild(s);
}
});
scriptLoads[src] = promise.then(function (ok) {
if (!ok) delete scriptLoads[src];
return ok;
});
return scriptLoads[src];
}
function ensureTestsLoaded() {
var list = getTestsArray();
if (list.length > 0) { state.loadingData = false; state.dataLoadError = ""; return Promise.resolve(list); }
state.loadingData = true;
state.dataLoadError = "";
return loadScriptOnce("data6.js")
.then(function (ok) { if (!ok) throw new Error("load failed"); return loadScriptOnce("data7.js"); })
.then(function (ok) {
if (!ok) throw new Error("load failed");
var tests = getTestsArray();
if (!tests.length) throw new Error("no tests");
state.loadingData = false;
return tests;
}).catch(function (err) {
state.loadingData = false;
state.dataLoadError = "Check your internet connection, then press Try again.";
throw err;
});
}
function getTestsArray() {
var raw = window.IELTS_TESTS;
if (!raw) return [];
if (Array.isArray(raw)) return raw;
if (typeof raw === "object") {
return Object.keys(raw).map(function (k) {
var item = raw[k];
if (item && typeof item === "object" && !item.id) item.id = k;
return item;
}).filter(Boolean);
}
return [];
}
function getListeningTests() {
return getTestsArray().filter(function (t) { return t && t.kind === "listening"; });
}
function getReadingTests() {
return getTestsArray().filter(function (t) { return t && t.kind === "reading"; });
}
function collectWritingPrompts(taskNum) {
var sources = [];
if (taskNum === 1) {
if (window.IELTS_DATA && Array.isArray(window.IELTS_DATA.TASK1)) sources = sources.concat(window.IELTS_DATA.TASK1);
if (window.IELTS_X8 && Array.isArray(window.IELTS_X8.TASK1)) sources = sources.concat(window.IELTS_X8.TASK1);
if (window.IELTS_DATA4 && Array.isArray(window.IELTS_DATA4.TASK1X)) sources = sources.concat(window.IELTS_DATA4.TASK1X);
} else {
if (window.IELTS_DATA && Array.isArray(window.IELTS_DATA.TASK2)) sources = sources.concat(window.IELTS_DATA.TASK2);
if (window.IELTS_X8 && Array.isArray(window.IELTS_X8.TASK2)) sources = sources.concat(window.IELTS_X8.TASK2);
}
var seen = {};
var out = [];
for (var i = 0; i < sources.length; i++) {
var item = sources[i];
if (!item) continue;
var norm = typeof item === "string"
? { title: "Task " + taskNum + " Prompt #" + (i + 1), prompt: item }
: item;
var key = (norm.id || norm.title || norm.prompt || norm.question || norm.q || JSON.stringify(norm)).slice(0, 100);
if (seen[key]) continue;
seen[key] = true;
out.push(norm);
}
if (!out.length) {
if (taskNum === 1) {
out.push({
title: "Sample Academic Task 1 — Energy Sources Comparison",
prompt: "The table below shows the percentage of electricity generated from four sources in three countries in 2010 and 2025. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.",
table: [
["Country", "Coal (2010 -> 2025)", "Gas (2010 -> 2025)", "Renewables (2010 -> 2025)", "Nuclear (2010 -> 2025)"],
["Country A", "48% -> 22%", "30% -> 31%", "12% -> 37%", "10% -> 10%"],
["Country B", "25% -> 10%", "35% -> 28%", "20% -> 46%", "20% -> 16%"],
["Country C", "60% -> 40%", "25% -> 30%", "10% -> 25%", "5% -> 5%"]
]
});
} else {
out.push({
title: "Sample Task 2 — Remote Work & Urbanisation",
prompt: "Some people believe that the widespread adoption of remote work will reduce overcrowding in major cities and improve quality of life. Others argue it creates social isolation and economic decline in city centres. Discuss both views and give your own opinion."
});
}
}
return out;
}
function getParts(test) {
if (!test) return [];
return test.parts || test.sections || test.passages || [];
}
function inferQType(qObj, group) {
var raw = (qObj && qObj.type) || (group && group.type);
if (raw === "radio" || raw === "checkbox" || raw === "select" || raw === "text" || raw === "outline") return raw;
var ans = qObj && (qObj.answer != null ? qObj.answer : (qObj.ans != null ? qObj.ans : qObj.correct));
if (Array.isArray(ans)) return "checkbox";
if (qObj && ((Array.isArray(qObj.options) && qObj.options.length) || (Array.isArray(qObj.choices) && qObj.choices.length))) return "radio";
if (group && ((Array.isArray(group.options) && group.options.length) || (Array.isArray(group.choices) && group.choices.length))) return "select";
return "text";
}
function extractQuestionsIndex(test) {
var parts = getParts(test);
var map = {};
var ordered = [];
var autoNum = 1;
function registerQ(qObj, partIdx, group) {
var qType = inferQType(qObj, group);
if (qType === "outline") {
var blanks = findOutlineBlanks(qObj);
for (var b = 0; b < blanks.length; b++) {
var bn = blanks[b].num;
var ans = getOutlineAnswer(qObj, bn, b);
var entry = {
num: bn,
partIdx: partIdx,
type: "outline",
qTypeLabel: (group && (group.qType || group.type || group.heading || group.title)) || "Note / Table Completion",
prompt: blanks[b].context || qObj.prompt || qObj.title || ("Blank " + bn),
answer: ans,
alt: qObj.alt || null,
explain: getExplainFor(qObj, bn, group)
};
map[bn] = entry;
ordered.push(entry);
}
return;
}
var ansVal = qObj.answer != null ? qObj.answer : (qObj.ans != null ? qObj.ans : qObj.correct);
var nums = parseQuestionNums(qObj, autoNum);
if (nums.length === 1 && Array.isArray(ansVal) && ansVal.length > 1) {
nums = [];
for (var k = 0; k < ansVal.length; k++) nums.push(autoNum + k);
}
qObj._cdNums = nums;
autoNum = Math.max(autoNum, nums[nums.length - 1] + 1);
for (var n = 0; n < nums.length; n++) {
var qn = nums[n];
var entryItem = {
num: qn,
primaryNum: nums[0],
spanNums: nums,
partIdx: partIdx,
type: qType,
qTypeLabel: qObj.qType || (group && (group.qType || group.type || group.heading || group.title)) || qType,
prompt: qObj.prompt || qObj.q || qObj.text || qObj.question || ("Question " + qn),
answer: ansVal,
alt: qObj.alt || null,
explain: qObj.explain || qObj.explanation || (group && group.explain) || "",
max: qObj.max || qObj.limit || (Array.isArray(ansVal) ? ansVal.length : (nums.length > 1 ? nums.length : 1)),
raw: qObj
};
map[qn] = entryItem;
ordered.push(entryItem);
}
}
for (var p = 0; p < parts.length; p++) {
var part = parts[p];
if (!part) continue;
if (Array.isArray(part.groups)) {
for (var g = 0; g < part.groups.length; g++) {
var grp = part.groups[g];
if (!grp) continue;
if (grp.type === "outline" && !Array.isArray(grp.questions)) {
registerQ(grp, p, grp);
} else if (Array.isArray(grp.questions)) {
var slotNums = [];
for (var qi = 0; qi < grp.questions.length; qi++) {
registerQ(grp.questions[qi], p, grp);
if (grp.questions[qi]._cdNums) slotNums.push(grp.questions[qi]._cdNums[0]);
}
if (grp.outline) grp._cdOutlineSlotNums = slotNums;
} else if (Array.isArray(grp.items)) {
for (var ii = 0; ii < grp.items.length; ii++) {
registerQ(grp.items[ii], p, grp);
}
}
}
} else if (Array.isArray(part.questions)) {
for (var qj = 0; qj < part.questions.length; qj++) {
registerQ(part.questions[qj], p, null);
}
}
}
ordered.sort(function (a, b) { return a.num - b.num; });
return { map: map, ordered: ordered };
}
function parseQuestionNums(qObj, fallbackNum) {
if (Array.isArray(qObj.nums) && qObj.nums.length) return qObj.nums.map(Number);
if (typeof qObj.num === "number") return [qObj.num];
if (typeof qObj.n === "number") return [qObj.n];
if (typeof qObj.id === "number") return [qObj.id];
var str = String(qObj.num || qObj.n || qObj.range || "");
var m = str.match(/^(\d+)\s*[-–]\s*(\d+)$/);
if (m) {
var arr = [];
for (var i = Number(m[1]); i <= Number(m[2]); i++) arr.push(i);
return arr;
}
if (/^\d+$/.test(str)) return [Number(str)];
return [fallbackNum];
}
function findOutlineBlanks(qObj) {
var blanks = [];
var seen = {};
function scanText(txt) {
if (typeof txt !== "string") return;
var re = /\[(\d+)\]|___(\d+)___/g;
var m;
while ((m = re.exec(txt)) !== null) {
var num = Number(m[1] || m[2]);
if (!seen[num]) {
seen[num] = true;
blanks.push({ num: num, context: txt.replace(/\s+/g, " ").trim() });
}
}
}
if (typeof qObj.text === "string") scanText(qObj.text);
if (typeof qObj.html === "string") scanText(qObj.html);
if (Array.isArray(qObj.lines)) qObj.lines.forEach(scanText);
if (Array.isArray(qObj.rows)) {
qObj.rows.forEach(function (r) {
if (Array.isArray(r)) r.forEach(scanText);
else if (typeof r === "string") scanText(r);
else if (r && typeof r === "object") {
Object.keys(r).forEach(function (k) { scanText(String(r[k])); });
}
});
}
if (Array.isArray(qObj.table)) {
qObj.table.forEach(function (r) { if (Array.isArray(r)) r.forEach(scanText); });
}
if (qObj.answers && typeof qObj.answers === "object" && !Array.isArray(qObj.answers) && !blanks.length) {
Object.keys(qObj.answers).forEach(function (k) {
var n = Number(k);
if (!isNaN(n)) blanks.push({ num: n, context: "Question " + n });
});
}
blanks.sort(function (a, b) { return a.num - b.num; });
return blanks;
}
function getOutlineAnswer(qObj, qNum, idx) {
if (qObj.answers && typeof qObj.answers === "object" && !Array.isArray(qObj.answers)) {
if (qObj.answers[qNum] != null) return qObj.answers[qNum];
if (qObj.answers[String(qNum)] != null) return qObj.answers[String(qNum)];
}
if (Array.isArray(qObj.answers) && qObj.answers[idx] != null) return qObj.answers[idx];
if (qObj.ans && typeof qObj.ans === "object" && qObj.ans[qNum] != null) return qObj.ans[qNum];
if (qObj.answer && typeof qObj.answer === "object" && qObj.answer[qNum] != null) return qObj.answer[qNum];
return "";
}
function getExplainFor(qObj, qNum, group) {
if (qObj.explains && qObj.explains[qNum]) return qObj.explains[qNum];
if (qObj.explanations && qObj.explanations[qNum]) return qObj.explanations[qNum];
return qObj.explain || qObj.explanation || (group && group.explain) || "";
}
function readSavedTtsPrefs() {
var rate = 1.0;
var voiceName = "";
try {
var candidateKeys = ["ielts-pro-tts", "ielts-tts", "ielts-pro-settings", "ielts-settings"];
for (var i = 0; i < candidateKeys.length; i++) {
var obj = loadJson(candidateKeys[i], null);
if (obj && typeof obj === "object") {
if (obj.rate || obj.speed || obj.ttsRate) rate = Number(obj.rate || obj.speed || obj.ttsRate) || rate;
if (obj.voice || obj.voiceName || obj.ttsVoice) voiceName = String(obj.voice || obj.voiceName || obj.ttsVoice);
}
}
var directRate = localStorage.getItem("ielts-tts-rate") || localStorage.getItem("ttsRate");
if (directRate && !isNaN(Number(directRate))) rate = Number(directRate);
var directVoice = localStorage.getItem("ielts-tts-voice") || localStorage.getItem("ttsVoice");
if (directVoice) voiceName = directVoice;
} catch (e) {  }
state.ttsRate = Math.max(0.6, Math.min(1.5, rate));
state.ttsVoiceName = voiceName;
}
function selectBestEnglishVoice() {
if (!window.speechSynthesis) return null;
var voices = window.speechSynthesis.getVoices() || [];
if (!voices.length) return null;
if (state.ttsVoiceName) {
for (var i = 0; i < voices.length; i++) {
if (voices[i].name === state.ttsVoiceName) return voices[i];
}
}
var preferred = ["Daniel", "Serena", "Kate", "Karen", "Samantha", "Google UK English Female", "Google UK English Male", "Google US English"];
for (var p = 0; p < preferred.length; p++) {
for (var j = 0; j < voices.length; j++) {
if (voices[j].name.indexOf(preferred[p]) !== -1) return voices[j];
}
}
var enGB = voices.find(function (v) { return /^en[-_]GB/i.test(v.lang); });
if (enGB) return enGB;
var enAU = voices.find(function (v) { return /^en[-_]AU/i.test(v.lang); });
if (enAU) return enAU;
var enAny = voices.find(function (v) { return /^en/i.test(v.lang); });
return enAny || voices[0];
}
function getPartScriptText(part) {
if (!part) return "";
if (typeof part.script === "string") return part.script;
if (typeof part.transcript === "string") return part.transcript;
if (typeof part.audioText === "string") return part.audioText;
if (Array.isArray(part.script)) {
return part.script.map(function (line) {
if (typeof line === "string") return line;
return (line.speaker ? line.speaker + ": " : "") + (line.text || line.line || "");
}).join("\n");
}
if (Array.isArray(part.lines)) {
return part.lines.map(function (line) {
if (typeof line === "string") return line;
return (line.speaker ? line.speaker + ": " : "") + (line.text || line.line || "");
}).join("\n");
}
if (Array.isArray(part.dialogue)) {
return part.dialogue.map(function (line) {
if (typeof line === "string") return line;
return (line.speaker ? line.speaker + ": " : "") + (line.text || line.line || "");
}).join("\n");
}
return "";
}
function partRecording() {
var part = getParts(state.listeningTest || {})[state.activePartIdx];
var lines = part && part.lines;
return window.IELTSVoice && Array.isArray(lines) ? window.IELTSVoice.section(lines) : null;
}
// What the phone voice should say: only the words, never the speaker's name.
function partSpokenLines(part) {
var src = part && (part.lines || part.dialogue || (Array.isArray(part.script) ? part.script : null));
var out = [], who = [];
if (Array.isArray(src)) {
src.forEach(function (line) {
var text = typeof line === "string" ? line : (line.text || line.line || "");
var sp = (line && line.speaker) || "";
if (who.indexOf(sp) === -1) who.push(sp);
splitSentences(text).forEach(function (s) { out.push({ text: s, who: who.indexOf(sp) }); });
});
} else splitSentences(getPartScriptText(part)).forEach(function (s) { out.push({ text: s, who: 0 }); });
return out;
}
function splitSentences(text) {
return String(text || "").replace(/\s+/g, " ").replace(/([.!?])\s+(?=[A-Z"'0-9])/g, "$1\u0002").split("\u0002").map(function (s) { return s.trim(); }).filter(Boolean);
}
function stopTts() {
state.ttsPlaying = false;
state.ttsPaused = false;
state.recPos = 0;
state.recording = false;
if (window.IELTSVoice) window.IELTSVoice.stop();
if (window.speechSynthesis) {
try { window.speechSynthesis.cancel(); } catch (e) {  }
}
updateAudioStatusUi();
}
function speakNextSentence() {
if (!state.ttsPlaying || state.ttsPaused) return;
if (!window.speechSynthesis || state.ttsIdx >= state.ttsSentences.length) {
state.ttsPlaying = false;
updateAudioStatusUi();
return;
}
var item = state.ttsSentences[state.ttsIdx];
var utter = new SpeechSynthesisUtterance(item.text);
var voice = (window.IELTSApp && window.IELTSApp.pickVoice && window.IELTSApp.pickVoice(item.who)) || selectBestEnglishVoice();
if (voice) utter.voice = voice;
utter.lang = (voice && voice.lang) || "en-GB";
utter.rate = state.ttsRate || 1.0;
utter.pitch = 1.0;
utter.onend = function () {
if (!state.ttsPlaying) return;
state.ttsIdx++;
updateAudioStatusUi();
speakNextSentence();
};
utter.onerror = function () {
state.ttsPlaying = false;
updateAudioStatusUi();
};
window.speechSynthesis.speak(utter);
updateAudioStatusUi();
}
function playSectionAudio(restart) {
var rec = partRecording();
if (rec) { playRecording(rec, restart); return; }
playDeviceVoice(restart);
}
function playRecording(rec, restart) {
if (state.ttsPaused && state.recording && !restart) {
state.ttsPaused = false;
state.ttsPlaying = true;
window.IELTSVoice.rate(state.ttsRate || 1);
window.IELTSVoice.resume();
updateAudioStatusUi();
return;
}
if (state.ttsPlaying && state.recording && !restart) { window.IELTSVoice.rate(state.ttsRate || 1); return; }
state.ttsPlaying = true;
state.ttsPaused = false;
state.recording = true;
state.recPos = 0;
state.recDur = rec.dur;
state.recLoading = true;
updateAudioStatusUi();
var token = state.recToken = (state.recToken || 0) + 1;
window.IELTSVoice.playSection(rec, {
rate: state.ttsRate || 1,
onTime: function (now) { if (token !== state.recToken) return; state.recLoading = false; state.recPos = now; updateAudioStatusUi(); }
}).then(function (ended) {
if (token !== state.recToken || !ended) return;
state.ttsPlaying = false;
state.recording = false;
state.recPos = 0;
updateAudioStatusUi();
}, function () {
if (token !== state.recToken || !state.ttsPlaying) return;
state.recording = false;
state.ttsPlaying = false;
playDeviceVoice(true);
announce("The recording did not load, so you hear your phone's voice.");
});
}
function playDeviceVoice(restart) {
if (!window.speechSynthesis) {
state.showTranscript = true;
renderScreen();
return;
}
var part = getParts(state.listeningTest)[state.activePartIdx];
if (state.ttsPaused && !restart) {
state.ttsPaused = false;
state.ttsPlaying = true;
window.speechSynthesis.resume();
updateAudioStatusUi();
return;
}
var sentences = partSpokenLines(part);
if (!sentences.length) return;
window.speechSynthesis.cancel();
state.ttsSentences = sentences;
if (restart || state.ttsIdx >= state.ttsSentences.length) state.ttsIdx = 0;
state.ttsPlaying = true;
state.ttsPaused = false;
speakNextSentence();
}
function pauseSectionAudio() {
if (!state.ttsPlaying || state.ttsPaused) return;
if (state.recording) window.IELTSVoice.pause();
else if (window.speechSynthesis) window.speechSynthesis.pause();
else return;
state.ttsPaused = true;
updateAudioStatusUi();
}
function clock(sec) {
sec = Math.max(0, Math.floor(sec || 0));
return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
}
function updateAudioStatusUi() {
var el = document.querySelector("#cdMockOverlay .cd-audio-status");
if (!el) return;
var text;
if (state.recording && state.ttsPlaying) {
text = state.recLoading ? "Loading the recording…" : (state.ttsPaused ? "Paused at " : "Playing ") + clock(state.recPos) + " of " + clock(state.recDur);
} else if (!window.speechSynthesis && !partRecording()) {
text = "This browser cannot read aloud. Press Show text and read the recording.";
} else if (state.ttsPlaying && !state.ttsPaused) {
text = "Playing sentence " + Math.min(state.ttsIdx + 1, state.ttsSentences.length) + " of " + state.ttsSentences.length;
} else if (state.ttsPaused) {
text = "Paused at sentence " + Math.min(state.ttsIdx + 1, state.ttsSentences.length) + " of " + state.ttsSentences.length;
} else {
text = "Press Play to hear this section.";
}
if (el.textContent !== text) el.textContent = text;
}
function stopTimer() {
if (state.timerId) {
clearInterval(state.timerId);
state.timerId = null;
}
}
function startTimer(seconds, onExpire) {
stopTimer();
state.secondsLeft = seconds;
updateTimerDisplay();
state.timerId = setInterval(function () {
state.secondsLeft--;
updateTimerDisplay();
if (state.secondsLeft === 300) announce("5 minutes left.");
if (state.secondsLeft === 60) announce("1 minute left.");
if (state.secondsLeft <= 0) {
stopTimer();
if (typeof onExpire === "function") onExpire();
}
}, 1000);
}
function updateTimerDisplay() {
var el = document.querySelector("#cdMockOverlay .cd-timer");
if (!el) return;
el.textContent = formatTime(state.secondsLeft);
el.classList.remove("cd-warn", "cd-danger");
if (state.secondsLeft <= 60) {
el.classList.add("cd-danger");
} else if (state.secondsLeft <= 300) {
el.classList.add("cd-warn");
}
}
function startExam() {
readSavedTtsPrefs();
state.startedAt = Date.now();
state.listeningAnswers = {};
state.readingAnswers = {};
state.listeningFlags = {};
state.readingFlags = {};
state.writingTaskTab = 1;
state.listeningReviewPhase = false;
state.result = null;
state.overrideWriting = null;
var lTests = getListeningTests();
var rTests = getReadingTests();
var t1List = collectWritingPrompts(1);
var t2List = collectWritingPrompts(2);
state.listeningTest = lTests.find(function (t) { return String(t.id) === String(state.selectedListeningId); }) || lTests[0] || null;
state.readingTest = rTests.find(function (t) { return String(t.id) === String(state.selectedReadingId); }) || rTests[0] || null;
state.task1Prompt = t1List[state.selectedTask1Idx] || t1List[0] || null;
state.task2Prompt = t2List[state.selectedTask2Idx] || t2List[0] || null;
var drafts = loadJson(DRAFTS_KEY, {});
var dKey1 = "t1_" + ((state.task1Prompt && (state.task1Prompt.id || state.task1Prompt.title)) || "0");
var dKey2 = "t2_" + ((state.task2Prompt && (state.task2Prompt.id || state.task2Prompt.title)) || "0");
state.writingText1 = drafts[dKey1] || "";
state.writingText2 = drafts[dKey2] || "";
if (state.mode === "full") {
state.stages = [];
if (state.listeningTest) state.stages.push("listening");
if (state.readingTest) state.stages.push("reading");
state.stages.push("writing");
} else {
state.stages = [state.mode];
}
state.stageIndex = 0;
enterStage(state.stages[0]);
}
function enterStage(stageName) {
flushDraft();
removeModal("finish");
stopTts();
stopTimer();
state.navOpen = false;
state.screen = stageName;
state.activePartIdx = 0;
state.activeQNum = 1;
state.listeningReviewPhase = false;
state.showTranscript = false;
if (stageName === "listening") {
var idxL = extractQuestionsIndex(state.listeningTest);
if (idxL.ordered.length) state.activeQNum = idxL.ordered[0].num;
startTimer(DUR.listening, advanceStage);
} else if (stageName === "reading") {
var idxR = extractQuestionsIndex(state.readingTest);
if (idxR.ordered.length) state.activeQNum = idxR.ordered[0].num;
startTimer(DUR.reading, advanceStage);
} else if (stageName === "writing") {
startTimer(DUR.writing, advanceStage);
}
renderOverlay();
}
function advanceStage() {
flushDraft();
removeModal("finish");
stopTts();
stopTimer();
if (state.screen === "listening" && !state.listeningReviewPhase) {
state.listeningReviewPhase = true;
startTimer(DUR.review, advanceStage);
renderOverlay();
announce("You now have 2 minutes to check your Listening answers.");
return;
}
state.stageIndex++;
if (state.stageIndex < state.stages.length) {
enterStage(state.stages[state.stageIndex]);
} else {
finishExamAndScore();
}
}
function normalizeAns(v) {
return String(v == null ? "" : v)
.toLowerCase()
.replace(/['’`]/g, "")
.replace(/[^a-z0-9./%\-\s]/g, " ")
.replace(/\s+/g, " ")
.trim();
}
function checkSingleAnswer(userVal, expected, alt) {
if (alt != null && alt !== "") {
if (Array.isArray(alt)) {
for (var ai = 0; ai < alt.length; ai++) {
if (checkSingleAnswer(userVal, alt[ai])) return true;
}
} else if (checkSingleAnswer(userVal, alt)) {
return true;
}
}
if (expected == null || expected === "") return false;
if (Array.isArray(userVal)) {
var expArr = Array.isArray(expected) ? expected : String(expected).split(/[,/|]+/);
var normExp = expArr.map(normalizeAns).filter(Boolean).sort();
var normUsr = userVal.map(normalizeAns).filter(Boolean).sort();
if (!normExp.length || normUsr.length !== normExp.length) return false;
for (var i = 0; i < normExp.length; i++) {
if (normUsr[i] !== normExp[i]) return false;
}
return true;
}
var nu = normalizeAns(userVal);
if (!nu) return false;
var variants = Array.isArray(expected)
? expected
: String(expected).split(/\s*(?:\||\/|\bor\b)\s*/i);
for (var j = 0; j < variants.length; j++) {
var v = variants[j];
if (!v) continue;
if (normalizeAns(v) === nu) return true;
var withoutOpt = String(v).replace(/\([^)]*\)/g, "").trim();
var withOpt = String(v).replace(/[()]/g, "").trim();
if (normalizeAns(withoutOpt) === nu || normalizeAns(withOpt) === nu) return true;
}
return false;
}
function gradeTest(test, answersMap, flagsMap, skill) {
if (!test) return null;
var index = extractQuestionsIndex(test);
var items = [];
var correctCount = 0;
var total = index.ordered.length || 40;
for (var i = 0; i < index.ordered.length; i++) {
var q = index.ordered[i];
var isMultiSpan = q.type === "checkbox" && q.spanNums && q.spanNums.length > 1;
var userRaw = isMultiSpan ? answersMap[q.primaryNum] : answersMap[q.num];
var isCorrect = false;
var userDisplay = "";
var expDisplay = Array.isArray(q.answer) ? q.answer.join(", ") : String(q.answer != null ? q.answer : "");
if (isMultiSpan && Array.isArray(q.answer)) {
var spanIdx = q.spanNums.indexOf(q.num);
var chosen = Array.isArray(userRaw) ? userRaw.map(normalizeAns) : [];
var expItem = q.answer[spanIdx];
isCorrect = expItem != null && chosen.indexOf(normalizeAns(expItem)) !== -1;
userDisplay = Array.isArray(userRaw) ? userRaw.join(", ") : "";
} else {
isCorrect = checkSingleAnswer(userRaw, q.answer, q.alt);
userDisplay = Array.isArray(userRaw) ? userRaw.join(", ") : String(userRaw || "");
}
if (isCorrect) correctCount++;
items.push({
num: q.num,
qType: q.qTypeLabel || q.type,
prompt: q.prompt,
userAnswer: userDisplay,
correctAnswer: expDisplay,
correct: isCorrect,
flagged: !!flagsMap[q.num],
explain: q.explain || ""
});
}
var band = skill === "listening" ? rawToListeningBand(correctCount) : rawToReadingBand(correctCount);
return {
skill: skill,
testId: test.id || test.title || skill,
testTitle: test.title || test.name || (skill === "listening" ? "Listening Test" : "Reading Test"),
raw: correctCount,
total: total,
band: band,
items: items
};
}
function estimateWritingEssay(text, targetWords) {
var trimmed = String(text || "").trim();
var wc = countWords(trimmed);
if (wc === 0) {
return { words: 0, paragraphs: 0, lexicalRatio: 0, linkingCount: 0, band: 0 };
}
var paragraphs = trimmed.split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean).length;
var wordsLower = trimmed.toLowerCase().match(/[a-z']+/g) || [];
var contentWords = wordsLower.filter(function (w) { return w.length > 2 && !STOP_WORDS[w]; });
var uniqueSet = {};
var longWords = 0;
for (var i = 0; i < contentWords.length; i++) {
uniqueSet[contentWords[i]] = true;
if (contentWords[i].length >= 7) longWords++;
}
var uniqueCount = Object.keys(uniqueSet).length;
var lexicalRatio = contentWords.length ? uniqueCount / contentWords.length : 0;
var longRatio = contentWords.length ? longWords / contentWords.length : 0;
var lowerFull = " " + trimmed.toLowerCase() + " ";
var linkingCount = 0;
for (var l = 0; l < LINKING_WORDS.length; l++) {
if (lowerFull.indexOf(" " + LINKING_WORDS[l]) !== -1) linkingCount++;
}
var score = 4.5;
if (wc >= targetWords) score += 1.2;
else if (wc >= targetWords * 0.8) score += 0.6;
else if (wc < targetWords * 0.5) score -= 0.8;
if (paragraphs >= 4) score += 0.7;
else if (paragraphs >= 3) score += 0.5;
else if (paragraphs >= 2) score += 0.2;
if (lexicalRatio >= 0.62) score += 0.8;
else if (lexicalRatio >= 0.50) score += 0.5;
else if (lexicalRatio >= 0.40) score += 0.2;
if (longRatio >= 0.26) score += 0.5;
else if (longRatio >= 0.18) score += 0.25;
if (linkingCount >= 6) score += 0.7;
else if (linkingCount >= 3) score += 0.4;
else if (linkingCount >= 1) score += 0.15;
var band = roundIeltsBand(Math.max(3.5, Math.min(8.5, score)));
// copied or repeated text, and very short answers, cannot earn a high estimate
var distinct = {};
wordsLower.forEach(function (w) { distinct[w] = true; });
var variety = wordsLower.length ? Object.keys(distinct).length / wordsLower.length : 0;
if (wc <= 20) band = Math.min(band, 1);
else if (wc >= 50 && variety < 0.1) band = Math.min(band, 1);
else if (wc >= 50 && variety < 0.2) band = Math.min(band, 2.5);
else if (wc >= 50 && variety < 0.3) band = Math.min(band, 4);
return {
words: wc,
paragraphs: paragraphs,
lexicalRatio: Math.round(lexicalRatio * 100),
linkingCount: linkingCount,
band: band
};
}
function computeWritingEstimate() {
var t1 = estimateWritingEssay(state.writingText1, 150);
var t2 = estimateWritingEssay(state.writingText2, 250);
var combined = 0;
if (t1.words > 0 && t2.words > 0) {
combined = roundIeltsBand((t1.band + t2.band * 2) / 3);
} else if (t2.words > 0) {
combined = t2.band;
} else if (t1.words > 0) {
combined = t1.band;
}
return { task1: t1, task2: t2, band: combined };
}
function computeOverallBand(res) {
var vals = [];
if (res.listening) vals.push(res.listening.band);
if (res.reading) vals.push(res.reading.band);
var wBand = state.overrideWriting != null ? Number(state.overrideWriting) : (res.writing ? res.writing.band : null);
if (wBand != null && !isNaN(wBand)) vals.push(wBand);
var sBand = state.overrideSpeaking != null ? Number(state.overrideSpeaking) : null;
if (sBand != null && !isNaN(sBand)) vals.push(sBand);
if (!vals.length) return 0;
var sum = vals.reduce(function (a, b) { return a + b; }, 0);
return roundIeltsBand(sum / vals.length);
}
function logWrongAnswersToMistakes(graded) {
if (!graded || !Array.isArray(graded.items)) return;
// unanswered questions are not mistakes to practise
var wrong = graded.items.filter(function (it) { return !it.correct && String(it.userAnswer || "").trim() !== ""; });
if (!wrong.length) return;
var existing = loadJson(MISTAKES_KEY, []);
if (!Array.isArray(existing)) existing = [];
var nowIso = new Date().toISOString();
for (var i = 0; i < wrong.length; i++) {
var w = wrong[i];
existing.push({
id: "m_" + Date.now().toString(36) + "_" + graded.skill[0] + w.num + "_" + i,
date: nowIso,
source: "cd-mock",
skill: graded.skill,
testId: graded.testId,
testTitle: graded.testTitle,
qNum: w.num,
qType: w.qType,
question: w.prompt,
userAnswer: w.userAnswer || "(blank)",
correctAnswer: w.correctAnswer,
explanation: w.explain || "",
resolved: false
});
}
if (existing.length > 500) existing = existing.slice(existing.length - 500);
saveJson(MISTAKES_KEY, existing);
}
function publishExamHistory(records) {
window.dispatchEvent(new CustomEvent("ielts:cdmock-history", { detail: records }));
}
function typeBreakdown(res) {
var map = {};
[res.listening, res.reading].forEach(function (g) {
if (!g || !Array.isArray(g.items)) return;
g.items.forEach(function (it) {
if (String(it.userAnswer || "").trim() === "") return;
var k = g.skill + "|" + it.qType;
if (!map[k]) map[k] = { skill: g.skill, qtype: it.qType, correct: 0, total: 0 };
map[k].total++;
if (it.correct) map[k].correct++;
});
});
return Object.keys(map).map(function (k) { return map[k]; });
}
function saveExamHistory(res) {
var history = loadJson(HISTORY_KEY, []);
if (!Array.isArray(history)) history = [];
var record = {
id: res.id,
v: 2,
breakdown: typeBreakdown(res),
date: new Date().toISOString(),
mode: state.mode,
durationSec: Math.round((Date.now() - state.startedAt) / 1000),
listening: res.listening ? { testId: res.listening.testId, title: res.listening.testTitle, raw: res.listening.raw, total: res.listening.total, band: res.listening.band } : null,
reading: res.reading ? { testId: res.reading.testId, title: res.reading.testTitle, raw: res.reading.raw, total: res.reading.total, band: res.reading.band } : null,
writing: res.writing ? { band: state.overrideWriting != null ? state.overrideWriting : res.writing.band, words1: res.writing.task1.words, words2: res.writing.task2.words } : null,
speaking: state.overrideSpeaking,
overall: computeOverallBand(res)
};
var idx = history.findIndex(function (h) { return h.id === res.id; });
if (idx >= 0) history[idx] = record;
else history.unshift(record);
if (history.length > 50) history = history.slice(0, 50);
saveJson(HISTORY_KEY, history);
publishExamHistory([record]);
}
function finishExamAndScore() {
stopTts();
stopTimer();
var hasL = state.stages.indexOf("listening") !== -1 && state.listeningTest;
var hasR = state.stages.indexOf("reading") !== -1 && state.readingTest;
var hasW = state.stages.indexOf("writing") !== -1;
var lRes = hasL ? gradeTest(state.listeningTest, state.listeningAnswers, state.listeningFlags, "listening") : null;
var rRes = hasR ? gradeTest(state.readingTest, state.readingAnswers, state.readingFlags, "reading") : null;
var wRes = hasW ? computeWritingEstimate() : null;
if (lRes) logWrongAnswersToMistakes(lRes);
if (rRes) logWrongAnswersToMistakes(rRes);
state.result = {
id: "cdmock_" + Date.now().toString(36),
listening: lRes,
reading: rRes,
writing: wRes
};
state.overrideWriting = wRes ? wRes.band : null;
state.overrideSpeaking = null;
state.reviewTab = lRes ? "listening" : (rRes ? "reading" : "writing");
state.reviewFilter = "all";
state.screen = "results";
saveExamHistory(state.result);
renderOverlay();
}
function renderOutlineHtml(qObj, answersMap, slotNums) {
function replacePlaceholders(str) {
return esc(str).replace(/\[(\d+)\]|___(\d+)___/g, function (_, n1, n2) {
var rawNum = Number(n1 || n2);
var qNum = (Array.isArray(slotNums) && rawNum >= 1 && rawNum <= slotNums.length) ? slotNums[rawNum - 1] : rawNum;
var val = answersMap[qNum] || "";
return '<input type="text" class="cd-gap-input" data-cd-q="' + qNum + '" data-cd-type="outline" placeholder="' + qNum + '" autocomplete="off" autocapitalize="off" value="' + esc(val) + '" aria-label="Question ' + qNum + '">';
});
}
var html = "";
if (qObj.title) html += "<p><strong>" + esc(qObj.title) + "</strong></p>";
if (typeof qObj.text === "string") {
html += '<div style="line-height:1.9;">' + replacePlaceholders(qObj.text).replace(/\n/g, "<br>") + "</div>";
}
if (Array.isArray(qObj.lines)) {
html += '<ul style="line-height:1.9;padding-left:20px;">' + qObj.lines.map(function (ln) {
return "<li>" + replacePlaceholders(ln) + "</li>";
}).join("") + "</ul>";
}
var tableRows = qObj.rows || qObj.table;
if (Array.isArray(tableRows) && tableRows.length) {
html += '<table class="cd-outline-table">';
if (Array.isArray(qObj.headers) && qObj.headers.length) {
html += "<thead><tr>" + qObj.headers.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") + "</tr></thead>";
}
html += "<tbody>";
for (var r = 0; r < tableRows.length; r++) {
var row = tableRows[r];
if (Array.isArray(row)) {
html += "<tr>" + row.map(function (cell) { return "<td>" + replacePlaceholders(String(cell)) + "</td>"; }).join("") + "</tr>";
} else if (typeof row === "string") {
html += "<tr><td>" + replacePlaceholders(row) + "</td></tr>";
} else if (row && typeof row === "object") {
html += "<tr>" + Object.keys(row).map(function (k) { return "<td>" + replacePlaceholders(String(row[k])) + "</td>"; }).join("") + "</tr>";
}
}
html += "</tbody></table>";
}
return html;
}
function renderQuestionHtml(qObj, group, answersMap, flagsMap, qIndexMap) {
var qType = inferQType(qObj, group);
if (qType === "outline") {
return '<div class="cd-qitem">' + renderOutlineHtml(qObj, answersMap) + "</div>";
}
var nums = (Array.isArray(qObj._cdNums) && qObj._cdNums.length) ? qObj._cdNums : parseQuestionNums(qObj, 1);
var primary = nums[0];
var labelNum = nums.length > 1 ? nums[0] + "–" + nums[nums.length - 1] : String(primary);
var isFlagged = !!flagsMap[primary];
var isActive = nums.indexOf(state.activeQNum) !== -1;
var prompt = qObj.prompt || qObj.q || qObj.text || qObj.question || "";
var options = qObj.options || qObj.choices || (group && (group.options || group.choices)) || [];
var curVal = answersMap[primary];
var html =
'<div class="cd-qitem' + (isActive ? " cd-q-active" : "") + '" data-cd-qbox="' + primary + '">' +
'<div class="cd-qhead">' +
'<span class="cd-qnum">Q' + esc(labelNum) + "</span>" +
'<div class="cd-qprompt">' + esc(prompt) + "</div>" +
'<button type="button" class="cd-flag-mini' + (isFlagged ? " cd-flagged" : "") + '" data-cd-flag="' + primary + '" aria-pressed="' + isFlagged + '" aria-label="Flag question ' + esc(labelNum) + ' to check later" title="Flag to check later">&#9873;</button>' +
"</div>";
if (qType === "radio") {
html += '<div class="cd-opts" role="radiogroup" aria-label="' + esc("Question " + labelNum + ": " + prompt) + '">';
for (var i = 0; i < options.length; i++) {
var opt = options[i];
var optVal = typeof opt === "object" ? (opt.value || opt.key || opt.label || String(i)) : String(opt);
var optTxt = typeof opt === "object" ? (opt.label || opt.text || optVal) : String(opt);
var checked = String(curVal || "") === optVal ? " checked" : "";
html +=
'<label class="cd-opt-label">' +
'<input type="radio" name="cd_q_' + primary + '" value="' + esc(optVal) + '" data-cd-q="' + primary + '" data-cd-type="radio"' + checked + ">" +
"<span>" + esc(optTxt) + "</span>" +
"</label>";
}
html += "</div>";
} else if (qType === "checkbox") {
var maxSel = qObj.max || qObj.limit || (Array.isArray(qObj.answer) ? qObj.answer.length : (nums.length > 1 ? nums.length : 2));
var selectedArr = Array.isArray(curVal) ? curVal : [];
html += '<div class="cd-muted" style="margin-bottom:6px;">Select up to <strong>' + maxSel + "</strong> (" + selectedArr.length + "/" + maxSel + " selected)</div>";
html += '<div class="cd-opts" role="group" aria-label="' + esc("Question " + labelNum + ": " + prompt) + '">';
for (var c = 0; c < options.length; c++) {
var cOpt = options[c];
var cVal = typeof cOpt === "object" ? (cOpt.value || cOpt.key || cOpt.label || String(c)) : String(cOpt);
var cTxt = typeof cOpt === "object" ? (cOpt.label || cOpt.text || cVal) : String(cOpt);
var isChecked = selectedArr.indexOf(cVal) !== -1;
var disabled = !isChecked && selectedArr.length >= maxSel ? " disabled" : "";
html +=
'<label class="cd-opt-label">' +
'<input type="checkbox" value="' + esc(cVal) + '" data-cd-q="' + primary + '" data-cd-type="checkbox" data-cd-max="' + maxSel + '"' + (isChecked ? " checked" : "") + disabled + ">" +
"<span>" + esc(cTxt) + "</span>" +
"</label>";
}
html += "</div>";
} else if (qType === "select") {
html += '<select class="cd-select" data-cd-q="' + primary + '" data-cd-type="select" aria-label="' + esc("Answer for question " + labelNum) + '">';
html += '<option value="">Choose an answer</option>';
for (var s = 0; s < options.length; s++) {
var sOpt = options[s];
var sVal = typeof sOpt === "object" ? (sOpt.value || sOpt.key || sOpt.label || String(s)) : String(sOpt);
var sTxt = typeof sOpt === "object" ? (sOpt.label || sOpt.text || sVal) : String(sOpt);
html += '<option value="' + esc(sVal) + '"' + (String(curVal || "") === sVal ? " selected" : "") + ">" + esc(sTxt) + "</option>";
}
html += "</select>";
} else {
html += '<input type="text" class="cd-input" data-cd-q="' + primary + '" data-cd-type="text" aria-label="' + esc("Answer for question " + labelNum) + '" placeholder="Type your answer" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + esc(curVal || "") + '">';
}
html += "</div>";
return html;
}
function renderPartQuestionsHtml(part, answersMap, flagsMap, qIndexMap) {
if (!part) return '<p class="cd-muted">There are no questions in this section.</p>';
var html = "";
if (Array.isArray(part.groups)) {
for (var g = 0; g < part.groups.length; g++) {
var grp = part.groups[g];
if (!grp) continue;
html += '<div class="cd-qgroup">';
if (grp.title || grp.heading) html += '<div class="cd-qgroup-head">' + esc(grp.title || grp.heading) + "</div>";
if (grp.instruction || grp.instructions || grp.prompt) {
html += '<div class="cd-qgroup-inst">' + esc(grp.instruction || grp.instructions || grp.prompt) + "</div>";
}
if (grp.outline && Array.isArray(grp.questions)) {
html += '<div class="cd-qitem">' + renderOutlineHtml(grp.outline, answersMap, grp._cdOutlineSlotNums) + "</div>";
} else if (grp.type === "outline" && !Array.isArray(grp.questions)) {
html += renderQuestionHtml(grp, grp, answersMap, flagsMap, qIndexMap);
} else {
var qs = grp.questions || grp.items || [];
for (var qi = 0; qi < qs.length; qi++) {
html += renderQuestionHtml(qs[qi], grp, answersMap, flagsMap, qIndexMap);
}
}
html += "</div>";
}
} else if (Array.isArray(part.questions)) {
html += '<div class="cd-qgroup">';
for (var q = 0; q < part.questions.length; q++) {
html += renderQuestionHtml(part.questions[q], null, answersMap, flagsMap, qIndexMap);
}
html += "</div>";
}
return html;
}
function renderTask1DataHtml(t1) {
if (!t1) return "";
function renderSingleDataBlock(obj) {
var out = "";
if (obj.title && obj !== t1) out += "<p style='font-weight:700;margin:10px 0 4px;'>" + esc(obj.title) + "</p>";
if (obj.unit) out += "<div class='cd-muted' style='margin-bottom:6px;'>Unit: " + esc(obj.unit) + "</div>";
var hdrs = obj.headers || obj.cols;
var tbl = obj.table || obj.rows || (obj.data && Array.isArray(obj.data) ? obj.data : null);
if (Array.isArray(tbl) && tbl.length) {
out += '<table class="cd-outline-table">';
if (Array.isArray(hdrs) && hdrs.length) {
out += "<thead><tr>" + hdrs.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") + "</tr></thead>";
}
out += "<tbody>";
for (var i = 0; i < tbl.length; i++) {
var row = tbl[i];
if (Array.isArray(row)) {
var tag = (!hdrs && i === 0) ? "th" : "td";
out += "<tr>" + row.map(function (c) { return "<" + tag + ">" + esc(c) + "</" + tag + ">"; }).join("") + "</tr>";
} else if (row && typeof row === "object") {
if (i === 0 && !hdrs) {
out += "<tr>" + Object.keys(row).map(function (k) { return "<th>" + esc(k) + "</th>"; }).join("") + "</tr>";
}
out += "<tr>" + Object.keys(row).map(function (k) { return "<td>" + esc(row[k]) + "</td>"; }).join("") + "</tr>";
} else {
out += "<tr><td>" + esc(row) + "</td></tr>";
}
}
out += "</tbody></table>";
}
if (Array.isArray(obj.steps) && obj.steps.length) {
out += '<ol style="line-height:1.65;padding-left:20px;">' + obj.steps.map(function (st) {
return "<li>" + esc(typeof st === "string" ? st : (st.label || st.text || JSON.stringify(st))) + "</li>";
}).join("") + "</ol>";
}
if (Array.isArray(obj.maps) && obj.maps.length) {
out += obj.maps.map(function (mp) {
var mTitle = mp.title || mp.year || mp.label || "Map";
var mItems = Array.isArray(mp.features || mp.items || mp.zones) ? (mp.features || mp.items || mp.zones) : [];
return "<div style='margin:8px 0;padding:8px 10px;border:1px solid var(--line);border-radius:8px;'><strong>" + esc(mTitle) + "</strong>" +
(mItems.length ? "<ul style='margin:4px 0 0;padding-left:18px;line-height:1.55;'>" + mItems.map(function (it) { return "<li>" + esc(typeof it === "string" ? it : (it.label || it.name || it.text || JSON.stringify(it))) + "</li>"; }).join("") + "</ul>" : "") +
"</div>";
}).join("");
}
return out;
}
var html = "";
var promptText = t1.prompt || t1.question || t1.q || t1.description || "";
if (promptText) html += "<p style='line-height:1.65;'>" + esc(promptText) + "</p>";
html += renderSingleDataBlock(t1);
if (Array.isArray(t1.charts) && t1.charts.length) {
for (var ci = 0; ci < t1.charts.length; ci++) {
html += renderSingleDataBlock(t1.charts[ci]);
}
}
var bullets = t1.bullets || t1.facts || t1.points || t1.notes;
if (Array.isArray(bullets) && bullets.length) {
html += '<ul style="line-height:1.6;padding-left:20px;">' + bullets.map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("") + "</ul>";
}
return html;
}
function getHeaderTitle() {
if (state.screen === "lobby") return "Full mock exam";
if (state.screen === "results") return "Your results";
var stageLabel = state.screen.charAt(0).toUpperCase() + state.screen.slice(1);
return stageLabel + (state.stages.length > 1 ? " (" + (state.stageIndex + 1) + " of " + state.stages.length + ")" : "");
}
function isDarkNow() {
if (state.contrast !== "default") return state.contrast === "dark";
var chosen = document.documentElement.getAttribute("data-theme");
if (chosen) return chosen === "dark";
return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
}
function renderTopbarHtml() {
var showFlag = state.screen === "listening" || state.screen === "reading";
var flagsMap = state.screen === "listening" ? state.listeningFlags : state.readingFlags;
var isFlagged = showFlag && !!flagsMap[state.activeQNum];
var sizes = [["sm", "A-", "Small text"], ["md", "A", "Normal text"], ["lg", "A+", "Large text"]];
return (
'<header class="cd-topbar">' +
'<div class="cd-topbar-left">' +
'<span class="cd-brand">Mock exam</span>' +
'<h2 class="cd-title" tabindex="-1">' + esc(getHeaderTitle()) + "</h2>" +
"</div>" +
(inExam() ? '<div class="cd-timer" role="timer" aria-live="off" aria-label="Time left">' + formatTime(state.secondsLeft) + "</div>" : "") +
'<div class="cd-topbar-right">' +
'<div class="cd-font-group" role="group" aria-label="Text size">' +
sizes.map(function (z) {
return '<button type="button" class="cd-btn' + (state.fontSize === z[0] ? " cd-btn-active" : "") + '" data-cd-font="' + z[0] + '" aria-label="' + z[2] + '" aria-pressed="' + (state.fontSize === z[0]) + '">' + z[1] + "</button>";
}).join("") +
"</div>" +
'<button type="button" class="cd-btn" data-cd-act="toggle-contrast">' + (isDarkNow() ? "Light mode" : "Dark mode") + "</button>" +
(showFlag ? '<button type="button" class="cd-btn cd-btn-flag' + (isFlagged ? " cd-flagged" : "") + '" data-cd-act="toggle-flag" aria-pressed="' + isFlagged + '">' + flagButtonText(isFlagged) + "</button>" : "") +
"</div>" +
'<button type="button" class="cd-btn cd-exit' + (inExam() ? " cd-btn-danger" : "") + '" data-cd-act="exit">' + (inExam() ? "Leave exam" : "Close") + "</button>" +
"</header>"
);
}
function flagButtonText(isFlagged) {
return "&#9873; " + (isFlagged ? "Unflag Q" : "Flag Q") + state.activeQNum;
}
function questionCount(test) {
return test ? extractQuestionsIndex(test).ordered.length : 0;
}
function findById(list, id) {
return list.find(function (t) { return String(t.id) === String(id); }) || list[0] || null;
}
function renderIntroHtml() {
var lTest = findById(getListeningTests(), state.selectedListeningId);
var rTest = findById(getReadingTests(), state.selectedReadingId);
var m = state.mode;
var items = [];
if (m === "full" || m === "listening") {
items.push("<li><strong>Listening: " + formatDuration(DUR.listening) + ", then " + formatDuration(DUR.review) + " to check your answers.</strong> " +
questionCount(lTest) + " questions. A computer voice on your device reads the recording. Press Play to hear it. The timer starts straight away.</li>");
}
if (m === "full" || m === "reading") {
items.push("<li><strong>Reading: " + formatDuration(DUR.reading) + ".</strong> " + getParts(rTest).length + " passages and " + questionCount(rTest) + " questions. You can select words in a passage to highlight them.</li>");
}
if (m === "full" || m === "writing") {
items.push("<li><strong>Writing: " + formatDuration(DUR.writing) + " for two tasks.</strong> Try to spend 20 minutes on Task 1 and 40 minutes on Task 2.</li>");
}
return '<div class="cd-card cd-intro">' +
"<h3>What will happen</h3>" +
"<p>You practise on screen, like the computer test. Speaking is not included.</p>" +
"<ul>" + items.join("") + "</ul>" +
"<p><strong>Total time: " + formatDuration(modeDuration(m)) + ".</strong> You cannot pause the timer. When time ends, the exam moves on by itself.</p>" +
"<p><strong>You can leave at any time.</strong> " +
(m === "full" || m === "writing" ? "Your writing is saved on this device and comes back if you choose the same question again. " : "") +
"Your answers to questions, your flags and your time are not saved if you leave or reload the page.</p>" +
'<p class="cd-muted">Your score is an estimate from practice material, not an official IELTS score. This app is not connected with IELTS.</p>' +
"</div>";
}
function renderLobbyHtml() {
if (state.loadingData) {
return '<div class="cd-scroll"><div class="cd-lobby"><div class="cd-card" role="status"><h3>Loading tests…</h3><p class="cd-muted">This can take a few seconds.</p></div></div></div>';
}
var lTests = getListeningTests();
var rTests = getReadingTests();
var t1List = collectWritingPrompts(1);
var t2List = collectWritingPrompts(2);
if (!state.selectedListeningId && lTests.length) state.selectedListeningId = String(lTests[0].id || 0);
if (!state.selectedReadingId && rTests.length) state.selectedReadingId = String(rTests[0].id || 0);
var modes = [
{ id: "full", title: "Full exam", desc: "Listening, Reading and Writing" },
{ id: "listening", title: "Listening only", desc: "" },
{ id: "reading", title: "Reading only", desc: "" },
{ id: "writing", title: "Writing only", desc: "" }
];
var history = loadJson(HISTORY_KEY, []);
var html = '<div class="cd-scroll"><div class="cd-lobby">';
var blocked = !!state.dataLoadError && state.mode !== "writing";
if (state.dataLoadError) {
html += '<div class="cd-card" role="alert"><h3>The tests did not load</h3><p class="cd-muted">' + esc(state.dataLoadError) + '</p><button type="button" class="cd-btn" data-cd-act="retry-data">Try again</button></div>';
}
if (!blocked) html += renderIntroHtml();
html +=
'<div class="cd-card">' +
"<h3>Choose what to practise</h3>" +
'<div class="cd-mode-grid">' +
modes.map(function (m) {
return '<button type="button" class="cd-mode-opt' + (state.mode === m.id ? " cd-selected" : "") + '" data-cd-mode="' + m.id + '" aria-pressed="' + (state.mode === m.id) + '"><strong>' + esc(m.title) + "</strong><span>" + esc((m.desc ? m.desc + ". " : "") + formatDuration(modeDuration(m.id))) + "</span></button>";
}).join("") +
"</div>" +
"</div>";
html += '<div class="cd-card"><div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;"><h3 style="margin:0;">Choose your test</h3><button type="button" class="cd-btn" data-cd-act="randomize">Pick for me</button></div>';
html += '<div class="cd-form-grid">';
function testSelect(id, pick, label, tests, selected) {
var out = '<div class="cd-field"><label for="' + id + '">' + label + '</label><select id="' + id + '" class="cd-select" data-cd-pick="' + pick + '">';
if (!tests.length) out += '<option value="">No tests loaded</option>';
tests.forEach(function (t, idx) {
var tid = String(t.id != null ? t.id : idx);
out += '<option value="' + esc(tid) + '"' + (tid === String(selected) ? " selected" : "") + ">" + esc(t.title || t.name || ("Test " + (idx + 1))) + "</option>";
});
return out + "</select></div>";
}
function promptSelect(id, pick, label, prompts, selected) {
var out = '<div class="cd-field"><label for="' + id + '">' + label + '</label><select id="' + id + '" class="cd-select" data-cd-pick="' + pick + '">';
prompts.forEach(function (p, idx) {
var name = p.title || p.topic || (p.prompt || p.question || "").slice(0, 68) || ("Question " + (idx + 1));
out += '<option value="' + idx + '"' + (idx === Number(selected) ? " selected" : "") + ">" + esc(name) + "</option>";
});
return out + "</select></div>";
}
if (state.mode === "full" || state.mode === "listening") html += testSelect("cdSelL", "listening", "Listening test", lTests, state.selectedListeningId);
if (state.mode === "full" || state.mode === "reading") html += testSelect("cdSelR", "reading", "Reading test", rTests, state.selectedReadingId);
if (state.mode === "full" || state.mode === "writing") {
html += promptSelect("cdSelT1", "task1", "Writing Task 1 question", t1List, state.selectedTask1Idx);
html += promptSelect("cdSelT2", "task2", "Writing Task 2 question", t2List, state.selectedTask2Idx);
}
html += "</div>";
var startLabel = state.mode === "full" ? "Start the exam now" : "Start " + state.mode.charAt(0).toUpperCase() + state.mode.slice(1) + " now";
html +=
'<div style="margin-top:16px;display:flex;justify-content:flex-end;">' +
'<button type="button" class="cd-btn cd-btn-primary" style="padding:10px 22px;font-size:15px;" data-cd-act="start"' + (blocked ? " disabled" : "") + ">" + startLabel + "</button>" +
"</div></div>";
if (Array.isArray(history) && history.length) {
var names = { full: "Full exam", listening: "Listening only", reading: "Reading only", writing: "Writing only" };
html += '<div class="cd-card"><h3>Your recent mock exams</h3><ul class="cd-history">';
history.slice(0, 6).forEach(function (h) {
var bits = [];
if (h.listening) bits.push("Listening " + h.listening.band.toFixed(1));
if (h.reading) bits.push("Reading " + h.reading.band.toFixed(1));
if (h.writing && h.writing.band) bits.push("Writing " + Number(h.writing.band).toFixed(1));
if (h.speaking) bits.push("Speaking " + Number(h.speaking).toFixed(1));
html += "<li><strong>Estimated band " + (h.overall ? Number(h.overall).toFixed(1) : "—") + "</strong> · " +
esc(names[h.mode] || names.full) + " · " + esc(h.date ? new Date(h.date).toLocaleDateString() : "—") +
'<div class="cd-muted">' + esc(bits.join(", ")) + "</div></li>";
});
html += "</ul></div>";
}
html += "</div></div>";
return html;
}
function renderListeningHtml() {
var parts = getParts(state.listeningTest);
var part = parts[state.activePartIdx] || parts[0];
var qIndex = extractQuestionsIndex(state.listeningTest);
var script = getPartScriptText(part);
var html = '<div class="cd-tabs">';
parts.forEach(function (p, idx) {
html += '<button type="button" class="cd-tab' + (idx === state.activePartIdx ? " cd-tab-active" : "") + '" data-cd-part="' + idx + '" aria-pressed="' + (idx === state.activePartIdx) + '">Section ' + (idx + 1) + "</button>";
});
html += '<button type="button" class="cd-btn cd-btn-primary" style="margin-left:auto;" data-cd-act="next-stage">' +
(state.listeningReviewPhase ? "Finish Listening" : "Check my answers") +
"</button></div>";
html +=
'<div class="cd-audio-bar">' +
'<button type="button" class="cd-btn cd-btn-primary" data-cd-audio="play">Play</button>' +
'<button type="button" class="cd-btn" data-cd-audio="pause">Pause</button>' +
'<button type="button" class="cd-btn" data-cd-audio="restart">Restart</button>' +
'<select class="cd-select" style="width:auto;padding:5px 8px;" data-cd-audio="rate" aria-label="Playback speed">' +
[0.85, 0.95, 1.0, 1.1, 1.2].map(function (r) {
return '<option value="' + r + '"' + (Math.abs(state.ttsRate - r) < 0.02 ? " selected" : "") + ">" + r + "x</option>";
}).join("") +
"</select>" +
'<button type="button" class="cd-btn' + (state.showTranscript ? " cd-btn-active" : "") + '" data-cd-audio="transcript">' + (state.showTranscript ? "Hide text" : "Show text") + "</button>" +
'<span class="cd-audio-status">Press Play to hear this section.</span>' +
"</div>";
html += '<div class="cd-scroll">';
if (state.listeningReviewPhase) {
html += '<div class="cd-card" style="margin-bottom:12px;border-color:var(--warn,#d97706);"><strong>Check your answers.</strong> You have 2 minutes. Look at spelling, word limits and flagged questions.</div>';
}
if (state.showTranscript) {
html += '<div class="cd-transcript-box"><strong>Recording text:</strong><br>' + esc(script || "There is no text for this section.") + "</div>";
}
if (part && part.title) html += '<h3 style="margin:0 0 10px;">' + esc(part.title) + "</h3>";
html += renderPartQuestionsHtml(part, state.listeningAnswers, state.listeningFlags, qIndex.map);
html += "</div>";
html += renderNavigatorHtml(qIndex.ordered, state.listeningAnswers, state.listeningFlags);
return html;
}
function renderReadingHtml() {
var parts = getParts(state.readingTest);
var part = parts[state.activePartIdx] || parts[0];
var qIndex = extractQuestionsIndex(state.readingTest);
var passageTitle = (part && (part.title || part.heading)) || ("Passage " + (state.activePartIdx + 1));
var passageKey = ((state.readingTest && state.readingTest.id) || "r") + "_p" + state.activePartIdx;
var passageBody = "";
if (part) {
var rawP = part.paragraphs || part.passage || part.text || part.content || "";
if (Array.isArray(rawP)) {
passageBody = rawP.map(function (para) {
if (para && typeof para === "object") {
var lbl = para.label ? "<strong>" + esc(para.label) + "</strong> " : "";
return "<p>" + lbl + esc(para.text || para.content || "") + "</p>";
}
return "<p>" + esc(para) + "</p>";
}).join("");
} else if (typeof rawP === "string") {
passageBody = rawP.split(/\n\s*\n/).map(function (para) {
return "<p>" + esc(para).replace(/\n/g, "<br>") + "</p>";
}).join("");
}
}
var html = '<div class="cd-tabs">';
parts.forEach(function (p, idx) {
html += '<button type="button" class="cd-tab' + (idx === state.activePartIdx ? " cd-tab-active" : "") + '" data-cd-part="' + idx + '" aria-pressed="' + (idx === state.activePartIdx) + '">Passage ' + (idx + 1) + "</button>";
});
html += '<button type="button" class="cd-btn cd-btn-primary" style="margin-left:auto;" data-cd-act="next-stage">' +
(state.stageIndex + 1 < state.stages.length ? "Finish Reading" : "Submit answers") +
"</button></div>";
html +=
'<div class="cd-split">' +
'<section class="cd-pane cd-pane-left" aria-label="Reading passage" tabindex="0">' +
'<article class="passage cd-passage-text" data-passage-id="' + esc(passageKey) + '" data-passage-title="' + esc(passageTitle) + '">' +
'<h2 class="cd-passage-title">' + esc(passageTitle) + "</h2>" +
(passageBody || '<p class="cd-muted">There is no passage text.</p>') +
"</article>" +
"</section>" +
'<section class="cd-pane cd-pane-right" aria-label="Reading questions">' +
renderPartQuestionsHtml(part, state.readingAnswers, state.readingFlags, qIndex.map) +
"</section>" +
"</div>";
html += renderNavigatorHtml(qIndex.ordered, state.readingAnswers, state.readingFlags);
return html;
}
function renderWritingHtml() {
var isT1 = state.writingTaskTab === 1;
var text = isT1 ? state.writingText1 : state.writingText2;
var wc = countWords(text);
var target = isT1 ? 150 : 250;
var wcClass = wc >= target ? "cd-word-ok" : "cd-word-warn";
var t1Count = countWords(state.writingText1);
var t2Count = countWords(state.writingText2);
var html =
'<div class="cd-tabs">' +
'<button type="button" class="cd-tab' + (isT1 ? " cd-tab-active" : "") + '" data-cd-wtab="1" aria-pressed="' + isT1 + '">Task 1 (' + t1Count + "/150)</button>" +
'<button type="button" class="cd-tab' + (!isT1 ? " cd-tab-active" : "") + '" data-cd-wtab="2" aria-pressed="' + !isT1 + '">Task 2 (' + t2Count + "/250)</button>" +
'<button type="button" class="cd-btn cd-btn-primary" style="margin-left:auto;" data-cd-act="next-stage">Submit writing</button>' +
"</div>";
html += '<div class="cd-writing-wrap">';
html += '<section class="cd-pane cd-pane-left" aria-label="Writing question" tabindex="0">';
if (isT1) {
html += "<h3>Writing Task 1 — " + esc((state.task1Prompt && (state.task1Prompt.title || state.task1Prompt.topic)) || "Report") + "</h3>";
html += renderTask1DataHtml(state.task1Prompt);
html += '<p class="cd-muted">Write at least <strong>150 words</strong>. Both tasks share one timer. Try to spend 20 minutes here.</p>';
} else {
html += "<h3>Writing Task 2 — " + esc((state.task2Prompt && (state.task2Prompt.title || state.task2Prompt.topic)) || "Essay") + "</h3>";
html += '<p style="line-height:1.7;">' + esc((state.task2Prompt && (state.task2Prompt.prompt || state.task2Prompt.question || state.task2Prompt.q)) || "") + "</p>";
html += '<p class="cd-muted">Write at least <strong>250 words</strong>. Task 2 counts twice as much as Task 1. Try to spend 40 minutes here.</p>';
}
html += "</section>";
html +=
'<section class="cd-pane cd-pane-right">' +
'<div class="cd-writing-editor">' +
'<div class="cd-wordbar">' +
'<span>Words: <span class="' + wcClass + '" id="cdWordCount">' + wc + "</span> (at least " + target + ")</span>" +
'<span class="cd-muted" id="cdDraftStatus">' + (state.draftSavedAt ? "Saved on this device" : "Saves as you type") + "</span>" +
"</div>" +
'<textarea id="cdWritingArea" class="cd-textarea" spellcheck="false" aria-label="Your answer for Task ' + (isT1 ? 1 : 2) + '" placeholder="Write your ' + (isT1 ? "Task 1 report" : "Task 2 essay") + ' here">' + esc(text) + "</textarea>" +
"</div>" +
"</section>";
html += "</div>";
return html;
}
function renderNavigatorHtml(orderedQs, answersMap, flagsMap) {
var total = orderedQs.length || 40;
var nums = orderedQs.length ? orderedQs.map(function (q) { return q.num; }) : [];
if (!nums.length) {
for (var i = 1; i <= total; i++) nums.push(i);
}
var html = '<nav class="cd-navbar" aria-label="Question list">';
html += '<div class="cd-nav-tiles' + (state.navOpen ? " cd-nav-open" : "") + '">';
for (var j = 0; j < nums.length; j++) {
var n = nums[j];
var qMeta = orderedQs[j];
var lookupKey = (qMeta && qMeta.primaryNum) || n;
var val = answersMap[lookupKey];
var answered = Array.isArray(val) ? val.length > 0 : String(val || "").trim().length > 0;
var isCurrent = state.activeQNum === n;
var isFlagged = !!flagsMap[lookupKey] || !!flagsMap[n];
var cls = "cd-tile" + (answered ? " cd-answered" : "") + (isCurrent ? " cd-current" : "") + (isFlagged ? " cd-flagged" : "");
html += '<button type="button" class="' + cls + '" data-cd-jump="' + n + '" aria-label="' + tileLabel(n, answered, isFlagged) + '"' + (isCurrent ? ' aria-current="true"' : "") + '>' + n + "</button>";
}
html += "</div>";
html +=
'<button type="button" class="cd-btn" data-cd-step="-1">Back</button>' +
'<button type="button" class="cd-btn cd-nav-toggle" data-cd-act="toggle-nav" aria-expanded="' + state.navOpen + '">' + navToggleText(nums.length) + "</button>" +
'<button type="button" class="cd-btn" data-cd-step="1">Next</button>' +
"</nav>";
return html;
}
function tileLabel(n, answered, flagged) {
return "Question " + n + (answered ? ", answered" : ", not answered") + (flagged ? ", flagged" : "");
}
function navToggleText(total) {
return state.navOpen ? "Hide questions" : "Q" + state.activeQNum + " of " + total + " · Show all";
}
function untestedText(res) {
var missing = [];
if (!res.listening) missing.push("Listening");
if (!res.reading) missing.push("Reading");
if (!res.writing && state.overrideWriting == null) missing.push("Writing");
if (state.overrideSpeaking == null) missing.push("Speaking");
if (!missing.length) return "";
var last = missing.pop();
return "It does not count " + (missing.length ? missing.join(", ") + " or " : "") + last + ". A real IELTS band uses all four skills.";
}
function renderResultsHtml() {
var res = state.result;
if (!res) return "";
var overall = computeOverallBand(res);
var wVal = state.overrideWriting != null ? Number(state.overrideWriting).toFixed(1) : "";
var html = '<div class="cd-scroll"><div class="cd-results">';
html +=
'<div class="cd-band-hero">' +
'<div style="max-width:640px;">' +
'<div class="cd-muted" style="font-weight:700;text-transform:uppercase;letter-spacing:.05em;">Estimated band</div>' +
'<div class="cd-overall-num" id="cdOverallBand">' + overall.toFixed(1) + "</div>" +
'<p style="margin:6px 0 0;">This is an estimate from practice material, not an official IELTS score.</p>' +
'<p class="cd-muted" id="cdUntested" style="margin:6px 0 0;">' + esc(untestedText(res)) + "</p>" +
'<p class="cd-muted" style="margin:6px 0 0;">Saved on this device.' + (res.listening || res.reading ? " Your wrong answers are in Progress, under Your weak points." : "") + "</p>" +
"</div>" +
'<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
'<button type="button" class="cd-btn" data-cd-act="back-lobby">Take another mock</button>' +
'<button type="button" class="cd-btn cd-btn-primary" data-cd-act="close-now">Close results</button>' +
"</div>" +
"</div>";
html += '<div class="cd-scores-grid">';
if (res.listening) {
html += '<div class="cd-score-box"><div class="cd-muted">Listening</div><div class="cd-band-val">' + res.listening.band.toFixed(1) + '</div><div class="cd-muted">' + res.listening.raw + " / " + res.listening.total + " correct</div></div>";
}
if (res.reading) {
html += '<div class="cd-score-box"><div class="cd-muted">Reading</div><div class="cd-band-val">' + res.reading.band.toFixed(1) + '</div><div class="cd-muted">' + res.reading.raw + " / " + res.reading.total + " correct</div></div>";
}
html +=
'<div class="cd-score-box">' +
'<div class="cd-muted">Writing ' + (res.writing ? "(rough estimate: " + res.writing.band.toFixed(1) + ")" : "(not tested)") + "</div>" +
'<div style="display:flex;align-items:center;gap:8px;margin-top:4px;">' +
'<input type="number" class="cd-input" style="width:90px;font-weight:800;" min="0" max="9" step="0.5" value="' + wVal + '" placeholder="Band" data-cd-override="writing" aria-label="Your Writing band, 0 to 9">' +
"</div>" +
(res.writing ? '<div class="cd-muted" style="margin-top:4px;">Task 1: ' + res.writing.task1.words + " words. Task 2: " + res.writing.task2.words + " words. The estimate looks at length, paragraphs and vocabulary. It cannot judge your ideas or grammar.</div>" : "") +
"</div>";
html +=
'<div class="cd-score-box">' +
'<div class="cd-muted">Speaking (not tested)</div>' +
'<div style="display:flex;align-items:center;gap:8px;margin-top:4px;">' +
'<input type="number" class="cd-input" style="width:90px;font-weight:800;" min="0" max="9" step="0.5" value="' + (state.overrideSpeaking != null ? Number(state.overrideSpeaking).toFixed(1) : "") + '" placeholder="Band" data-cd-override="speaking" aria-label="Your Speaking band, 0 to 9">' +
"</div>" +
'<div class="cd-muted" style="margin-top:4px;">If you know your Speaking band, add it here. The estimated band updates.</div>' +
"</div>";
html += "</div>";
if (res.listening || res.reading) {
html += '<div class="cd-card">';
html += '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px;">';
html += '<div style="display:flex;gap:6px;">';
if (res.listening) html += '<button type="button" class="cd-tab' + (state.reviewTab === "listening" ? " cd-tab-active" : "") + '" data-cd-revtab="listening" aria-pressed="' + (state.reviewTab === "listening") + '">Listening answers (' + res.listening.raw + "/" + res.listening.total + ")</button>";
if (res.reading) html += '<button type="button" class="cd-tab' + (state.reviewTab === "reading" ? " cd-tab-active" : "") + '" data-cd-revtab="reading" aria-pressed="' + (state.reviewTab === "reading") + '">Reading answers (' + res.reading.raw + "/" + res.reading.total + ")</button>";
html += "</div>";
html += '<div style="display:flex;gap:6px;">' +
["all", "wrong", "flagged"].map(function (f) {
return '<button type="button" class="cd-btn' + (state.reviewFilter === f ? " cd-btn-active" : "") + '" data-cd-revfilter="' + f + '" aria-pressed="' + (state.reviewFilter === f) + '">' + f.charAt(0).toUpperCase() + f.slice(1) + "</button>";
}).join("") +
"</div></div>";
var activeGraded = state.reviewTab === "listening" ? res.listening : res.reading;
if (activeGraded) {
var rows = activeGraded.items.filter(function (it) {
if (state.reviewFilter === "wrong") return !it.correct;
if (state.reviewFilter === "flagged") return it.flagged;
return true;
});
if (!rows.length) {
html += '<p class="cd-muted">No questions here.</p>';
} else {
html += '<table class="cd-rev-table"><thead><tr><th>Question</th><th>Your answer</th><th>Correct answer</th><th>Result</th><th>Why</th></tr></thead><tbody>';
rows.forEach(function (it) {
html +=
"<tr>" +
'<td data-label="Question"><strong>Q' + it.num + "</strong>" + (it.flagged ? " &#9873;" : "") + "</td>" +
'<td data-label="Your answer">' + esc(it.userAnswer || "—") + "</td>" +
'<td data-label="Correct answer"><strong>' + esc(it.correctAnswer || "—") + "</strong></td>" +
'<td data-label="Result">' + (it.correct ? '<span class="cd-pill-ok">Correct</span>' : '<span class="cd-pill-bad">Wrong</span>') + "</td>" +
'<td class="cd-muted" data-label="Why">' + esc(it.explain || it.qType || "") + "</td>" +
"</tr>";
});
html += "</tbody></table>";
}
}
html += "</div>";
}
html += "</div></div>";
return html;
}
function removeModal(kind) {
var root = document.getElementById(OVERLAY_ID);
var modal = root && root.querySelector(".cd-modal-backdrop");
if (!modal || (kind && modal.getAttribute("data-kind") !== kind)) return;
var back = modal.cdReturn;
modal.remove();
setBackgroundInert(false);
if (back && back.isConnected) back.focus();
}
function setBackgroundInert(on) {
var root = document.getElementById(OVERLAY_ID);
if (!root) return;
root.querySelectorAll(":scope > header, :scope > main").forEach(function (el) { el.inert = on; });
}
function showConfirm(opts) {
var root = document.getElementById(OVERLAY_ID);
if (!root || root.querySelector(".cd-modal-backdrop")) return;
var backdrop = document.createElement("div");
backdrop.className = "cd-modal-backdrop";
backdrop.setAttribute("data-kind", opts.kind);
backdrop.cdReturn = document.activeElement;
backdrop.innerHTML =
'<div class="cd-modal" role="alertdialog" aria-modal="true" aria-labelledby="cdModalTitle" aria-describedby="cdModalText">' +
'<h3 id="cdModalTitle">' + esc(opts.title) + "</h3>" +
'<p id="cdModalText" class="cd-muted">' + esc(opts.text) + "</p>" +
'<div class="cd-modal-actions">' +
'<button type="button" class="cd-btn" data-cd-modal="cancel">' + esc(opts.cancel) + "</button>" +
'<button type="button" class="cd-btn ' + (opts.kind === "leave" ? "cd-btn-danger" : "cd-btn-primary") + '" data-cd-modal="confirm">' + esc(opts.ok) + "</button>" +
"</div>" +
"</div>";
backdrop.addEventListener("click", function (e) {
var act = e.target && e.target.getAttribute("data-cd-modal");
if (act === "cancel" || e.target === backdrop) {
removeModal();
} else if (act === "confirm") {
removeModal();
opts.onOk();
}
});
root.appendChild(backdrop);
setBackgroundInert(true);
backdrop.querySelector('[data-cd-modal="cancel"]').focus();
}
function requestClose() {
if (!inExam()) {
closeOverlay();
return;
}
showConfirm({
kind: "leave",
title: "Leave the mock exam?",
text: "Your writing is saved on this device. Your answers to questions, your flags and your time will be lost. The timer is still running.",
cancel: "Stay in exam",
ok: "Leave exam",
onOk: closeOverlay
});
}
function emptyCountText() {
var test = state.screen === "listening" ? state.listeningTest : state.readingTest;
var answers = state.screen === "listening" ? state.listeningAnswers : state.readingAnswers;
var empty = extractQuestionsIndex(test).ordered.filter(function (q) {
var v = answers[q.primaryNum || q.num];
return Array.isArray(v) ? !v.length : !String(v || "").trim();
}).length;
return empty ? " Questions with no answer: " + empty + "." : "";
}
function requestNextStage() {
var opts = { kind: "finish", cancel: "Keep working", onOk: advanceStage };
if (state.screen === "listening" && !state.listeningReviewPhase) {
opts.title = "Stop listening and check your answers?";
opts.text = "The recording will stop. You will have 2 minutes to check your answers." + emptyCountText();
opts.ok = "Start checking";
} else if (state.screen === "writing") {
opts.title = "Submit your writing?";
opts.text = "You cannot change it after this. Task 1: " + countWords(state.writingText1) + " words. Task 2: " + countWords(state.writingText2) + " words.";
opts.ok = "Submit writing";
} else {
var name = state.screen === "listening" ? "Listening" : "Reading";
opts.title = "Finish " + name + "?";
opts.text = "You cannot come back to " + name + "." + emptyCountText();
opts.ok = "Finish " + name;
}
showConfirm(opts);
}
function focusKey(el) {
if (!el || !el.attributes) return "";
if (el.id) return "#" + el.id;
var sel = "";
for (var i = 0; i < el.attributes.length; i++) {
var a = el.attributes[i];
if (a.name.indexOf("data-cd-") === 0 || (el.type === "radio" && a.name === "value") || (el.type === "checkbox" && a.name === "value")) {
sel += "[" + a.name + '="' + String(a.value).replace(/["\\]/g, "\\$&") + '"]';
}
}
return sel;
}
function onOverlayKey(e) {
var root = document.getElementById(OVERLAY_ID);
if (!root) return;
var popover = document.querySelector(".hl-popover");
if (e.key === "Escape") {
if (popover) return;
e.preventDefault();
if (root.querySelector(".cd-modal-backdrop")) removeModal();
else requestClose();
return;
}
if (e.key !== "Tab") return;
var scope = root.querySelector(".cd-modal-backdrop") || root;
var nodes = Array.prototype.slice.call(scope.querySelectorAll('button, input, select, textarea, a[href], [tabindex="0"]'));
if (popover) nodes = nodes.concat(Array.prototype.slice.call(popover.querySelectorAll("button, textarea")));
nodes = nodes.filter(function (n) { return !n.disabled && n.getClientRects().length; });
if (!nodes.length) return;
var at = nodes.indexOf(document.activeElement);
var next = e.shiftKey ? (at <= 0 ? nodes.length - 1 : at - 1) : (at === -1 || at === nodes.length - 1 ? 0 : at + 1);
e.preventDefault();
nodes[next].focus();
}
function onBeforeUnload(e) {
flushDraft();
if (state.open && inExam()) {
e.preventDefault();
e.returnValue = "";
}
}
function renderOverlay() {
var root = document.getElementById(OVERLAY_ID);
if (!root) {
root = document.createElement("div");
root.id = OVERLAY_ID;
root.setAttribute("role", "dialog");
root.setAttribute("aria-modal", "true");
root.setAttribute("aria-label", "Full mock exam");
var live = document.createElement("div");
live.className = "cd-live cd-sr";
live.setAttribute("role", "status");
root.appendChild(live);
document.body.appendChild(root);
}
root.setAttribute("data-font", state.fontSize);
root.setAttribute("data-contrast", state.contrast);
var bodyHtml = "";
if (state.screen === "lobby") bodyHtml = renderLobbyHtml();
else if (state.screen === "listening") bodyHtml = renderListeningHtml();
else if (state.screen === "reading") bodyHtml = renderReadingHtml();
else if (state.screen === "writing") bodyHtml = renderWritingHtml();
else if (state.screen === "results") bodyHtml = renderResultsHtml();
// Keep focus and scroll position when the same view is drawn again.
var view = [state.screen, state.activePartIdx, state.writingTaskTab].join("|");
var active = document.activeElement;
var hadFocus = root.contains(active);
var key = hadFocus && !active.closest(".cd-modal-backdrop") ? focusKey(active) : "";
var scrolls = view === state.renderedView
? Array.prototype.map.call(root.querySelectorAll(".cd-scroll,.cd-pane"), function (el) { return el.scrollTop; })
: [];
Array.prototype.slice.call(root.querySelectorAll(":scope > header, :scope > main")).forEach(function (el) { el.remove(); });
var holder = document.createElement("div");
holder.innerHTML = renderTopbarHtml() + '<main class="cd-body">' + bodyHtml + "</main>";
var anchor = root.firstChild;
while (holder.firstChild) root.insertBefore(holder.firstChild, anchor);
root.querySelectorAll(".cd-scroll,.cd-pane").forEach(function (el, i) { if (scrolls[i]) el.scrollTop = scrolls[i]; });
bindOverlayEvents(root);
updateTimerDisplay();
if (state.screen === "listening") updateAudioStatusUi();
var modal = root.querySelector(".cd-modal-backdrop");
if (modal) {
setBackgroundInert(true);
} else {
var target = key && state.screen === state.renderedScreen ? root.querySelector(key) : null;
if (!target || target.disabled) {
target = state.screen !== state.renderedScreen || hadFocus ? root.querySelector(".cd-title") : null;
}
if (target) target.focus({ preventScroll: true });
}
state.renderedView = view;
state.renderedScreen = state.screen;
if (state.screen === "reading" && window.CDHighlighter && typeof window.CDHighlighter.refresh === "function") {
setTimeout(function () { window.CDHighlighter.refresh(); }, 30);
}
}
function jumpToQuestion(qNum) {
var test = state.screen === "listening" ? state.listeningTest : state.readingTest;
if (!test) return;
var index = extractQuestionsIndex(test);
var meta = index.map[qNum];
state.activeQNum = qNum;
state.navOpen = false;
if (meta && meta.partIdx !== state.activePartIdx) {
if (state.screen === "listening") stopTts();
state.activePartIdx = meta.partIdx;
renderOverlay();
} else {
updateNavAndFlagUi();
}
setTimeout(function () {
var overlay = document.getElementById(OVERLAY_ID);
if (!overlay) return;
var target = overlay.querySelector('[data-cd-q="' + qNum + '"]') ||
overlay.querySelector('[data-cd-qbox="' + ((meta && meta.primaryNum) || qNum) + '"]');
if (target) {
target.scrollIntoView({ behavior: "smooth", block: "center" });
if (target.tagName === "INPUT" || target.tagName === "SELECT") {
target.focus();
}
}
}, 30);
}
function updateNavAndFlagUi() {
var overlay = document.getElementById(OVERLAY_ID);
if (!overlay) return;
var test = state.screen === "listening" ? state.listeningTest : state.readingTest;
var answersMap = state.screen === "listening" ? state.listeningAnswers : state.readingAnswers;
var flagsMap = state.screen === "listening" ? state.listeningFlags : state.readingFlags;
var qIndex = extractQuestionsIndex(test);
overlay.querySelectorAll(".cd-tile").forEach(function (tile) {
var n = Number(tile.getAttribute("data-cd-jump"));
var meta = qIndex.map[n];
var key = (meta && meta.primaryNum) || n;
var val = answersMap[key];
var answered = Array.isArray(val) ? val.length > 0 : String(val || "").trim().length > 0;
var flagged = !!flagsMap[key] || !!flagsMap[n];
tile.classList.toggle("cd-answered", answered);
tile.classList.toggle("cd-current", state.activeQNum === n);
tile.classList.toggle("cd-flagged", flagged);
tile.setAttribute("aria-label", tileLabel(n, answered, flagged));
if (state.activeQNum === n) tile.setAttribute("aria-current", "true");
else tile.removeAttribute("aria-current");
});
var grid = overlay.querySelector(".cd-nav-tiles");
if (grid) grid.classList.toggle("cd-nav-open", state.navOpen);
var toggle = overlay.querySelector('[data-cd-act="toggle-nav"]');
if (toggle) {
toggle.textContent = navToggleText(qIndex.ordered.length);
toggle.setAttribute("aria-expanded", String(state.navOpen));
}
overlay.querySelectorAll(".cd-qitem[data-cd-qbox]").forEach(function (box) {
var bn = Number(box.getAttribute("data-cd-qbox"));
var meta = qIndex.map[state.activeQNum];
var activePrimary = (meta && meta.primaryNum) || state.activeQNum;
box.classList.toggle("cd-q-active", bn === activePrimary);
});
var topFlag = overlay.querySelector('[data-cd-act="toggle-flag"]');
if (topFlag) {
var f = !!flagsMap[state.activeQNum];
topFlag.classList.toggle("cd-flagged", f);
topFlag.setAttribute("aria-pressed", String(f));
topFlag.innerHTML = flagButtonText(f);
}
}
function bindOverlayEvents(root) {
if (root.getAttribute("data-events-bound") === "true") return;
root.setAttribute("data-events-bound", "true");
root.addEventListener("click", function (e) {
var btn = e.target.closest("button");
if (!btn) return;
var font = btn.getAttribute("data-cd-font");
if (font) {
state.fontSize = font;
root.setAttribute("data-font", font);
root.querySelectorAll("[data-cd-font]").forEach(function (b) {
var on = b.getAttribute("data-cd-font") === font;
b.classList.toggle("cd-btn-active", on);
b.setAttribute("aria-pressed", String(on));
});
return;
}
var act = btn.getAttribute("data-cd-act");
if (act === "toggle-contrast") {
state.contrast = isDarkNow() ? "light" : "dark";
root.setAttribute("data-contrast", state.contrast);
btn.textContent = isDarkNow() ? "Light mode" : "Dark mode";
return;
}
if (act === "toggle-flag") {
var fm = state.screen === "listening" ? state.listeningFlags : state.readingFlags;
fm[state.activeQNum] = !fm[state.activeQNum];
renderOverlay();
return;
}
if (act === "exit") { requestClose(); return; }
if (act === "toggle-nav") { state.navOpen = !state.navOpen; updateNavAndFlagUi(); return; }
if (act === "close-now") { closeOverlay(); return; }
if (act === "back-lobby") { state.screen = "lobby"; renderOverlay(); return; }
if (act === "retry-data") {
var retry = ensureTestsLoaded();
renderOverlay();
retry.then(function () { state.dataLoadError = ""; if (state.open && state.screen === "lobby") renderOverlay(); }, function () { if (state.open && state.screen === "lobby") renderOverlay(); });
return;
}
if (act === "start") { startExam(); return; }
if (act === "next-stage") { requestNextStage(); return; }
if (act === "randomize") {
var lTests = getListeningTests();
var rTests = getReadingTests();
var t1List = collectWritingPrompts(1);
var t2List = collectWritingPrompts(2);
if (lTests.length) state.selectedListeningId = String(lTests[Math.floor(Math.random() * lTests.length)].id || 0);
if (rTests.length) state.selectedReadingId = String(rTests[Math.floor(Math.random() * rTests.length)].id || 0);
if (t1List.length) state.selectedTask1Idx = Math.floor(Math.random() * t1List.length);
if (t2List.length) state.selectedTask2Idx = Math.floor(Math.random() * t2List.length);
renderOverlay();
return;
}
var mode = btn.getAttribute("data-cd-mode");
if (mode) { state.mode = mode; renderOverlay(); return; }
var partIdx = btn.getAttribute("data-cd-part");
if (partIdx != null) {
if (state.screen === "listening") stopTts();
state.activePartIdx = Number(partIdx);
renderOverlay();
return;
}
var wtab = btn.getAttribute("data-cd-wtab");
if (wtab) { flushDraft(); state.writingTaskTab = Number(wtab); renderOverlay(); return; }
var audioAct = btn.getAttribute("data-cd-audio");
if (audioAct === "play") { playSectionAudio(false); return; }
if (audioAct === "pause") { pauseSectionAudio(); return; }
if (audioAct === "restart") { playSectionAudio(true); return; }
if (audioAct === "transcript") { state.showTranscript = !state.showTranscript; renderOverlay(); return; }
var flagQ = btn.getAttribute("data-cd-flag");
if (flagQ) {
var qn = Number(flagQ);
var fMap = state.screen === "listening" ? state.listeningFlags : state.readingFlags;
fMap[qn] = !fMap[qn];
btn.classList.toggle("cd-flagged", !!fMap[qn]);
btn.setAttribute("aria-pressed", String(!!fMap[qn]));
updateNavAndFlagUi();
return;
}
var jump = btn.getAttribute("data-cd-jump");
if (jump) { jumpToQuestion(Number(jump)); return; }
var step = btn.getAttribute("data-cd-step");
if (step) {
var test = state.screen === "listening" ? state.listeningTest : state.readingTest;
var ordered = extractQuestionsIndex(test).ordered;
var curIdx = ordered.findIndex(function (q) { return q.num === state.activeQNum; });
var nextIdx = Math.max(0, Math.min(ordered.length - 1, curIdx + Number(step)));
if (ordered[nextIdx]) jumpToQuestion(ordered[nextIdx].num);
return;
}
var revTab = btn.getAttribute("data-cd-revtab");
if (revTab) { state.reviewTab = revTab; renderOverlay(); return; }
var revFilter = btn.getAttribute("data-cd-revfilter");
if (revFilter) { state.reviewFilter = revFilter; renderOverlay(); return; }
});
root.addEventListener("change", function (e) {
var el = e.target;
if (!el) return;
var pick = el.getAttribute("data-cd-pick");
if (pick === "listening") { state.selectedListeningId = el.value; return; }
if (pick === "reading") { state.selectedReadingId = el.value; return; }
if (pick === "task1") { state.selectedTask1Idx = Number(el.value); return; }
if (pick === "task2") { state.selectedTask2Idx = Number(el.value); return; }
if (el.getAttribute("data-cd-audio") === "rate") {
state.ttsRate = Number(el.value) || 1.0;
if (state.ttsPlaying) { if (state.recording) window.IELTSVoice.rate(state.ttsRate); else if (!state.ttsPaused) playSectionAudio(false); }
return;
}
var ov = el.getAttribute("data-cd-override");
if (ov && state.result) {
var v = String(el.value).trim() === "" ? null : Math.round(Math.max(0, Math.min(9, Number(el.value) || 0)) * 2) / 2;
if (ov === "writing") state.overrideWriting = v == null && state.result.writing ? state.result.writing.band : v;
if (ov === "speaking") state.overrideSpeaking = v;
var bandEl = document.getElementById("cdOverallBand");
el.value = v == null ? "" : v.toFixed(1);
if (bandEl) bandEl.textContent = computeOverallBand(state.result).toFixed(1);
var note = document.getElementById("cdUntested");
if (note) note.textContent = untestedText(state.result);
saveExamHistory(state.result);
return;
}
var qAttr = el.getAttribute("data-cd-q");
if (!qAttr) return;
var qNum = Number(qAttr);
var qType = el.getAttribute("data-cd-type");
var answersMap = state.screen === "listening" ? state.listeningAnswers : state.readingAnswers;
state.activeQNum = qNum;
if (qType === "checkbox") {
var max = Number(el.getAttribute("data-cd-max")) || 2;
var arr = Array.isArray(answersMap[qNum]) ? answersMap[qNum].slice() : [];
if (el.checked) {
if (arr.length < max && arr.indexOf(el.value) === -1) arr.push(el.value);
else el.checked = false;
} else {
arr = arr.filter(function (x) { return x !== el.value; });
}
answersMap[qNum] = arr;
var box = el.closest(".cd-qitem");
if (box) {
box.querySelectorAll('input[type="checkbox"][data-cd-q="' + qNum + '"]').forEach(function (cb) {
cb.disabled = !cb.checked && arr.length >= max;
});
var hint = box.querySelector(".cd-muted");
if (hint) hint.innerHTML = "Select up to <strong>" + max + "</strong> (" + arr.length + "/" + max + " selected)";
}
} else {
answersMap[qNum] = el.value;
}
updateNavAndFlagUi();
});
root.addEventListener("input", function (e) {
var el = e.target;
if (!el) return;
if (el.id === "cdWritingArea") {
if (state.writingTaskTab === 1) state.writingText1 = el.value;
else state.writingText2 = el.value;
var wc = countWords(el.value);
var target = state.writingTaskTab === 1 ? 150 : 250;
var wcEl = document.getElementById("cdWordCount");
if (wcEl) {
wcEl.textContent = String(wc);
wcEl.className = wc >= target ? "cd-word-ok" : "cd-word-warn";
}
var tabBtn = root.querySelector('[data-cd-wtab="' + state.writingTaskTab + '"]');
if (tabBtn) tabBtn.textContent = "Task " + state.writingTaskTab + " (" + wc + "/" + target + ")";
clearTimeout(draftTimer);
var prompt = state.writingTaskTab === 1 ? state.task1Prompt : state.task2Prompt;
pendingDraft = { key: "t" + state.writingTaskTab + "_" + ((prompt && (prompt.id || prompt.title)) || "0"), value: el.value };
draftTimer = setTimeout(flushDraft, 400);
return;
}
var qAttr = el.getAttribute("data-cd-q");
if (qAttr && (el.getAttribute("data-cd-type") === "text" || el.getAttribute("data-cd-type") === "outline")) {
var qNum = Number(qAttr);
var answersMap = state.screen === "listening" ? state.listeningAnswers : state.readingAnswers;
answersMap[qNum] = el.value;
state.activeQNum = qNum;
updateNavAndFlagUi();
}
});
root.addEventListener("focusin", function (e) {
var el = e.target;
var qAttr = el && el.getAttribute && el.getAttribute("data-cd-q");
if (qAttr) {
state.activeQNum = Number(qAttr);
updateNavAndFlagUi();
}
});
}
function openOverlay() {
injectStyles();
if (state.open && document.getElementById(OVERLAY_ID)) return; // never reset a running exam
state.returnFocus = document.activeElement;
state.open = true;
state.screen = "lobby";
state.renderedView = state.renderedScreen = "";
document.addEventListener("keydown", onOverlayKey, true);
window.addEventListener("beforeunload", onBeforeUnload);
document.documentElement.style.overflow = "hidden";
var testsLoad = ensureTestsLoaded();
renderOverlay();
testsLoad.then(function () {
state.dataLoadError = "";
if (state.open && state.screen === "lobby") {
renderOverlay();
}
}, function () {
if (state.open && state.screen === "lobby") renderOverlay();
});
}
function closeOverlay() {
flushDraft();
stopTts();
stopTimer();
document.removeEventListener("keydown", onOverlayKey, true);
window.removeEventListener("beforeunload", onBeforeUnload);
state.open = false;
var root = document.getElementById(OVERLAY_ID);
if (root) root.remove();
document.documentElement.style.overflow = "";
var back = state.returnFocus;
if (!back || back === document.body || !back.isConnected) back = document.querySelector("#cdMockPracticeBtn button");
if (back && back.focus) back.focus();
}
function injectLaunchButtons() {
injectStyles();
var practiceEl = document.getElementById("practice") ||
(location.hash && location.hash.indexOf("practice") !== -1 ? document.getElementById("view") : null);
if (practiceEl && !document.getElementById("cdMockPracticeBtn")) {
var banner = document.createElement("div");
banner.id = "cdMockPracticeBtn";
banner.className = "cd-launch-practice";
banner.innerHTML =
'<div>' +
"<h3>Full mock exam</h3>" +
"<p>Do Listening, Reading and Writing on screen, like the computer test, in " + formatDuration(modeDuration("full")) + " in total.</p>" +
"</div>" +
'<button type="button" id="cdMockLaunchBtn" class="cd-btn cd-btn-primary">Start mock exam</button>';
banner.querySelector("button").addEventListener("click", openOverlay);
practiceEl.insertBefore(banner, practiceEl.firstChild);
}
}
function bindAutoInject() {
injectLaunchButtons();
window.addEventListener("hashchange", function () {
setTimeout(injectLaunchButtons, 60);
});
var viewTarget = document.getElementById("view") || document.body;
if (viewTarget) {
var obs = new MutationObserver(function () {
clearTimeout(observerTimer);
observerTimer = setTimeout(injectLaunchButtons, 80);
});
obs.observe(viewTarget, { childList: true, subtree: true });
}
}
window.CDMock = {
open: openOverlay,
close: closeOverlay,
roundIeltsBand: roundIeltsBand,
getHistory: function () { return loadJson(HISTORY_KEY, []); }
};
publishExamHistory(loadJson(HISTORY_KEY, []));
if (document.readyState === "loading") {
document.addEventListener("DOMContentLoaded", bindAutoInject);
} else {
bindAutoInject();
}
})();
