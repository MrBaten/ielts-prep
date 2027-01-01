/* Plays the recorded natural voices in /audio. Anything without a recording falls back to the phone's own voice.
   Recordings were made with Kokoro-82M (Apache 2.0). See audio/README.md. */
(function () {
  "use strict";
  var A = window.IELTS_AUDIO || { w: "", l: {} }, CACHE = "ielts-audio-v1", BASE = "audio/";
  var words = {}; String(A.w || "").split(" ").forEach(function (k) { if (k) words[k] = 1; });
  function norm(t) { return String(t == null ? "" : t).replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim(); }
  // FNV-1a over the normalised text. If a text changes, its key changes, so a wrong recording can never play.
  function key(t) {
    var s = norm(t).toLowerCase(), h = 0x811c9dc5, g = 5381;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h ^= c; h = Math.imul(h, 0x01000193); g = (Math.imul(g, 33) + c) | 0; }
    return (h >>> 0).toString(36) + ((g >>> 0) % 1296).toString(36);
  }
  function sents(t) {
    return norm(t).replace(/\s*\.\.\.\s*/g, " ").trim().replace(/\b(Mr|Mrs|Ms|Dr|St|Prof)\. /g, "$1\u0001 ")
      .replace(/([.!?]["')]?)\s+(?=["'(]?[A-Z0-9£])/g, "$1\u0002").split("\u0002")
      .map(function (x) { return x.replace(/\u0001/g, ".").trim(); }).filter(Boolean);
  }
  function filesFor(t) {
    var k = key(t); if (words[k]) return ["w/" + k + ".mp3"];
    var p = sents(t); if (!p.length) return null;
    var out = []; for (var i = 0; i < p.length; i++) { k = key(p[i]); if (!words[k]) return null; out.push("w/" + k + ".mp3"); }
    return out;
  }
  function section(lines) {
    if (!Array.isArray(lines) || !lines.length) return null;
    var e = A.l[key(lines.map(function (l) { return (l && l.text) || ""; }).filter(Boolean).join(" "))];
    return e ? { file: "l/" + e[0] + ".mp3", dur: e[1], marks: e[2] } : null;
  }

  var el = null, run = 0, url = null, unlocked = false, settle = null;
  var SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
  function audio() { if (!el) { el = new Audio(); el.preload = "auto"; } return el; }
  // Phones only allow sound that starts from a tap, so the one shared player is opened on the first tap.
  function unlock() {
    if (unlocked) return; unlocked = true;
    try { var a = audio(); if (!a.src) { a.src = SILENT; var p = a.play(); if (p && p.catch) p.catch(function () {}); } } catch (e) {}
  }
  ["touchend", "click", "keydown"].forEach(function (n) { document.addEventListener(n, unlock, { capture: true, passive: true }); });

  function load(f) {
    return fetch(BASE + f).then(function (r) { if (!r.ok) throw new Error("audio " + r.status); return r.blob(); })
      .then(function (b) { return b.type && /audio/.test(b.type) ? b : new Blob([b], { type: "audio/mpeg" }); });
  }
  function playBlob(b, me, rate, at, onTime) {
    return new Promise(function (res, rej) {
      if (me !== run) return res(false);
      var a = audio(), begun = false; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b);
      settle = function () { res(false); };
      a.onended = function () { if (me === run) res(true); };
      a.onerror = function () { if (me === run && a.src === url) rej(new Error("play")); };
      a.ontimeupdate = function () { if (me === run && onTime) onTime(a.currentTime, a.duration || 0); };
      a.onloadedmetadata = function () { if (me === run && at && !begun) { begun = true; try { a.currentTime = at; } catch (e) {} } };
      a.src = url; a.defaultPlaybackRate = a.playbackRate = rate || 1;
      try { a.preservesPitch = a.webkitPreservesPitch = true; } catch (e) {}
      var p = a.play(); if (p && p.catch) p.catch(function (e) { if (me === run && e.name !== "AbortError") rej(e); });
    });
  }
  function stop() { run++; if (el) { try { el.pause(); } catch (e) {} } var s = settle; settle = null; if (s) s(); }
  // resolves true when it played to the end, false when stopped; rejects when the recording can't be used
  function speak(text, rate) {
    var f = filesFor(text); if (!f) return Promise.reject(new Error("none"));
    stop(); var me = ++run, blobs = f.map(load), i = 0;
    blobs.forEach(function (p) { p.catch(function () {}); });
    return Promise.all(blobs).then(function (bs) {
      return (function next() {
        if (me !== run) return false;
        return playBlob(bs[i++], me, rate).then(function (ok) {
          if (!ok) return false; if (i >= bs.length) return true;
          return new Promise(function (r) { setTimeout(r, 260); }).then(next);
        });
      })();
    });
  }
  function playSection(s, o) {
    o = o || {}; stop(); var me = ++run;
    return load(s.file).then(function (b) { return playBlob(b, me, o.rate, o.at, o.onTime); });
  }

  // ---- keep recordings on the phone ----
  function listFiles(kind) {
    return kind === "l" ? Object.keys(A.l).map(function (k) { return BASE + "l/" + A.l[k][0] + ".mp3"; }) : Object.keys(words).map(function (k) { return BASE + "w/" + k + ".mp3"; });
  }
  function saved(kind) {
    if (!("caches" in window)) return Promise.resolve({ have: 0, all: 0 });
    return caches.open(CACHE).then(function (c) { return c.keys(); }).then(function (ks) {
      var seen = {}; ks.forEach(function (r) { seen[r.url] = 1; });
      var fs = listFiles(kind); return { have: fs.filter(function (f) { return seen[new URL(f, location.href).href]; }).length, all: fs.length };
    });
  }
  function download(kind, onStep) {
    return caches.open(CACHE).then(function (c) {
      var fs = listFiles(kind), i = 0, done = 0, bad = 0;
      function work() {
        if (i >= fs.length) return Promise.resolve();
        var f = fs[i++];
        return c.match(f).then(function (hit) { if (!hit) return fetch(f).then(function (r) { if (!r.ok) throw 0; return c.put(f, r); }); })
          .catch(function () { bad++; }).then(function () { done++; if (onStep) onStep(done, fs.length); if (bad > 8) throw new Error("offline"); return work(); });
      }
      return Promise.all([work(), work(), work(), work()]).then(function () { return { bad: bad, all: fs.length }; });
    });
  }
  window.IELTSVoice = {
    ready: Object.keys(words).length > 0 || Object.keys(A.l).length > 0, mb: A.mb || {}, key: key, sents: sents,
    has: function (t) { return !!filesFor(t); }, section: section, speak: speak, playSection: playSection, stop: stop,
    pause: function () { if (el) el.pause(); }, resume: function () { if (el) { var p = el.play(); if (p && p.catch) p.catch(function () {}); } },
    rate: function (r) { if (el) el.defaultPlaybackRate = el.playbackRate = r; }, saved: saved, download: download
  };
})();
