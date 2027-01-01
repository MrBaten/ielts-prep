/*!
* cd-highlighter.js — Computer-Delivered IELTS Reading Highlighter & Margin Notes
* Zero-dependency vanilla JS module for MrBaten/ielts-prep offline PWA.
* Works automatically inside #rPassage .passage and #cdMockOverlay .passage.
*/
(function () {
"use strict";
var STORAGE_KEY = "ielts-pro-highlights";
var STYLE_ID = "hlStyles";
var COLORS = {
yellow: { label: "Yellow", hex: "#fef08a", border: "#eab308" },
green:  { label: "Green",  hex: "#bbf7d0", border: "#22c55e" },
blue:   { label: "Blue",   hex: "#bfdbfe", border: "#3b82f6" }
};
var COLOR_KEYS = ["yellow", "green", "blue"];
var activePopover = null;
var activeSelectionRange = null;
var activeSelectionPassage = null;
var activeInspectId = null;
var activeInspectPassage = null;
var observerTimer = null;
var selectionTimer = null;
var isRestoring = false;
function injectStyles() {
if (document.getElementById(STYLE_ID)) return;
var style = document.createElement("style");
style.id = STYLE_ID;
style.textContent = [
".hl-toolbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;margin-bottom:10px;background:var(--surface-2,#f1f5f9);border:1px solid var(--line,#e2e8f0);border-radius:10px;font-size:13px;color:var(--ink,#0f172a);}",
".hl-toolbar-left{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}",
".hl-toolbar-title{font-weight:700;display:inline-flex;align-items:center;gap:5px;color:var(--ink,#0f172a);}",
".hl-count{font-size:12px;color:var(--muted,#64748b);background:var(--surface,#ffffff);border:1px solid var(--line,#e2e8f0);padding:2px 8px;border-radius:999px;}",
".hl-toolbar-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}",
".hl-btn{min-height:40px;appearance:none;border:1px solid var(--line,#e2e8f0);background:var(--surface,#ffffff);color:var(--ink,#0f172a);border-radius:8px;padding:6px 12px;font-size:13px;font-weight:600;cursor:pointer;line-height:1.4;transition:background .15s,border-color .15s;}",
".hl-btn:hover{border-color:var(--accent,#2563eb);background:var(--accent-soft,rgba(37,99,235,.08));}",
".hl-btn.hl-btn-active{background:var(--accent,#2563eb);color:var(--accent-ink,#ffffff);border-color:var(--accent,#2563eb);}",
".hl-btn.hl-btn-danger{color:var(--bad,#dc2626);}",
".hl-btn.hl-btn-danger:hover{border-color:var(--bad,#dc2626);background:rgba(220,38,38,.08);}",
".hl-btn.hl-btn-primary{background:var(--accent,#2563eb);color:var(--accent-ink,#ffffff);border-color:var(--accent,#2563eb);}",
".hl-btn.hl-btn-primary:hover{background:var(--accent,#2563eb);filter:brightness(1.06);}",
".hl-mark{color:#111827 !important;border-radius:3px;padding:0 1px;cursor:pointer;transition:box-shadow .15s,filter .15s;text-decoration:none;}",
".hl-mark[data-hl-color='yellow']{background:#fef08a;}",
".hl-mark[data-hl-color='green']{background:#bbf7d0;}",
".hl-mark[data-hl-color='blue']{background:#bfdbfe;}",
".hl-mark:hover{filter:brightness(.95);box-shadow:0 0 0 1px rgba(15,23,42,.25);}",
".hl-mark.hl-has-note.hl-mark-end::after{content:' \\270E';font-size:.78em;font-weight:700;color:#1e293b;margin-left:2px;vertical-align:super;}",
".hl-mark.hl-pulse{animation:hlPulse 1.1s ease-out;}",
"@keyframes hlPulse{0%{box-shadow:0 0 0 4px var(--accent,#2563eb);}100%{box-shadow:0 0 0 0 transparent;}}",
".hl-popover{position:fixed;z-index:10050;background:var(--surface,#ffffff);color:var(--ink,#0f172a);border:1px solid var(--line,#e2e8f0);border-radius:10px;box-shadow:0 10px 28px rgba(15,23,42,.18);padding:8px;min-width:190px;max-width:min(300px,calc(100vw - 16px));font-family:inherit;font-size:13px;}",
".hl-pop-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}",
".hl-swatch{width:40px;height:40px;flex:0 0 auto;border-radius:50%;border:2px solid rgba(15,23,42,.2);cursor:pointer;padding:0;transition:transform .12s,border-color .12s;}",
".hl-swatch:hover{transform:scale(1.12);border-color:#0f172a;}",
".hl-swatch.hl-swatch-active{border-color:#0f172a;box-shadow:0 0 0 2px var(--accent,#2563eb);}",
".hl-pop-sep{width:1px;height:18px;background:var(--line,#e2e8f0);margin:0 2px;}",
".hl-note-form{display:flex;flex-direction:column;gap:6px;margin-top:6px;}",
".hl-note-quote{font-size:11px;color:var(--muted,#64748b);border-left:3px solid var(--accent,#2563eb);padding-left:6px;max-height:40px;overflow:hidden;text-overflow:ellipsis;}",
".hl-note-input{width:100%;min-height:68px;resize:vertical;padding:6px 8px;border:1px solid var(--line,#e2e8f0);border-radius:7px;background:var(--bg,#f8fafc);color:var(--ink,#0f172a);font-family:inherit;font-size:16px;box-sizing:border-box;}",
".hl-note-input:focus{border-color:var(--accent,#2563eb);}",
".hl-hint{flex:1 0 100%;margin:0;font-size:12.5px;color:var(--muted,#64748b);}",
".hl-drawer-quote{border:0;min-height:40px;font-family:inherit;text-align:left;line-height:1.5;}",
".hl-btn:focus-visible,.hl-swatch:focus-visible,.hl-drawer-quote:focus-visible,.hl-note-input:focus-visible{outline:3px solid var(--accent,#2563eb);outline-offset:2px;}",
".hl-note-actions{display:flex;align-items:center;justify-content:space-between;gap:6px;}",
".hl-drawer{margin-bottom:12px;background:var(--surface,#ffffff);border:1px solid var(--line,#e2e8f0);border-radius:10px;padding:10px 12px;color:var(--ink,#0f172a);font-size:13px;}",
".hl-drawer[hidden]{display:none;}",
".hl-drawer-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid var(--line,#e2e8f0);font-weight:700;}",
".hl-drawer-empty{color:var(--muted,#64748b);font-size:12.5px;margin:4px 0;}",
".hl-drawer-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;max-height:240px;overflow-y:auto;}",
".hl-drawer-item{display:flex;flex-direction:column;gap:4px;padding:8px;border:1px solid var(--line,#e2e8f0);border-radius:8px;background:var(--surface-2,#f1f5f9);}",
".hl-drawer-quote{font-size:12px;color:#111827;padding:2px 6px;border-radius:4px;cursor:pointer;display:inline-block;max-width:100%;word-break:break-word;}",
".hl-drawer-note{font-size:12.5px;color:var(--ink,#0f172a);white-space:pre-wrap;word-break:break-word;}",
".hl-drawer-meta{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:2px;}"
].join("\n");
document.head.appendChild(style);
}
function loadStore() {
try {
var raw = localStorage.getItem(STORAGE_KEY);
if (!raw) return {};
var parsed = JSON.parse(raw);
return parsed && typeof parsed === "object" ? parsed : {};
} catch (e) {
return {};
}
}
function saveStore(store) {
try {
localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
} catch (e) {}
}
function fnv1a(str) {
var h = 2166136261;
for (var i = 0; i < str.length; i++) {
h ^= str.charCodeAt(i);
h += (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24);
}
return (h >>> 0).toString(36);
}
function getPassageKey(passageEl) {
if (!passageEl) return "";
var explicitId = passageEl.getAttribute("data-passage-id") || passageEl.getAttribute("data-hl-key");
if (explicitId) return "p_" + explicitId;
var title = passageEl.getAttribute("data-passage-title") || "";
if (!title) {
var heading = passageEl.querySelector("h1,h2,h3,h4,.passage-title,.cd-passage-title");
if (heading) title = (heading.textContent || "").trim();
}
if (!title && passageEl.parentElement) {
var parentHead = passageEl.parentElement.querySelector("h2,h3,h4");
if (parentHead && !passageEl.contains(parentHead)) {
title = (parentHead.textContent || "").trim();
}
}
var rawText = (passageEl.textContent || "").replace(/\s+/g, " ").trim();
var snippet = rawText.slice(0, 240);
var normTitle = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 48);
return "p_" + (normTitle ? normTitle + "_" : "") + fnv1a(title + "|" + snippet);
}
function getHighlightsFor(key) {
var store = loadStore();
return Array.isArray(store[key]) ? store[key] : [];
}
function setHighlightsFor(key, list) {
var store = loadStore();
if (!list || !list.length) {
delete store[key];
} else {
store[key] = list;
}
saveStore(store);
}
function uid() {
return "hl_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
}
function isTargetPassage(el) {
if (!el || el.nodeType !== 1 || !el.classList || !el.classList.contains("passage")) return false;
return !!(el.closest("#rPassage") || el.closest("#cdMockOverlay"));
}
function findTargetPassages() {
var nodes = document.querySelectorAll("#rPassage .passage, #cdMockOverlay .passage");
var list = [];
for (var i = 0; i < nodes.length; i++) {
if ((nodes[i].textContent || "").trim().length > 0) {
list.push(nodes[i]);
}
}
return list;
}
function getTextNodes(root) {
var nodes = [];
var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
acceptNode: function (node) {
if (!node.nodeValue || node.nodeValue.length === 0) return NodeFilter.FILTER_REJECT;
var p = node.parentElement;
if (p && (p.tagName === "SCRIPT" || p.tagName === "STYLE" || p.closest(".hl-toolbar,.hl-drawer,.hl-popover"))) {
return NodeFilter.FILTER_REJECT;
}
return NodeFilter.FILTER_ACCEPT;
}
});
var n;
while ((n = walker.nextNode())) {
nodes.push(n);
}
return nodes;
}
function getRangeOffsets(passageEl, range) {
var preRange = document.createRange();
preRange.selectNodeContents(passageEl);
preRange.setEnd(range.startContainer, range.startOffset);
var start = preRange.toString().length;
var selectedText = range.toString();
var end = start + selectedText.length;
return { start: start, end: end, text: selectedText };
}
function wrapOffsets(passageEl, entry) {
var nodes = getTextNodes(passageEl);
var totalText = "";
var map = [];
for (var i = 0; i < nodes.length; i++) {
var len = nodes[i].nodeValue.length;
map.push({ node: nodes[i], start: totalText.length, end: totalText.length + len });
totalText += nodes[i].nodeValue;
}
var start = entry.start;
var end = entry.end;
if (entry.text && totalText.slice(start, end) !== entry.text) {
var idx = totalText.indexOf(entry.text);
if (idx === -1) return false;
start = idx;
end = idx + entry.text.length;
}
if (start < 0 || end <= start || end > totalText.length) return false;
var segments = [];
for (var j = 0; j < map.length; j++) {
var item = map[j];
if (item.end <= start || item.start >= end) continue;
var segStart = Math.max(start, item.start) - item.start;
var segEnd = Math.min(end, item.end) - item.start;
segments.push({ node: item.node, segStart: segStart, segEnd: segEnd });
}
if (!segments.length) return false;
var marks = [];
for (var k = segments.length - 1; k >= 0; k--) {
var seg = segments[k];
var textNode = seg.node;
if (textNode.parentElement && textNode.parentElement.classList.contains("hl-mark") &&
textNode.parentElement.getAttribute("data-hl-id") === entry.id) {
continue;
}
var targetNode = textNode;
if (seg.segEnd < targetNode.nodeValue.length) {
targetNode.splitText(seg.segEnd);
}
if (seg.segStart > 0) {
targetNode = targetNode.splitText(seg.segStart);
}
var mark = document.createElement("mark");
mark.className = "hl-mark" + (entry.note ? " hl-has-note" : "");
mark.setAttribute("data-hl-id", entry.id);
mark.setAttribute("data-hl-color", COLORS[entry.color] ? entry.color : "yellow");
if (entry.note) {
mark.setAttribute("title", "Note: " + entry.note);
}
targetNode.parentNode.insertBefore(mark, targetNode);
mark.appendChild(targetNode);
marks.push(mark);
}
if (marks.length) {
marks[0].classList.add("hl-mark-end");
}
return marks.length > 0;
}
function unwrapHighlight(passageEl, hlId) {
if (!passageEl) return;
var marks = passageEl.querySelectorAll('mark.hl-mark[data-hl-id="' + hlId + '"]');
for (var i = 0; i < marks.length; i++) {
var m = marks[i];
var parent = m.parentNode;
if (!parent) continue;
while (m.firstChild) {
parent.insertBefore(m.firstChild, m);
}
parent.removeChild(m);
parent.normalize();
}
}
function unwrapAllHighlights(passageEl) {
if (!passageEl) return;
var marks = passageEl.querySelectorAll("mark.hl-mark");
for (var i = 0; i < marks.length; i++) {
var m = marks[i];
var parent = m.parentNode;
if (!parent) continue;
while (m.firstChild) {
parent.insertBefore(m.firstChild, m);
}
parent.removeChild(m);
}
passageEl.normalize();
}
function updateMarkAppearance(passageEl, entry) {
var marks = passageEl.querySelectorAll('mark.hl-mark[data-hl-id="' + entry.id + '"]');
for (var i = 0; i < marks.length; i++) {
var m = marks[i];
m.setAttribute("data-hl-color", COLORS[entry.color] ? entry.color : "yellow");
if (entry.note && entry.note.trim()) {
m.classList.add("hl-has-note");
m.setAttribute("title", "Note: " + entry.note.trim());
} else {
m.classList.remove("hl-has-note");
m.removeAttribute("title");
}
m.classList.toggle("hl-mark-end", i === marks.length - 1);
}
}
function getOrCreateToolbar(passageEl) {
var parent = passageEl.parentElement;
if (!parent) return null;
var key = passageEl.getAttribute("data-hl-active-key") || getPassageKey(passageEl);
var toolbar = passageEl.previousElementSibling;
var drawer = null;
if (toolbar && toolbar.classList.contains("hl-drawer")) {
drawer = toolbar;
toolbar = drawer.previousElementSibling;
}
if (!toolbar || !toolbar.classList.contains("hl-toolbar")) {
toolbar = document.createElement("div");
toolbar.className = "hl-toolbar";
toolbar.setAttribute("role", "region");
toolbar.setAttribute("aria-label", "Highlighter and notes");
toolbar.innerHTML =
'<div class="hl-toolbar-left">' +
'<span class="hl-toolbar-title"><span aria-hidden="true">&#9998;</span> Highlighter</span>' +
'<span class="hl-count" role="status">0 highlights</span>' +
'</div>' +
'<div class="hl-toolbar-actions">' +
'<button type="button" class="hl-btn hl-drawer-toggle" aria-expanded="false">My notes</button>' +
'<button type="button" class="hl-btn hl-btn-danger hl-clear-btn">Clear all</button>' +
'</div>' +
'<p class="hl-hint">Select words in the text, then pick a colour. On a phone, press and hold a word first.</p>';
drawer = document.createElement("div");
drawer.className = "hl-drawer";
drawer.hidden = true;
drawer.innerHTML =
'<div class="hl-drawer-head">' +
'<span>My highlights and notes</span>' +
'<button type="button" class="hl-btn hl-drawer-close" aria-label="Close notes">&times;</button>' +
'</div>' +
'<div class="hl-drawer-body"></div>';
parent.insertBefore(toolbar, passageEl);
parent.insertBefore(drawer, passageEl);
toolbar.querySelector(".hl-drawer-toggle").addEventListener("click", function () {
var open = drawer.hidden;
drawer.hidden = !open;
this.setAttribute("aria-expanded", open ? "true" : "false");
this.classList.toggle("hl-btn-active", open);
if (open) renderDrawer(passageEl, drawer);
});
drawer.querySelector(".hl-drawer-close").addEventListener("click", function () {
drawer.hidden = true;
var toggleBtn = toolbar.querySelector(".hl-drawer-toggle");
toggleBtn.setAttribute("aria-expanded", "false");
toggleBtn.classList.remove("hl-btn-active");
});
toolbar.querySelector(".hl-clear-btn").addEventListener("click", function () {
var curKey = passageEl.getAttribute("data-hl-active-key") || getPassageKey(passageEl);
var items = getHighlightsFor(curKey);
if (!items.length) return;
var btn = this;
if (!btn.getAttribute("data-armed")) {
btn.setAttribute("data-armed", "1");
btn.textContent = "Tap again to clear";
setTimeout(function () { btn.removeAttribute("data-armed"); btn.textContent = "Clear all"; }, 4000);
return;
}
btn.removeAttribute("data-armed");
btn.textContent = "Clear all";
closePopover();
isRestoring = true;
unwrapAllHighlights(passageEl);
setHighlightsFor(curKey, []);
isRestoring = false;
syncToolbarAndDrawer(passageEl);
});
}
toolbar.setAttribute("data-hl-for", key);
if (drawer) drawer.setAttribute("data-hl-for", key);
return { toolbar: toolbar, drawer: drawer };
}
function findToolbarPair(passageEl) {
var prev = passageEl.previousElementSibling;
if (prev && prev.classList.contains("hl-drawer")) {
var tb = prev.previousElementSibling;
if (tb && tb.classList.contains("hl-toolbar")) {
return { toolbar: tb, drawer: prev };
}
}
return null;
}
function syncToolbarAndDrawer(passageEl) {
var pair = findToolbarPair(passageEl) || getOrCreateToolbar(passageEl);
if (!pair) return;
var key = passageEl.getAttribute("data-hl-active-key") || getPassageKey(passageEl);
var items = getHighlightsFor(key);
var noteCount = 0;
for (var i = 0; i < items.length; i++) {
if (items[i].note && items[i].note.trim()) noteCount++;
}
var countEl = pair.toolbar.querySelector(".hl-count");
if (countEl) {
var hLabel = items.length === 1 ? "1 highlight" : items.length + " highlights";
var nLabel = noteCount === 1 ? "1 note" : noteCount + " notes";
countEl.textContent = hLabel + " \u00b7 " + nLabel;
}
if (!pair.drawer.hidden) {
renderDrawer(passageEl, pair.drawer);
}
}
function escapeHtml(str) {
return String(str == null ? "" : str)
.replace(/&/g, "&amp;")
.replace(/</g, "&lt;")
.replace(/>/g, "&gt;")
.replace(/"/g, "&quot;");
}
function renderDrawer(passageEl, drawer) {
var body = drawer.querySelector(".hl-drawer-body");
if (!body) return;
var key = passageEl.getAttribute("data-hl-active-key") || getPassageKey(passageEl);
var items = getHighlightsFor(key);
if (!items.length) {
body.innerHTML = '<p class="hl-drawer-empty">Nothing yet. Select words in the text to highlight them or add a note.</p>';
return;
}
var html = '<ul class="hl-drawer-list">';
for (var i = 0; i < items.length; i++) {
var it = items[i];
var col = COLORS[it.color] ? COLORS[it.color].hex : COLORS.yellow.hex;
var quote = it.text.length > 120 ? it.text.slice(0, 117) + "..." : it.text;
html +=
'<li class="hl-drawer-item" data-hl-item="' + escapeHtml(it.id) + '">' +
'<div><button type="button" class="hl-drawer-quote" style="background:' + col + '" data-hl-jump="' + escapeHtml(it.id) + '" title="Show in the text">&ldquo;' + escapeHtml(quote) + '&rdquo;</button></div>' +
(it.note && it.note.trim()
? '<div class="hl-drawer-note">' + escapeHtml(it.note.trim()) + '</div>'
: '<div class="hl-drawer-empty" style="margin:0;">No note yet.</div>') +
'<div class="hl-drawer-meta">' +
'<button type="button" class="hl-btn hl-drawer-edit" data-hl-id="' + escapeHtml(it.id) + '">' + (it.note ? "Edit note" : "Add note") + '</button>' +
'<button type="button" class="hl-btn hl-btn-danger hl-drawer-del" data-hl-id="' + escapeHtml(it.id) + '">Remove</button>' +
'</div>' +
'</li>';
}
html += "</ul>";
body.innerHTML = html;
body.querySelectorAll("[data-hl-jump]").forEach(function (el) {
el.addEventListener("click", function () {
var id = this.getAttribute("data-hl-jump");
var mark = passageEl.querySelector('mark.hl-mark[data-hl-id="' + id + '"]');
if (mark) {
mark.scrollIntoView({ behavior: "smooth", block: "center" });
mark.classList.remove("hl-pulse");
void mark.offsetWidth;
mark.classList.add("hl-pulse");
}
});
});
body.querySelectorAll(".hl-drawer-edit").forEach(function (btn) {
btn.addEventListener("click", function () {
var id = this.getAttribute("data-hl-id");
var mark = passageEl.querySelector('mark.hl-mark[data-hl-id="' + id + '"]');
if (mark) {
mark.scrollIntoView({ behavior: "smooth", block: "center" });
openInspectPopover(passageEl, mark, id, true);
}
});
});
body.querySelectorAll(".hl-drawer-del").forEach(function (btn) {
btn.addEventListener("click", function () {
var id = this.getAttribute("data-hl-id");
removeHighlightById(passageEl, id);
});
});
}
function closePopover() {
if (activePopover && activePopover.parentNode) {
activePopover.parentNode.removeChild(activePopover);
}
activePopover = null;
activeSelectionRange = null;
activeSelectionPassage = null;
activeInspectId = null;
activeInspectPassage = null;
}
function positionPopover(pop, rect) {
document.body.appendChild(pop);
var pw = pop.offsetWidth || 220;
var ph = pop.offsetHeight || 48;
var vw = window.innerWidth;
var vh = window.innerHeight;
var left = rect.left + rect.width / 2 - pw / 2;
left = Math.max(8, Math.min(left, vw - pw - 8));
var touch = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
var top = touch ? rect.bottom + 28 : rect.top - ph - 10;
if (touch && top + ph > vh - 8) top = rect.top - ph - 10;
if (top < 8) {
top = rect.bottom + 10;
}
if (top + ph > vh - 8) {
top = Math.max(8, vh - ph - 8);
}
pop.style.left = Math.round(left) + "px";
pop.style.top = Math.round(top) + "px";
}
function openSelectionPopover(passageEl, range) {
closePopover();
var rect = range.getBoundingClientRect();
if (!rect || (rect.width === 0 && rect.height === 0)) return;
activeSelectionRange = range.cloneRange();
activeSelectionPassage = passageEl;
var pop = document.createElement("div");
pop.className = "hl-popover";
pop.setAttribute("role", "dialog");
pop.setAttribute("aria-label", "Highlight selection");
var row = document.createElement("div");
row.className = "hl-pop-row";
COLOR_KEYS.forEach(function (ck) {
var sw = document.createElement("button");
sw.type = "button";
sw.className = "hl-swatch";
sw.style.background = COLORS[ck].hex;
sw.title = "Highlight " + COLORS[ck].label;
sw.setAttribute("aria-label", "Highlight " + COLORS[ck].label);
sw.addEventListener("mousedown", function (e) { e.preventDefault(); });
sw.addEventListener("click", function () {
applyNewHighlight(passageEl, activeSelectionRange, ck, false);
});
row.appendChild(sw);
});
var sep = document.createElement("span");
sep.className = "hl-pop-sep";
row.appendChild(sep);
var noteBtn = document.createElement("button");
noteBtn.type = "button";
noteBtn.className = "hl-btn hl-btn-primary";
noteBtn.textContent = "+ Add note";
noteBtn.addEventListener("mousedown", function (e) { e.preventDefault(); });
noteBtn.addEventListener("click", function () {
applyNewHighlight(passageEl, activeSelectionRange, "yellow", true);
});
row.appendChild(noteBtn);
pop.appendChild(row);
activePopover = pop;
positionPopover(pop, rect);
}
function applyNewHighlight(passageEl, range, color, openNoteEditor) {
if (!passageEl || !range) return;
var offsets = getRangeOffsets(passageEl, range);
if (!offsets.text || !offsets.text.trim()) {
closePopover();
return;
}
var key = passageEl.getAttribute("data-hl-active-key") || getPassageKey(passageEl);
var entry = {
id: uid(),
start: offsets.start,
end: offsets.end,
text: offsets.text,
color: COLORS[color] ? color : "yellow",
note: "",
createdAt: Date.now()
};
isRestoring = true;
var wrapped = wrapOffsets(passageEl, entry);
isRestoring = false;
if (wrapped) {
var items = getHighlightsFor(key);
items.push(entry);
items.sort(function (a, b) { return a.start - b.start; });
setHighlightsFor(key, items);
syncToolbarAndDrawer(passageEl);
}
var sel = window.getSelection();
if (sel) sel.removeAllRanges();
closePopover();
if (wrapped && openNoteEditor) {
var mark = passageEl.querySelector('mark.hl-mark[data-hl-id="' + entry.id + '"]');
if (mark) {
openInspectPopover(passageEl, mark, entry.id, true);
}
}
}
function openInspectPopover(passageEl, markEl, hlId, focusNote) {
closePopover();
var key = passageEl.getAttribute("data-hl-active-key") || getPassageKey(passageEl);
var items = getHighlightsFor(key);
var entry = null;
for (var i = 0; i < items.length; i++) {
if (items[i].id === hlId) { entry = items[i]; break; }
}
if (!entry) return;
activeInspectId = hlId;
activeInspectPassage = passageEl;
var pop = document.createElement("div");
pop.className = "hl-popover";
pop.setAttribute("role", "dialog");
pop.setAttribute("aria-label", "Highlight colour and note");
var topRow = document.createElement("div");
topRow.className = "hl-pop-row";
COLOR_KEYS.forEach(function (ck) {
var sw = document.createElement("button");
sw.type = "button";
sw.className = "hl-swatch" + (entry.color === ck ? " hl-swatch-active" : "");
sw.style.background = COLORS[ck].hex;
sw.title = "Change to " + COLORS[ck].label;
sw.setAttribute("aria-label", "Change colour to " + COLORS[ck].label);
sw.setAttribute("aria-pressed", entry.color === ck ? "true" : "false");
sw.addEventListener("click", function () {
entry.color = ck;
setHighlightsFor(key, items);
updateMarkAppearance(passageEl, entry);
syncToolbarAndDrawer(passageEl);
topRow.querySelectorAll(".hl-swatch").forEach(function (b) { b.classList.remove("hl-swatch-active"); b.setAttribute("aria-pressed", "false"); });
sw.classList.add("hl-swatch-active");
sw.setAttribute("aria-pressed", "true");
});
topRow.appendChild(sw);
});
var delBtn = document.createElement("button");
delBtn.type = "button";
delBtn.className = "hl-btn hl-btn-danger";
delBtn.style.marginLeft = "auto";
delBtn.textContent = "Remove";
delBtn.addEventListener("click", function () {
removeHighlightById(passageEl, hlId);
});
topRow.appendChild(delBtn);
var form = document.createElement("div");
form.className = "hl-note-form";
var quoteEl = document.createElement("div");
quoteEl.className = "hl-note-quote";
quoteEl.textContent = entry.text.length > 90 ? entry.text.slice(0, 87) + "..." : entry.text;
var textarea = document.createElement("textarea");
textarea.className = "hl-note-input";
textarea.placeholder = "Write a note about these words";
textarea.setAttribute("aria-label", "Your note");
textarea.value = entry.note || "";
var actions = document.createElement("div");
actions.className = "hl-note-actions";
var cancelBtn = document.createElement("button");
cancelBtn.type = "button";
cancelBtn.className = "hl-btn";
cancelBtn.textContent = "Close";
cancelBtn.addEventListener("click", closePopover);
var saveBtn = document.createElement("button");
saveBtn.type = "button";
saveBtn.className = "hl-btn hl-btn-primary";
saveBtn.textContent = "Save note";
saveBtn.addEventListener("click", function () {
entry.note = textarea.value.trim();
setHighlightsFor(key, items);
updateMarkAppearance(passageEl, entry);
syncToolbarAndDrawer(passageEl);
closePopover();
});
actions.appendChild(cancelBtn);
actions.appendChild(saveBtn);
form.appendChild(quoteEl);
form.appendChild(textarea);
form.appendChild(actions);
pop.appendChild(topRow);
pop.appendChild(form);
activePopover = pop;
positionPopover(pop, markEl.getBoundingClientRect());
if (focusNote) {
setTimeout(function () { textarea.focus(); }, 20);
}
}
function removeHighlightById(passageEl, hlId) {
var key = passageEl.getAttribute("data-hl-active-key") || getPassageKey(passageEl);
isRestoring = true;
unwrapHighlight(passageEl, hlId);
isRestoring = false;
var items = getHighlightsFor(key).filter(function (it) { return it.id !== hlId; });
setHighlightsFor(key, items);
syncToolbarAndDrawer(passageEl);
if (activeInspectId === hlId) closePopover();
}
function initPassage(passageEl) {
if (!isTargetPassage(passageEl)) return;
var key = getPassageKey(passageEl);
if (!key) return;
var existingKey = passageEl.getAttribute("data-hl-active-key");
var hasMarks = !!passageEl.querySelector("mark.hl-mark");
var stored = getHighlightsFor(key);
getOrCreateToolbar(passageEl);
if (existingKey === key && (hasMarks || stored.length === 0)) {
syncToolbarAndDrawer(passageEl);
return;
}
passageEl.setAttribute("data-hl-active-key", key);
if (stored.length > 0) {
isRestoring = true;
unwrapAllHighlights(passageEl);
var sorted = stored.slice().sort(function (a, b) { return a.start - b.start; });
for (var i = 0; i < sorted.length; i++) {
wrapOffsets(passageEl, sorted[i]);
}
isRestoring = false;
}
syncToolbarAndDrawer(passageEl);
}
function scanAndInit() {
if (isRestoring) return;
injectStyles();
var passages = findTargetPassages();
for (var i = 0; i < passages.length; i++) {
initPassage(passages[i]);
}
}
function handleSelectionEnd() {
clearTimeout(selectionTimer);
selectionTimer = setTimeout(function () {
var sel = window.getSelection();
if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
var text = sel.toString();
if (!text || !text.trim()) return;
var range = sel.getRangeAt(0);
var container = range.commonAncestorContainer;
var el = container.nodeType === 1 ? container : container.parentElement;
if (!el) return;
var passageEl = el.closest(".passage");
if (!passageEl || !isTargetPassage(passageEl)) return;
var startEl = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
var endEl = range.endContainer.nodeType === 1 ? range.endContainer : range.endContainer.parentElement;
if (!passageEl.contains(startEl) || !passageEl.contains(endEl)) return;
openSelectionPopover(passageEl, range);
}, 30);
}
function bindGlobalEvents() {
document.addEventListener("mouseup", function (e) {
if (activePopover && activePopover.contains(e.target)) return;
handleSelectionEnd();
});
document.addEventListener("touchend", function (e) {
if (activePopover && activePopover.contains(e.target)) return;
handleSelectionEnd();
});
document.addEventListener("click", function (e) {
if (e.target && e.target.isConnected === false) return;
if (activePopover && activePopover.contains(e.target)) return;
var mark = e.target && e.target.closest ? e.target.closest("mark.hl-mark") : null;
if (mark) {
var passageEl = mark.closest(".passage");
if (passageEl && isTargetPassage(passageEl)) {
var sel = window.getSelection();
if (sel && !sel.isCollapsed && sel.toString().trim().length > 0) return;
var hlId = mark.getAttribute("data-hl-id");
if (hlId) {
e.stopPropagation();
openInspectPopover(passageEl, mark, hlId, false);
return;
}
}
}
if (activePopover) {
var s = window.getSelection();
if (!s || s.isCollapsed) closePopover();
}
});
document.addEventListener("keydown", function (e) {
if (e.key === "Escape" && activePopover) {
closePopover();
}
});
var touchSelectTimer = null;
document.addEventListener("selectionchange", function () {
if (!window.matchMedia || !window.matchMedia("(pointer: coarse)").matches) return;
clearTimeout(touchSelectTimer);
touchSelectTimer = setTimeout(handleSelectionEnd, 500);
});
window.addEventListener("scroll", function () {
if (activePopover && !activeInspectId) closePopover();
}, true);
window.addEventListener("hashchange", function () {
closePopover();
setTimeout(scanAndInit, 80);
});
var observer = new MutationObserver(function () {
if (isRestoring) return;
clearTimeout(observerTimer);
observerTimer = setTimeout(scanAndInit, 90);
});
if (document.body) {
observer.observe(document.body, { childList: true, subtree: true });
}
}
window.CDHighlighter = {
refresh: scanAndInit,
getAll: loadStore,
clearPassage: function (passageEl) {
if (!passageEl) return;
var key = passageEl.getAttribute("data-hl-active-key") || getPassageKey(passageEl);
isRestoring = true;
unwrapAllHighlights(passageEl);
setHighlightsFor(key, []);
isRestoring = false;
syncToolbarAndDrawer(passageEl);
}
};
function boot() {
injectStyles();
bindGlobalEvents();
scanAndInit();
}
if (document.readyState === "loading") {
document.addEventListener("DOMContentLoaded", boot);
} else {
boot();
}
})();
