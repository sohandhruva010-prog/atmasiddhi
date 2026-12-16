/* Shri Atmasiddhi Shastra — a seeker's journey. Vanilla JS, hash routing, no build step. */
(() => {
  "use strict";

  const TRUTHS = [
    { rn: "I", gu: "આત્મા છે", ia: "Ātmā che", en: "The Soul Exists", d: "Beyond the senses, the knower of all that is known. The disciple's three doubts meet the Guru's three replies.", sec: "s5", r: "Verses 45 – 58" },
    { rn: "II", gu: "તે નિત્ય છે", ia: "Te nitya che", en: "The Soul is Eternal", d: "Neither produced by combination nor destroyed with the body — the witness of birth and death.", sec: "s6", r: "Verses 59 – 70" },
    { rn: "III", gu: "છે કર્તા નિજકર્મ", ia: "Che kartā nijakarma", en: "The Soul is the Doer", d: "Not God, not matter, not karma itself — the soul's own impure tendency binds karma.", sec: "s7", r: "Verses 71 – 78" },
    { rn: "IV", gu: "છે ભોક્તા", ia: "Che bhoktā", en: "The Soul is the Enjoyer", d: "Karma fructifies by its own nature; nothing in the universe happens without a cause.", sec: "s8", r: "Verses 79 – 86" },
    { rn: "V", gu: "વળી મોક્ષ છે", ia: "Vaḷī mokṣa che", en: "Liberation Exists", d: "As doership of karma is fruitful, so is cessation from it — that fruit is liberation.", sec: "s9", r: "Verses 87 – 91" },
    { rn: "VI", gu: "મોક્ષ ઉપાય સુધર્મ", ia: "Mokṣa upāya sudharma", en: "The Path of Liberation", d: "Knowledge dispels ignorance; true religion is the soul's own pure nature, the same for all.", sec: "s10", r: "Verses 92 – 118" },
  ];

  // ------------------------------------------------------------------ helpers
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const main = $("#main");
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fold = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const guDigits = (n) => String(n).replace(/\d/g, (d) => "૦૧૨૩૪૫૬૭૮૯"[d]);
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };
  const fmtDate = (iso) => iso ? new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";
  const secs = (d) => d.split(":").map(Number).reduce((a, b) => a * 60 + b, 0);
  const hrs = (s) => (s / 3600).toFixed(1);

  let SITE, QUIZ;
  let ctl = new AbortController(); // listeners bound to the current page only
  const noteCache = new Map();
  const getQuiz = async () => QUIZ || (QUIZ = await fetch("data/quizzes.json").then((r) => r.json()));
  const getNote = async (id) => {
    if (!noteCache.has(id)) noteCache.set(id, fetch(`data/notes/${id}.html`).then((r) => (r.ok ? r.text() : "")));
    return noteCache.get(id);
  };
  const sec = (id) => SITE.sections.find((s) => s.id === id);
  const secLabel = (s) => (s.n ? `Section ${s.n}` : "Introduction");
  const rangeLabel = (s) => (s.range ? (s.range[0] === s.range[1] ? `Verse ${s.range[0]}` : `Verses ${s.range[0]} – ${s.range[1]}`) : "Sessions 1 – 6");

  function laurel(flip) {
    const P = [[30, 300], [4, 210], [6, 100], [44, 8]];
    const bz = (t) => {
      const u = 1 - t;
      return [0, 1].map((k) => u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k]);
    };
    let leaves = "";
    for (let i = 1; i <= 13; i++) {
      const t = i / 14, [x, y] = bz(t), [x2, y2] = bz(t + 0.01);
      const ang = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI + 90;
      const side = i % 2 ? 1 : -1, sz = 1 - t * 0.45;
      leaves += `<ellipse cx="${x + side * 9 * sz}" cy="${y}" rx="${4.2 * sz}" ry="${12 * sz}" transform="rotate(${ang + side * 38} ${x + side * 9 * sz} ${y})" fill="currentColor"/>`;
    }
    return `<svg class="laurel" viewBox="-20 0 90 310" style="${flip ? "transform:scaleX(-1);" : ""}" aria-hidden="true"><path d="M30 300 C4 210 6 100 44 8" stroke="currentColor" stroke-width="1.6" fill="none"/>${leaves}</svg>`;
  }
  const orn = (cls = "") => `<div class="orn ${cls}"><i>◆</i></div>`;
  const pageHead = (eyebrow, title, lede) => `
    <header class="page-head fade-in"><div class="wrap">
      <p class="eyebrow">${String(eyebrow).split(" · ").map((p) => `<span class="nw">${p}</span>`).join(" · ")}</p>
      <h1 class="display">${title}</h1>
      ${orn()}
      ${lede ? `<p class="lede">${lede}</p>` : ""}
    </div></header>`;

  // ------------------------------------------------------------------ CONTINUE WATCHING
  // Where each satsang video was paused, kept only in this browser: { [youtube id]: { t, dur, href, kicker, title, at } }
  const RS_KEY = "atmasiddhi.resume.v1";
  const clock = (t) => { t = Math.floor(t); const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), x = String(t % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`; };
  const resumeAll = () => { try { const o = JSON.parse(localStorage.getItem(RS_KEY)); return o && typeof o === "object" ? o : {}; } catch (_) { return {}; } };
  const resumeAt = (yt) => resumeAll()[yt] || null;
  const resumeList = () => Object.entries(resumeAll()).map(([yt, r]) => ({ yt, ...r })).sort((a, b) => b.at - a.at);
  const resumeWrite = (all) => store.set(RS_KEY, JSON.stringify(all));
  const resumeForget = (yt) => { const all = resumeAll(); if (all[yt]) { delete all[yt]; resumeWrite(all); } };
  function resumeSave(yt, t, meta) {
    const all = resumeAll(), dur = secs(meta.dur || "0");
    if (t < 15 || (dur && t > dur - 30)) delete all[yt]; // barely begun, or as good as finished
    else all[yt] = { t: Math.floor(t), dur: meta.dur, href: meta.href, kicker: meta.kicker, title: meta.title, at: Date.now() };
    Object.keys(all).sort((a, b) => all[b].at - all[a].at).slice(20).forEach((k) => delete all[k]); // keep the 20 most recent
    resumeWrite(all);
  }
  const ytSrc = (yt, at, extra = "") => `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}${at ? `&start=${Math.floor(at)}` : ""}${extra}`;

  function videoBox(yt, label, meta) {
    const r = meta && resumeAt(yt);
    return `<div class="video" data-yt="${yt}"${meta ? ` data-meta="${esc(JSON.stringify(meta))}"` : ""} style="background-image:url(https://i.ytimg.com/vi/${yt}/hqdefault.jpg)">
      <button class="play" aria-label="${r ? `Resume satsang video from ${clock(r.t)}` : "Play satsang video"}"><i></i></button>
      ${label || r ? `<div class="vmeta">${esc(label || "")}${r ? `<span class="vresume">Resume from ${clock(r.t)}</span>` : ""}</div>` : ""}
    </div>`;
  }
  // ------------------------------------------------------------------ THE MINI PLAYER — one satsang player that outlives the page
  // The YouTube frame lives outside <main>, so it keeps playing when the page changes. On the page it belongs to it sits
  // exactly over its place in the layout; scroll it away while it plays, or go to another page, and it floats in a corner.
  const dock = (() => {
    const el = document.createElement("div");
    el.className = "vdock";
    el.hidden = true;
    el.innerHTML = `<div class="vd-vid"></div>
      <div class="vd-bar">
        <button class="vd-pp" type="button" aria-label="Pause"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-play" d="M8 5.5v13l10.5-6.5z"/><path class="i-pause" d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg></button>
        <a class="vd-t" href="#"><small></small><span></span></a>
        <a class="vd-yt" href="#" target="_blank" rel="noopener" data-ytopen title="Carry on in the YouTube app, where swiping home keeps it playing in a small window" aria-label="Continue in the YouTube app">YouTube ↗</a>
        <button class="vd-x" type="button" aria-label="Close the mini player" title="Close">×</button>
      </div>`;
    document.body.appendChild(el);
    const vid = $(".vd-vid", el), bar = $(".vd-bar", el);
    let cur = null;      // { yt, meta, frame, t, state, started }
    let anchor = null;   // the place on the current page this video belongs to
    let fixed = false;   // the anchor stays put on screen (Watch & Read keeps its player in view)
    let floating = false, raf = 0, corner = { x: "r", y: "b" };
    const subs = new Set();
    const active = () => cur && (cur.state === 1 || cur.state === 3);
    const send = (func, args = []) => cur && cur.frame.contentWindow && cur.frame.contentWindow.postMessage(JSON.stringify({ event: "command", func, args }), "*");
    const save = () => { if (cur && cur.meta && cur.started && cur.t !== null) resumeSave(cur.yt, cur.t, cur.meta); };

    addEventListener("message", (ev) => {
      if (!cur || ev.source !== cur.frame.contentWindow) return;
      let d; try { d = JSON.parse(ev.data); } catch (_) { return; }
      if (!d) return;
      // YouTube reports play/pause as onStateChange { info: 1 }, and the time as infoDelivery { info: { currentTime } }
      const info = d.event === "onStateChange" && typeof d.info === "number" ? { playerState: d.info } : d.info;
      if (!info || typeof info !== "object") return;
      // the clock moving forward means it is playing, even if the state message never came
      if (typeof info.currentTime === "number" && typeof info.playerState !== "number" && cur.seen !== undefined && info.currentTime > cur.seen + 0.05 && cur.state !== 1 && cur.state !== 2) info.playerState = 1;
      if (typeof info.currentTime === "number") cur.seen = info.currentTime;
      if (typeof info.playerState === "number") {
        cur.state = info.playerState;
        el.classList.toggle("paused", !active());
        $(".vd-pp", el).setAttribute("aria-label", active() ? "Pause" : "Play");
        if (info.playerState === 1) cur.started = true;
        if (info.playerState === 0) { cur.t = null; resumeForget(cur.yt); } // watched to the end
      }
      if (cur.started && typeof info.currentTime === "number" && cur.state !== 0) {
        cur.t = info.currentTime;
        if (info.playerState === 2 || Math.abs(cur.t - cur.last) >= 5) { save(); cur.last = cur.t; }
      } else if (info.playerState === 2) save();
      subs.forEach((fn) => fn(info));
    });
    addEventListener("pagehide", save);

    // ---- where it sits
    const px = (n) => Math.round(n) + "px";
    function place() {
      raf = 0;
      if (!cur) return;
      if (anchor && !anchor.isConnected) attach($(`[data-yt="${cur.yt}"]`, main), true); // the page was redrawn
      const ok = anchor && anchor.isConnected;
      const r = ok ? anchor.getBoundingClientRect() : null;
      let vis = false;
      if (r && r.width > 40) {
        if (fixed) vis = true;
        else {
          const top = innerWidth < 1000 ? 62 : 80, seen = Math.min(r.bottom, innerHeight) - Math.max(r.top, top);
          vis = seen > r.height * (floating ? 0.5 : 0.3) || (!active() && !floating);
        }
      }
      if (vis) {
        if (floating) { floating = false; el.classList.remove("float", "dragging"); el.style.transform = ""; }
        el.classList.toggle("fixed", fixed);
        const st = el.style, top = fixed ? r.top : r.top + scrollY, left = fixed ? r.left : r.left + scrollX;
        if (st.top !== px(top)) st.top = px(top);
        if (st.left !== px(left)) st.left = px(left);
        if (st.width !== px(r.width)) st.width = px(r.width);
        if (st.height !== px(r.height)) st.height = px(r.height);
      } else if (!floating) {
        floating = true;
        el.removeAttribute("style");
        el.classList.remove("fixed");
        el.classList.add("float");
        setCorner();
      }
      if (anchor) anchor.classList.toggle("away", ok && !vis);
      if (ok) raf = requestAnimationFrame(place); // keep following it while it is on this page
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(place); };
    function setCorner() { el.dataset.x = corner.x; el.dataset.y = corner.y; }

    function attach(a, quiet) {
      if (anchor && anchor !== a) anchor.classList.remove("docked", "away");
      anchor = a || null;
      fixed = !!(a && a.closest(".study"));
      if (a) { a.classList.add("docked"); vid.style.setProperty("--vr", getComputedStyle(a).borderRadius); }
      if (!quiet) kick();
    }
    function label() {
      const m = cur.meta || {};
      $(".vd-t", el).href = m.href || "#";
      $(".vd-t small", el).textContent = m.kicker || "Satsang";
      $(".vd-t span", el).textContent = m.title || "";
    }
    function play(yt, meta, at, a) {
      if (cur && cur.yt === yt) {
        if (at !== undefined && at !== null) send("seekTo", [at, true]);
        send("playVideo");
      } else {
        if (cur) { save(); cur.frame.remove(); }
        vid.innerHTML = `<iframe src="${ytSrc(yt, at)}" title="Satsang video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
        const frame = $("iframe", vid);
        cur = { yt, meta, frame, t: null, last: -99, state: -1, started: false };
        frame.addEventListener("load", () => frame.contentWindow.postMessage(JSON.stringify({ event: "listening", id: yt }), "*"));
        label();
        el.hidden = false;
        el.classList.remove("paused");
      }
      const au = $("#audio");
      if (au && !au.paused) $("#plBtn").click(); // the top-bar music steps aside for the satsang
      if (a !== undefined) attach(a);
    }
    function close() {
      if (!cur) return;
      save();
      cur.frame.remove();
      cur = null;
      if (anchor) anchor.classList.remove("docked", "away");
      anchor = null; floating = false;
      el.hidden = true;
      el.className = "vdock";
      el.removeAttribute("style");
      subs.forEach((fn) => fn({ closed: true }));
    }

    // ---- the floating card: play/pause, back to its page, on to YouTube, close; drag it to any corner, or flick it away
    $(".vd-pp", el).addEventListener("click", () => send(active() ? "pauseVideo" : "playVideo"));
    $(".vd-x", el).addEventListener("click", close);
    let drag = null;
    bar.addEventListener("pointerdown", (e) => {
      if (!floating || e.button > 0) return;
      drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, moved: false, id: e.pointerId };
    });
    addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(drag.dx, drag.dy) > 8) { drag.moved = true; el.classList.add("dragging"); try { bar.setPointerCapture(drag.id); } catch (_) { /* fine */ } }
      if (drag.moved) el.style.transform = `translate(${drag.dx}px, ${drag.dy}px)`;
    });
    const drop = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      if (!d.moved) return;
      el.classList.remove("dragging");
      const r = el.getBoundingClientRect(), off = Math.max(0 - r.left, r.right - innerWidth);
      if (off > r.width * 0.45) { el.classList.add("gone"); setTimeout(close, 200); return; } // flicked off the side
      corner = { x: r.left + r.width / 2 < innerWidth / 2 ? "l" : "r", y: r.top + r.height / 2 < innerHeight / 2 ? "t" : "b" };
      el.style.transform = "";
      setCorner();
      const stop = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
      bar.addEventListener("click", stop, { capture: true, once: true }); // a drag is not a tap
      setTimeout(() => bar.removeEventListener("click", stop, { capture: true }), 50);
    };
    addEventListener("pointerup", drop);
    addEventListener("pointercancel", drop);
    addEventListener("resize", kick);

    return {
      play, close, attach, send, kick,
      get yt() { return cur && cur.yt; },
      get t() { return cur ? cur.t : null; },
      get playing() { return active(); },
      get started() { return !!(cur && cur.started); },
      on(fn, signal) { subs.add(fn); signal && signal.addEventListener("abort", () => subs.delete(fn)); },
      // a page has just been drawn: if the video belongs here, it takes its place again; otherwise it floats
      adopt() { if (cur) attach($(`[data-yt="${cur.yt}"]`, main)); },
    };
  })();

  // "YouTube ↗" carries on from where the satsang is now, and pauses it here so the two don't play at once
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-ytopen]");
    if (!a) return;
    const yt = a.dataset.ytopen || dock.yt;
    if (!yt) return;
    const r = resumeAt(yt), t = dock.yt === yt && dock.t ? dock.t : r ? r.t : 0;
    a.href = `https://www.youtube.com/watch?v=${yt}${t > 5 ? `&t=${Math.floor(t)}s` : ""}`;
    if (dock.yt === yt && dock.playing) dock.send("pauseVideo");
  }, true);
  document.addEventListener("click", (e) => {
    const v = e.target.closest(".video[data-yt]");
    if (v && !v.classList.contains("st-player")) {
      const yt = v.dataset.yt, meta = v.dataset.meta ? JSON.parse(v.dataset.meta) : null, r = meta && resumeAt(yt);
      if (dock.yt === yt) dock.play(yt, meta, null, v); // already playing (perhaps in the corner): bring it back here
      else dock.play(yt, meta, r && r.t, v);
    }
    const j = e.target.closest("[data-jump]");
    if (j) {
      e.preventDefault();
      const t = document.getElementById(j.dataset.jump);
      if (t) window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 130, behavior: "smooth" });
    }
  });

  async function renderNotes(el, id) {
    el.innerHTML = `<p class="loading">Opening the notes…</p>`;
    const html = await getNote(id);
    if (!html) { el.innerHTML = `<p class="empty">No notes for this satsang.</p>`; return; }
    el.innerHTML = `<nav class="toc" aria-label="Contents"></nav><article class="notes">${html}</article>`;
    const heads = $$(".notes h3", el);
    if (heads.length >= 3) {
      $(".toc", el).innerHTML = heads.map((h, i) => {
        h.id = `n${i}`;
        const t = h.textContent.replace(/^\s*[\d.\)]+\s*/, "").replace(/^[\d:–-]+\s*—\s*/, "");
        return `<a href="#" data-jump="n${i}" title="${esc(t)}">${esc(t.length > 46 ? t.slice(0, 44) + "…" : t)}</a>`;
      }).join("");
    } else $(".toc", el).remove();
  }

  // ------------------------------------------------------------------ MY STUDY RECORD
  // Kept only in this browser (or this home-screen app): days studied, verses studied, and memorisation.
  const ST_KEY = "atmasiddhi.study.v1";
  let STUDY = null;
  const ymd = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const addDays = (k, n) => { const [y, m, d] = k.split("-").map(Number); return ymd(new Date(y, m - 1, d + n)); };
  const study = () => {
    if (STUDY) return STUDY;
    try { STUDY = JSON.parse(localStorage.getItem(ST_KEY)) || {}; } catch (_) { STUDY = {}; }
    for (const k of ["days", "studied", "mem", "pref"]) if (!STUDY[k] || typeof STUDY[k] !== "object") STUDY[k] = {};
    return STUDY;
  };
  const saveStudy = () => { try { localStorage.setItem(ST_KEY, JSON.stringify(STUDY)); } catch (_) { /* private mode */ } };
  // memorisation: box 0 = new; each "knew it" moves a verse up a box and further out in time
  const GAP = [0, 1, 2, 4, 8, 16, 32, 64];
  const KNOWN = 5; // after five spaced recalls (about two weeks) a verse counts as memorised
  const memState = (n) => { const m = study().mem[n]; return !m ? "new" : m.box >= KNOWN ? "known" : "learning"; };
  const isDue = (n) => { const m = study().mem[n]; return !!m && m.due <= ymd(); };
  function markStudied(n) {
    const st = study(), t = ymd();
    st.days[t] = [...new Set([...(st.days[t] || []), n])];
    if (!st.studied[n]) st.studied[n] = t;
    if (!st.mem[n]) st.mem[n] = { box: 0, due: t };
    saveStudy();
  }
  function streak() {
    const st = study(); let d = ymd(), k = 0;
    if (!st.days[d]) d = addDays(d, -1);
    while (st.days[d]) { k++; d = addDays(d, -1); }
    return k;
  }

  // ------------------------------------------------------------------ VERSE OF THE DAY
  // One verse a day, in order: 26 November 2026 is Verse 1, and the cycle of 142 repeats.
  // Everyone sees the same verse on the same calendar day; it turns over at local midnight.
  let DAILY = null;
  const getDaily = () => DAILY || (DAILY = fetch("data/daily.json").then((r) => r.json()).catch(() => []));
  const VOD_START = Date.UTC(2026, 10, 26);
  const dayNo = (d = new Date()) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - VOD_START) / 864e5);
  const vodVerse = (day) => ((day % 142) + 142) % 142 + 1;
  const vodDate = (day) => { const t = new Date(VOD_START + day * 864e5); return new Date(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()); };
  // the short meaning, without the word-by-word glossary lines some verses carry
  const vodMeaning = (v) => v.short.filter((x) => !/\S\s=\s\S/.test(x)).join(" ").replace(/\s*[)\]]\s*[(\[]\s*$/, "").trim();

  function vodCard(day, daily, studying) {
    const n = vodVerse(day), v = SITE.verses[n - 1], s = sec(v.section), d = daily[n - 1] || {};
    const today = dayNo(), off = day - today;
    const when = off === 0 ? "Today" : off === -1 ? "Yesterday" : off === 1 ? "Tomorrow" : vodDate(day).toLocaleDateString(undefined, { weekday: "long" });
    const date = vodDate(day).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
    return `
      <div class="vod-top">
        <button class="vod-step" data-vod="-1" aria-label="Previous day's verse"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
        <div class="vod-when"><p class="eyebrow">Verse of the Day</p><p class="vod-date"><b>${when}</b> · ${date}</p></div>
        <button class="vod-step" data-vod="1" aria-label="Next day's verse"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
      </div>
      <p class="vnum">VERSE ${n}${v.title ? " · " + esc(v.title.toUpperCase()) : ""}</p>
      <a class="vod-sec" href="#/verses/${s.id}">${secLabel(s)} · ${esc(s.name)}</a>
      <div class="en-verse">${v.tr.join("<br>")}</div>
      ${orn()}
      <p class="meaning">${esc(vodMeaning(v))}</p>
      ${d.point ? `<div class="vod-take">
        <div><p class="vod-k">From Bapaji's satsang</p>${d.lead ? `<p class="vod-lead">${esc(d.lead)}</p>` : ""}<p class="vod-pt">${esc(d.point)}</p>
          <a class="vod-more" href="#/verse/${n}/notes">Read the full notes →</a></div>
        <div><p class="vod-k">Sit with this</p><p class="vod-q">${esc(d.ask)}</p></div>
      </div>` : ""}
      ${studying ? `<div class="vst" id="vodStudy"></div>` : (() => {
        const done = (study().days[ymd()] || []).includes(n), k = streak();
        return `<div class="vod-check">
          ${done
            ? `<p class="vod-done on"><span class="tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span>Studied today</span></p>
               <p class="vod-streak">${k ? `<b>${k}</b> day${k > 1 ? "s" : ""} in a row · ` : ""}Verse ${n} is in your <a href="#/memorise">Memorise</a> list · <button class="linkish" data-st="open">study it again</button></p>`
            : `<button class="btn" data-st="open" type="button">Study this verse</button>
               <p class="vod-streak">About three minutes: its words, completing the verse, what Param Krupalu Dev is saying, and one recitation.${k ? ` · <b>${k}</b> day${k > 1 ? "s" : ""} in a row` : ""}</p>`}
        </div>`;
      })()}
      <div class="cta">
        <a class="btn sm" href="#/verse/${n}">Read Verse ${n} with notes</a>
        <button class="btn ghost sm" id="vodShare" type="button">Share</button>
        ${off ? `<button class="btn ghost sm" data-vod="0" type="button">Back to today</button>` : ""}
      </div>
      <p class="vod-count">Day ${n} of 142 · one verse a day, the whole Shastra in 142 days</p>`;
  }

  // ---- studying one verse: four short steps, all by tapping
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const bare = (w) => w.replace(/^[\s,;.:!?'"‘’“”()]+|[\s,;.:!?'"‘’“”()]+$/g, "");
  const trWords = (v) => new Set(v.tr.join(" ").toLowerCase().match(/[a-z]{3,}/g) || []);
  const sameish = (a, b) => { const A = trWords(a), B = trWords(b); let k = 0; A.forEach((w) => B.has(w) && k++); return k / Math.max(1, Math.min(A.size, B.size)) > 0.45; };
  const gist = (v) => {
    let out = "";
    for (const x of vodMeaning(v).split(/(?<=[.!?])\s+/)) { if (out.length > 70) break; out += (out ? " " : "") + x; }
    return out.length > 210 ? out.slice(0, 200).replace(/\s+\S*$/, "") + "…" : out;
  };
  function newStudy(n) {
    const v = SITE.verses[n - 1], scr = "tr"; // the daily quiz shows the verse in English letters
    // 1. words: up to four word-meaning pairs
    const seen = new Set(), ws = shuffle(v.words.filter(([a]) => !seen.has(a) && seen.add(a))).slice(0, 4)
      .map(([a, b]) => [a, b.length > 46 ? b.slice(0, 44).replace(/\s+\S*$/, "") + "…" : b]);
    const right = shuffle(ws.map((_, i) => i));
    // 2. one missing word in each line, chosen from four
    const near = SITE.verses.filter((x) => x.n !== n && Math.abs(x.n - n) <= 12);
    const blanks = v[scr].map((line, li) => {
      const toks = line.split(/\s+/), cand = toks.map((t, i) => [bare(t), i]).filter(([t]) => t.length >= 3);
      const [ans, idx] = cand.length ? cand[Math.floor(Math.random() * cand.length)] : [bare(toks[0]), 0];
      const pool = shuffle([...new Set(near.flatMap((x) => (x[scr][li] || "").split(/\s+/).map(bare)).filter((t) => t.length >= 3 && t !== ans))]);
      return { toks, idx, ans, opts: shuffle([ans, ...pool.slice(0, 3)]), done: false, miss: -1 };
    });
    // 3. what is He saying: the meaning, beside two from nearby verses
    const sec0 = v.section;
    const others = shuffle(SITE.verses.filter((x) => x.n !== n && (x.section === sec0 || Math.abs(x.n - n) <= 8) && !sameish(x, v) && gist(x) !== gist(v)));
    const mopts = shuffle([{ t: gist(v), ok: true }, ...others.slice(0, 2).map((x) => ({ t: gist(x), ok: false }))]);
    return { n, scr, step: 0, ws, right, sel: -1, matched: [], miss: -1, blanks, mopts, picked: -1 };
  }
  const STEPS = ["The words", "Complete the verse", "What is He saying?", "Recite it"];
  function studyPanel(sx) {
    const v = SITE.verses[sx.n - 1];
    const dots = STEPS.map((t, i) => `<span class="${i < sx.step ? "done" : i === sx.step ? "on" : ""}">${t}</span>`).join("");
    let body = "", ready = false;
    if (sx.step === 0) {
      ready = sx.matched.length === sx.ws.length;
      body = `<p class="vst-ask">Tap a word, then its meaning.</p>
        <div class="vst-match"><div>${sx.ws.map(([a], i) => `<button data-st="w" data-i="${i}" class="${sx.matched.includes(i) ? "ok" : sx.sel === i ? "sel" : ""}"${sx.matched.includes(i) ? " disabled" : ""}>${esc(a)}</button>`).join("")}</div>
        <div>${sx.right.map((i) => `<button data-st="m" data-i="${i}" class="${sx.matched.includes(i) ? "ok" : sx.miss === i ? "no" : ""}"${sx.matched.includes(i) ? " disabled" : ""}>${esc(sx.ws[i][1])}</button>`).join("")}</div></div>`;
    } else if (sx.step === 1) {
      ready = sx.blanks.every((b) => b.done);
      body = `<p class="vst-ask">Fill in the missing word in each line.</p>
        ${sx.blanks.map((b, li) => `<div class="vst-line ${sx.scr}">${b.toks.map((t, i) => i === b.idx ? (b.done ? `<span class="fill">${t}</span>` : `<span class="gap">&nbsp;?&nbsp;</span>${t.replace(bare(t), "")}`) : t).join(" ")}</div>
          ${b.done ? "" : `<div class="vst-opts ${sx.scr}">${b.opts.map((o, j) => `<button data-st="b" data-l="${li}" data-j="${j}" class="${b.miss === j ? "no" : ""}">${esc(o)}</button>`).join("")}</div>`}`).join("")}`;
    } else if (sx.step === 2) {
      ready = sx.picked >= 0 && sx.mopts[sx.picked].ok;
      body = `<p class="vst-ask">In this verse, what is Param Krupalu Dev saying?</p>
        <div class="vst-mean">${sx.mopts.map((o, i) => `<button data-st="mo" data-i="${i}" class="${i === sx.picked ? (o.ok ? "ok" : "no") : ""}"${ready ? " disabled" : ""}>${esc(o.t)}</button>`).join("")}</div>
        ${ready ? `<p class="vst-yes">Yes. ${sx.mopts.length > 1 ? "Read the full meaning once more:" : ""}</p><p class="vst-full">${esc(vodMeaning(v))}</p>` : ""}`;
    } else {
      ready = true;
      body = `<p class="vst-ask">Now say the whole verse once, slowly, aloud or in your mind.</p>
        <div class="vst-verse ${sx.scr}">${v[sx.scr].join("<br>")}</div>
        <p class="vst-note">Then close your eyes and try it once without looking.</p>`;
    }
    const last = sx.step === STEPS.length - 1;
    return `<div class="vst-steps">${dots}</div>${body}
      <div class="vst-foot"><button class="linkish" data-st="close">Close</button>
        ${ready ? `<button class="btn sm" data-st="${last ? "finish" : "next"}">${last ? "I've recited it" : "Next"}</button>` : `<span class="vst-hint">${sx.step + 1} of ${STEPS.length}</span>`}</div>`;
  }

  async function verseOfDay() {
    const box = $("#vod"); if (!box) return;
    const daily = await getDaily();
    let day = dayNo(), sx = null;
    const drawStudy = () => { const p = $("#vodStudy"); if (p && sx) p.innerHTML = studyPanel(sx); };
    const draw = () => { box.innerHTML = vodCard(day, daily, !!sx); drawStudy(); };
    draw();
    box.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-vod]");
      if (b) { const k = +b.dataset.vod; day = k ? day + k : dayNo(); sx = null; draw(); return; }
      const t = e.target.closest("[data-st]");
      if (t) {
        const a = t.dataset.st, i = +t.dataset.i;
        if (a === "open") { sx = newStudy(vodVerse(day)); draw(); $("#vodStudy").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
        if (a === "close") { sx = null; draw(); return; }
        if (a === "w") sx.sel = i;
        else if (a === "m") {
          if (sx.sel < 0) return;
          if (sx.sel === i) { sx.matched.push(i); sx.sel = -1; sx.miss = -1; } else sx.miss = i;
        } else if (a === "b") {
          const bl = sx.blanks[+t.dataset.l], j = +t.dataset.j;
          if (bl.opts[j] === bl.ans) bl.done = true; else bl.miss = j;
        } else if (a === "mo") sx.picked = i;
        else if (a === "next") sx.step++;
        else if (a === "finish") { markStudied(sx.n); sx = null; draw(); return; }
        drawStudy(); return;
      }
      if (!e.target.closest("#vodShare")) return;
      const n = vodVerse(day), v = SITE.verses[n - 1], d = daily[n - 1] || {};
      const url = location.href.split("#")[0] + "#/verse/" + n;
      const text = `Verse of the Day · Shri Atmasiddhi Shastra, Verse ${n}\n\n${v.tr.join("\n")}\n\n${vodMeaning(v)}${d.point ? "\n\nFrom Bapaji's satsang: " + (d.lead ? d.lead + " " : "") + d.point + "\nSit with this: " + d.ask : ""}`;
      const btn = $("#vodShare");
      try {
        if (navigator.share) await navigator.share({ title: `Verse ${n} · Shri Atmasiddhi Shastra`, text, url });
        else { await navigator.clipboard.writeText(text + "\n\n" + url); btn.textContent = "Copied"; setTimeout(() => (btn.textContent = "Share"), 1800); }
      } catch (_) { /* the share sheet was closed */ }
    }, { signal: ctl.signal });
  }

  // ------------------------------------------------------------------ MEMORISE
  function memorise() {
    const st = study();
    const S = SITE.sections.filter((x) => x.range);
    let queue = [], i = 0, shown = false, hint = false, single = false;
    const script = () => (st.pref.memScript === "gu" ? "gu" : "tr"); // English letters unless ગુજરાતી is picked
    const counts = () => {
      const c = { known: 0, learning: 0, new: 0, due: 0 };
      for (let n = 1; n <= 142; n++) { c[memState(n)]++; if (isDue(n)) c.due++; }
      return c;
    };
    const dueList = () => SITE.verses.map((v) => v.n).filter(isDue);
    const nextNew = () => SITE.verses.map((v) => v.n).find((n) => !st.mem[n]);
    main.innerHTML = `
      ${pageHead("Kaṇṭhastha · by heart", "Memorise", "All 142 verses, a few minutes a day. The verses you find hard come back sooner; the ones you know move further apart.")}
      <section class="read mem">
        <div class="mem-stats" id="memStats"></div>
        <div class="frame mem-card" id="memCard" aria-live="polite"></div>
        <div class="mem-map" id="memMap"></div>
      </section>`;
    const statsEl = $("#memStats"), card = $("#memCard"), map = $("#memMap");
    const drawStats = () => {
      const c = counts();
      statsEl.innerHTML = `
        <div><b>${c.known}</b><span>Memorised</span></div>
        <div><b>${c.learning}</b><span>Learning</span></div>
        <div><b>${c.due}</b><span>Due today</span></div>
        <div><b>${c.new}</b><span>Not started</span></div>`;
    };
    const drawMap = () => {
      map.innerHTML = `<p class="eyebrow">All 142 verses · tap any to practise it</p>
        <p class="mem-legend"><span class="d known"></span>Memorised <span class="d learning"></span>Learning <span class="d due"></span>Due <span class="d new"></span>Not started</p>
        ${S.map((x) => `<div class="mem-sec"><p>${secLabel(x)} · ${esc(x.name)}</p><div class="mem-dots">${
          Array.from({ length: x.range[1] - x.range[0] + 1 }, (_, k) => x.range[0] + k)
            .map((n) => `<button class="dot ${memState(n)}${isDue(n) ? " due" : ""}" data-n="${n}" aria-label="Verse ${n}, ${memState(n)}">${n}</button>`).join("")
        }</div></div>`).join("")}`;
    };
    const begin = (list, one = false) => { queue = list; i = 0; shown = false; hint = false; single = one; drawCard(); };
    const drawCard = () => {
      const n = queue[i];
      if (!n) {
        const c = counts(), nn = nextNew();
        card.innerHTML = `<div class="mem-empty">
          <p class="eyebrow">${queue.length ? "Session complete" : "Nothing due"}</p>
          <h2>${queue.length ? `${queue.length} verse${queue.length > 1 ? "s" : ""} practised` : c.known + c.learning ? "You're up to date" : "Begin memorising"}</h2>
          <p>${c.due ? `${c.due} still due today.` : "Verses come back on their own when it's time to practise them again. Studying the Verse of the Day adds it here too."}</p>
          <div class="cta">
            ${c.due ? `<button class="btn sm" data-m="due">Practise ${c.due} due</button>` : ""}
            ${nn ? `<button class="btn ${c.due ? "ghost " : ""}sm" data-m="new" data-n="${nn}">Learn Verse ${nn}</button>` : ""}
          </div></div>`;
        return;
      }
      const v = SITE.verses[n - 1], lines = v[script()], first = lines[0].split(/\s+/).slice(0, 3).join(" ");
      card.innerHTML = `
        <div class="mem-top"><span>${single ? "Practise" : `${i + 1} of ${queue.length}`}</span>
          <div class="seg" role="group" aria-label="Script">
            <button data-s="tr" class="${script() === "tr" ? "on" : ""}">English</button><button data-s="gu" class="${script() === "gu" ? "on" : ""}">ગુજરાતી</button>
          </div></div>
        <p class="vnum">VERSE ${n}</p>
        <h2 class="mem-title">${esc(v.title || sec(v.section).name)}</h2>
        ${shown
          ? `<div class="mem-verse ${script()}">${lines.join("<br>")}</div>
             <p class="mem-ask">How well did you know it?</p>
             <div class="mem-rate">
               <button data-r="0"><b>Forgot</b><span>again tomorrow</span></button>
               <button data-r="1"><b>Shaky</b><span>again tomorrow</span></button>
               <button data-r="2"><b>Knew it</b><span>${(() => { const b = st.mem[n]?.seen ? Math.min(st.mem[n].box + 1, 7) : 3; return GAP[b] === 1 ? "in a day" : `in ${GAP[b]} days`; })()}</span></button>
             </div>`
          : `<p class="mem-prompt">Recite it aloud or in your mind, then check.</p>
             ${hint ? `<div class="mem-hint ${script()}">${first} …</div>` : ""}
             <div class="cta">${hint ? "" : `<button class="btn ghost sm" data-m="hint">First words</button>`}<button class="btn sm" data-m="show">Show the verse</button></div>`}
        <p class="mem-foot"><a href="#/verse/${n}">Open Verse ${n}</a>${memState(n) === "known" ? " · memorised" : ""}</p>`;
    };
    const rate = (r) => {
      const n = queue[i], t = ymd();
      const m = st.mem[n] || { box: 0, due: t };
      if (r === 2) m.box = m.seen ? Math.min(m.box + 1, 7) : 3; // known already on first try: skip the early steps
      else if (r === 0) m.box = Math.min(m.box, 1) || 1;
      else m.box = Math.max(1, Math.min(m.box, KNOWN - 1));
      m.due = addDays(t, r === 2 ? GAP[m.box] : 1);
      m.last = t; m.seen = (m.seen || 0) + 1;
      st.mem[n] = m;
      if (!st.studied[n]) st.studied[n] = t;
      st.days[t] = [...new Set([...(st.days[t] || []), n])];
      saveStudy();
      if (r === 0 && !single) queue.push(n); // see it once more before the session ends
      i++; shown = false; hint = false;
      drawCard(); drawStats(); drawMap();
    };
    main.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.s) { st.pref.memScript = b.dataset.s; saveStudy(); drawCard(); return; }
      if (b.dataset.r && b.closest(".mem-rate")) return rate(+b.dataset.r);
      const m = b.dataset.m;
      if (m === "hint") { hint = true; drawCard(); }
      else if (m === "show") { shown = true; drawCard(); }
      else if (m === "due") begin(dueList());
      else if (m === "new") begin([+b.dataset.n], true);
      else if (b.classList.contains("dot")) { begin([+b.dataset.n], true); card.scrollIntoView({ behavior: "smooth", block: "center" }); }
    }, { signal: ctl.signal });
    drawStats(); drawMap(); begin(dueList());
  }

  // ------------------------------------------------------------------ MY PROGRESS
  function progress() {
    const S = SITE.sections.filter((x) => x.range);
    const START = "2026-11-26", END = "2027-04-30", today = ymd();
    const draw = () => {
      const st = study();
      const days = Object.keys(st.days).filter((k) => st.days[k].length).length;
      const studiedN = Object.keys(st.studied).length;
      const known = SITE.verses.filter((v) => memState(v.n) === "known").length;
      // the calendar, Sunday to Saturday, from the first day to the end of April
      const [y, m, d] = START.split("-").map(Number), first = new Date(y, m - 1, d);
      let k = addDays(START, -first.getDay()), cells = "", months = "", col = 0, lastM = -1;
      while (k <= END) {
        const [yy, mm] = k.split("-").map(Number);
        if (new Date(yy, mm - 1, +k.slice(8)).getDay() === 0) {
          const mo = mm - 1;
          months += `<span style="grid-column:${++col}">${mo !== lastM ? new Date(yy, mo, 1).toLocaleDateString(undefined, { month: "short" }) : ""}</span>`;
          lastM = mo;
        }
        const n = (st.days[k] || []).length;
        cells += `<i class="${k < START ? "pre" : n >= 3 ? "l3" : n === 2 ? "l2" : n ? "l1" : ""}${k === today ? " today" : ""}${k > today ? " fut" : ""}" title="${k}${n ? ` · ${n} verse${n > 1 ? "s" : ""}` : ""}"></i>`;
        k = addDays(k, 1);
      }
      main.innerHTML = `
        ${pageHead("For Bapa · April 2027", "My Progress", "Every day of study since 26 November 2026 — the verses understood, and the verses learnt by heart.")}
        <section class="read prog">
          <div class="mem-stats">
            <div><b>${days}</b><span>Days of study</span></div>
            <div><b>${streak()}</b><span>Days in a row</span></div>
            <div><b>${studiedN}</b><span>Verses studied</span></div>
            <div><b>${known}</b><span>Memorised</span></div>
          </div>
          <div class="frame prog-cal">
            <p class="eyebrow">The days</p>
            <div class="cal-wrap"><div class="cal-m" style="grid-template-columns:repeat(${col},var(--c))">${months}</div>
            <div class="cal" style="grid-template-columns:repeat(${col},var(--c))">${cells}</div></div>
            <p class="mem-legend"><span class="d l0"></span>No study <span class="d l1"></span>1 verse <span class="d l2"></span>2 <span class="d l3"></span>3 or more</p>
          </div>
          <div class="prog-secs">
            <p class="eyebrow">Through the Shastra</p>
            ${S.map((x) => {
              const tot = x.range[1] - x.range[0] + 1;
              const ns = Array.from({ length: tot }, (_, q) => x.range[0] + q);
              const a = ns.filter((n) => st.studied[n]).length, b = ns.filter((n) => memState(n) === "known").length;
              return `<div class="ps"><div class="ps-h"><span>${secLabel(x)} · ${esc(x.name)}</span><span>${a}/${tot} studied · ${b} memorised</span></div>
                <div class="ps-bar"><i class="a" style="width:${(a / tot) * 100}%"></i><i class="b" style="width:${(b / tot) * 100}%"></i></div></div>`;
            }).join("")}
          </div>
          <div class="frame prog-keep">
            <p class="eyebrow">Keep it safe</p>
            <p>This record lives only on this device, in this browser or home-screen app. Save a backup now and then, and restore it on another device if you ever switch.</p>
            <div class="cta"><button class="btn ghost sm" id="bk">Save a backup</button><label class="btn ghost sm" for="rs">Restore a backup</label><input type="file" id="rs" accept="application/json,.json" hidden></div>
            <p class="prog-msg" id="pm" role="status"></p>
          </div>
        </section>`;
      observe();
    };
    draw();
    main.addEventListener("click", (e) => {
      if (!e.target.closest("#bk")) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(study(), null, 1)], { type: "application/json" }));
      a.download = `atmasiddhi-study-${ymd()}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, { signal: ctl.signal });
    main.addEventListener("change", async (e) => {
      if (e.target.id !== "rs" || !e.target.files[0]) return;
      try {
        const d = JSON.parse(await e.target.files[0].text());
        if (!d || typeof d.days !== "object" || typeof d.mem !== "object") throw 0;
        STUDY = d; study(); saveStudy(); draw(); $("#pm").textContent = "Backup restored.";
      } catch (_) { $("#pm").textContent = "That file isn't a study backup from this site."; }
    }, { signal: ctl.signal });
  }

  // ------------------------------------------------------------------ HOME
  function continueWatching() {
    const list = resumeList().filter((r) => r.href).slice(0, 3);
    if (!list.length) return "";
    return `<section class="cw-sec" id="cw" aria-label="Continue watching">
      <p class="eyebrow">Continue watching</p>
      <div class="cw-list">${list.map((r) => {
        const pct = Math.min(100, Math.round((100 * r.t) / Math.max(1, secs(r.dur || "0"))));
        return `<div class="cw-item">
          <a class="st-invite cw" href="${esc(r.href)}/resume">
            <span class="st-thumb" style="background-image:url(https://i.ytimg.com/vi/${esc(r.yt)}/mqdefault.jpg)"><i></i><span class="cw-bar"><i style="width:${pct}%"></i></span></span>
            <span class="st-iw"><b>${esc(r.kicker)}</b><span class="cw-t">${esc(r.title)}</span><small>Paused at ${clock(r.t)} of ${esc(r.dur)}</small></span><em>▶</em></a>
          <button class="cw-x" type="button" data-cw-x="${esc(r.yt)}" aria-label="Remove ${esc(r.kicker)} from Continue watching" title="Remove">×</button>
        </div>`;
      }).join("")}</div>
    </section>`;
  }
  document.addEventListener("click", (e) => {
    const x = e.target.closest("[data-cw-x]");
    if (!x) return;
    resumeForget(x.dataset.cwX);
    const item = x.closest(".cw-item"), box = $("#cw");
    item && item.remove();
    if (box && !$(".cw-item", box)) box.remove();
  });

  async function home() {
    await getDaily();
    const v1 = SITE.verses[0], v142 = SITE.verses[141], st = SITE.stats;
    const path = SITE.sections.map((s) => `
      <a class="pcard reveal${s.n ? "" : " prelude"}" href="${s.n ? "#/verses/" + s.id : "#/shastra"}">
        <span class="no">${s.n ? "Section " + String(s.n).padStart(2, "0") : "Prelude"}</span>
        <h3>${esc(s.name)}</h3>
        <span class="ia">${esc(s.iast)}</span>
        <span class="meta"><span>${rangeLabel(s)}</span><span>${SITE.episodes.filter((e) => e.section === s.id).length} satsangs</span></span>
      </a>`).join("");
    main.innerHTML = `
      <section class="hero">
        <div class="hero-img"><img src="assets/img/hero.jpg?v=2" width="1398" height="1800" alt="Pujya Gurudevshri seated before a relief of Param Krupalu Dev Shrimad Rajchandraji"></div>
        <div class="wrap"><div class="hero-copy fade-in">
          <p class="eyebrow"><span class="nw">Param Krupalu Dev</span> · <span class="nw">Shrimad Rajchandraji</span></p>
          <h1 class="display"><span>Śrī</span>Ātmasiddhi<br>Śāstra</h1>
          <div class="orn left"><i>◆</i></div>
          <p class="lede">The six spiritual truths of the soul — one hundred and forty-two verses that reveal the path to liberation.</p>
          <div class="homage">
            <p class="gu">${esc(v142.gu[1].replace(/[.]$/, ""))} ॥</p>
            <p>Countless salutations at the Lotus Feet of <b>Param Krupalu Dev</b>, the Enlightened One, the Guru of my Guru, who poured out all one hundred and forty-two verses in a single sitting of about ninety minutes, by lantern light at Nadiad.</p>
          </div>
          <p class="by">Received through the satsangs of <b>Param Pujya Gurudevshri Rakeshji</b>, our beloved <b>Bapaji</b>, and offered at His Lotus Feet — every verse, every note, every answer.</p>
          <div class="cta"><a class="btn" href="#/verse/1">Begin with Verse 1</a><a class="btn ghost" href="#/verses">All 142 verses</a></div>
          ${continueWatching()}
        </div></div>
      </section>

      <section class="section vod-sec-wrap"><div class="read"><div class="frame vod reveal" id="vod" aria-live="polite"></div></div></section>

      <section class="section showcase"><div class="read">
        <p class="vnum reveal">VERSE I · ${esc(v1.title.toUpperCase())}</p>
        <div class="gu-verse gu reveal">${v1.gu.join("<br>")}</div>
        <div class="iast reveal">${v1.iast.join("<br>")}</div>
        ${orn("reveal")}
        <p class="meaning reveal">${esc(v1.short.join(" "))}</p>
        <p class="reveal" style="margin-top:28px"><a class="btn ghost sm" href="#/verse/1">Read Verse 1 with notes</a></p>
      </div></section>

      <section class="wrap"><div class="stats reveal">
        <div class="stat"><b>142</b><span>Verses</span></div>
        <div class="stat"><b>${st.satsangs}</b><span>Satsangs</span></div>
        <div class="stat"><b>${Math.round(st.hours)}</b><span>Hours of discourse</span></div>
        <div class="stat"><b>${st.notePages.toLocaleString()}</b><span>Pages of notes</span></div>
        <div class="stat"><b>${st.questions}</b><span>Questions answered</span></div>
        <div class="stat"><b>${st.quizzes}</b><span>Quizzes</span></div>
      </div></section>

      <section class="section"><div class="wrap center">
        <p class="eyebrow reveal">Ṣaṭpada · Verse 43</p>
        <h2 class="display reveal" style="font-size:clamp(30px,4.6vw,54px)">The Six Fundamental Truths</h2>
        ${orn("reveal")}
        <p class="lede reveal" style="max-width:700px;margin:0 auto">“The soul exists, it is eternal, it is the doer of its karma, it is the enjoyer, liberation exists, and there is a path to liberation.”</p>
        <div class="truths">${TRUTHS.map((t) => `
          <a class="truth reveal" href="#/verses/${t.sec}" style="text-align:left">
            <span class="rn">${t.rn}</span>
            <div class="gu">${t.gu}</div><div class="tl">${t.ia}</div>
            <h3>${t.en}</h3><p>${t.d}</p><div class="rg">${t.r}</div>
          </a>`).join("")}</div>
      </div></section>

      <section class="section" style="padding-top:0"><div class="wrap">
        <div class="center"><p class="eyebrow reveal">The architecture of the Shastra</p>
        <h2 class="display reveal" style="font-size:clamp(30px,4.6vw,54px)">Twelve Movements</h2>${orn("reveal")}</div>
        <div class="path">${path}</div>
      </div></section>

      <section class="trust"><div class="trust-in">
        ${laurel(false)}
        <div class="trust-text">
          <div class="orn reveal"><i>◆</i></div>
          <p class="reveal"><span>Trust Him</span><span>Trust His Timing</span><span>Trust His Ways</span></p>
          <div class="orn reveal"><i>◆</i></div>
        </div>
        ${laurel(true)}
      </div></section>

      <section class="lang-band"><div class="wrap lang-grid">
        <div class="lang-img reveal"><img src="assets/img/books-60.jpg" alt="Shrimad Rajchandraji's Atmasiddhi Shastra in 60 languages — a stack of navy clothbound volumes" loading="lazy"></div>
        <div class="lang-copy">
          <p class="eyebrow reveal">Shrimad Rajchandraji's</p>
          <h2 class="display reveal">Ātmasiddhi Śāstra<small>in sixty languages</small></h2>
          ${orn("left reveal")}
          <p class="lede reveal">Written in a single night at Nadiad for a handful of worthy seekers — the same 142 verses now speak to seekers across the world, each in their own tongue.</p>
          <div class="cta reveal"><a class="btn ghost" href="#/shastra">The story of the Shastra</a></div>
        </div>
      </div></section>

      <section class="section showcase" style="padding-top:20px"><div class="read">
        <p class="vnum reveal">VERSE 142 · THE FINAL SALUTATION</p>
        <div class="gu-verse gu reveal">${v142.gu.join("<br>")}</div>
        <div class="iast reveal">${v142.iast.join("<br>")}</div>
        ${orn("reveal")}
        <p class="meaning reveal">${esc(v142.short.join(" "))}</p>
        <div class="cta reveal" style="justify-content:center"><a class="btn" href="#/reflections">Reflections</a><a class="btn ghost" href="#/quizzes">The Quizzes</a></div>
      </div></section>`;
    await verseOfDay();
  }

  // ------------------------------------------------------------------ THE SHASTRA
  function shastra() {
    const intro = SITE.episodes.filter((e) => e.kind === "intro");
    const st = SITE.stuti || [];
    main.innerHTML = `
      ${pageHead("Param Krupalu Dev · Shrimad Rajchandraji", "The Shastra", "A rare jewel in Gujarati verse — composed out of compassion, in a single sitting, for those who seek only the Self.")}
      <section class="wrap">
        <div class="facts reveal">
          <div class="fact"><b>1896</b><span>22 October · Aso Vad Ekam, V.S. 1952</span></div>
          <div class="fact"><b>Nadiad</b><span>Charotar, Gujarat</span></div>
          <div class="fact"><b>142</b><span>verses in the dohā metre</span></div>
          <div class="fact"><b>One Sitting</b><span>about ninety minutes, by lantern light</span></div>
        </div>
      </section>
      <section class="section" style="padding-bottom:20px"><div class="wrap">
        <figure class="plate reveal">
          <div class="plate-img"><img src="assets/img/nadiad-1896.jpg" alt="Param Krupalu Dev writing Shri Atmasiddhi Shastra at a low desk while Pujya Ambalalbhai holds a lantern, with Pujya Saubhagbhai present in spirit" loading="lazy"></div>
          <figcaption><b>Nadiad · Aso Vad Ekam · 1896</b>Param Krupalu Dev writes the 142 verses in one sitting; Pujya Ambalalbhai holds the lantern; Pujya Saubhagbhai, at whose request it was written, is present in spirit.</figcaption>
        </figure>
      </div></section>
      <section class="section" style="padding-top:30px"><div class="read prose">
        <p class="eyebrow reveal">The name</p>
        <p class="drop reveal"><strong>Shri</strong> marks what is holy: this is not an ordinary book, but sacred scripture written by an Enlightened Master. <strong>Atma</strong> is the soul — eternal, full of knowledge, distinct from body and mind; the whole Shastra turns on it. <strong>Siddhi</strong> is attainment: realising and experiencing the soul directly, free from ignorance and bondage. <strong>Shastra</strong> is a text that teaches truth through reason, example and explanation. Together: <em>the sacred scripture for attaining the Self.</em></p>
        <p class="reveal">Its form is a dialogue. A sincere disciple voices every doubt about the soul — the very doubts that rise in our own minds — and an Enlightened Guru answers each with logic and compassion, until the disciple's own realisation pours out in gratitude.</p>
        <p class="eyebrow reveal" style="margin-top:44px">The worthy receivers</p>
        <div class="trio">
          <div class="reveal"><h3>Saubhagbhai</h3><p>of Sayla — whose humble request led to the composition.</p></div>
          <div class="reveal"><h3>Ambalalbhai</h3><p>of Khambhat — who stood beside Him holding the lantern as He wrote.</p></div>
          <div class="reveal"><h3>Lalluji Muni</h3><p>Shri Laghuraj Swami — on whose birthday, Aso Vad Ekam, it was composed.</p></div>
        </div>
      </div></section>
      ${st.length ? `<section class="section" style="padding-top:0"><div class="read">
        <div class="frame stuti reveal">
          <p class="eyebrow"><span class="nw">Mangalācharaṇ</span> · <span class="nw">by Shri Lalluji Muni</span></p>
          <h2 class="display" style="font-size:clamp(24px,3.4vw,38px)">Patita Jana Pāvanī</h2>${orn()}
          ${st.map((s, i) => `<div class="gu">${s.gu.join("<br>")} ॥${guDigits(i + 1)}॥</div><div class="iast">${s.iast.join("<br>")}</div>${i < st.length - 1 ? orn() : ""}`).join("")}
          <p style="margin:26px 0 0;color:var(--muted);font-size:17px">The scripture is likened to the Ganga that purifies the fallen, brought down — as Bhagiratha brought the river — by the fortunate Saubhagbhai's request; composed by Param Krupalu Dev at Nadiad with Ambalalbhai holding the lamp.</p>
        </div>
      </div></section>` : ""}
      <section class="section book-sec"><div class="wrap book-grid">
        <figure class="book reveal"><img src="assets/img/commentary.jpg" alt="Atmasiddhi Shastra — Six Spiritual Truths of the Soul, concise and complete commentary by Pujya Gurudevshri Rakeshji" loading="lazy"></figure>
        <div>
          <p class="eyebrow reveal">The commentary</p>
          <h2 class="display reveal" style="font-size:clamp(28px,3.8vw,46px)">Six Spiritual Truths of the Soul</h2>
          ${orn("left reveal")}
          <p class="lede reveal">Unveiling its timeless wisdom, Pujya Gurudevshri Rakeshji penned a concise and complete commentary on all 142 verses in English.</p>
          <p class="reveal" style="color:var(--muted)">Each verse is opened word by word, then in meaning, then in the light of practice — the same three movements that shape every verse page here: the word meanings, the short meaning, and the satsang notes.</p>
          <div class="cta reveal"><a class="btn" href="#/verse/1">Begin with Verse 1</a></div>
        </div>
      </div></section>
      <section class="section" style="padding-top:0"><div class="wrap">
        <div class="center"><p class="eyebrow reveal">Before the first verse</p><h2 class="display reveal" style="font-size:clamp(28px,4vw,46px)">The Introductory Satsangs</h2>${orn("reveal")}</div>
        <ul class="ep-list read" style="margin-top:20px">${intro.map(epRow).join("")}</ul>
      </div></section>
      <section class="section" style="padding-top:0"><div class="wrap center">
        <a class="btn reveal" href="#/verses">Enter the 142 verses</a>
      </div></section>`;
  }

  // ------------------------------------------------------------------ VERSES INDEX
  function versesIndex(filter) {
    const active = filter && sec(filter) ? filter : "all";
    main.innerHTML = `
      ${pageHead("Gāthā · 142 verses", "The Verses", "Gujarati, transliteration, word-to-word meaning, the short meaning, the satsang, and the notes taken while listening.")}
      <section class="wrap">
        <div class="toolbar">
          <label class="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
            <input id="q" type="search" placeholder="Search by verse number or word…" autocomplete="off" aria-label="Search verses"></label>
          <div class="chips" id="chips">
            <button class="chip ${active === "all" ? "on" : ""}" data-f="all">All</button>
            ${SITE.sections.filter((s) => s.range).map((s) => `<button class="chip ${active === s.id ? "on" : ""}" data-f="${s.id}">${s.n}. ${esc(s.name.split(" — ")[0])}</button>`).join("")}
          </div>
        </div>
        <div id="vlist"></div>
      </section>`;
    const idx = SITE.verses.map((v) => ({ v, hay: fold([v.n, v.title, ...v.tr, ...v.iast, ...v.short, ...v.words.map((w) => w.join(" "))].join(" ")) }));
    let f = active;
    const draw = () => {
      const q = fold($("#q").value.trim());
      const groups = SITE.sections.filter((s) => s.range && (f === "all" || f === s.id)).map((s) => {
        const vs = idx.filter((x) => x.v.section === s.id && (!q || (/^\d+$/.test(q) ? String(x.v.n) === q : x.hay.includes(q)))).map((x) => x.v);
        if (!vs.length) return "";
        return `<div class="sec-block">
          <div class="sec-title"><span class="no">${secLabel(s)}</span><h2>${esc(s.name)}</h2><span class="ia">${esc(s.iast)}</span><span class="r">${rangeLabel(s)}</span></div>
          <div class="vgrid">${vs.map((v) => `<a class="vcard" href="#/verse/${v.n}"><div class="n">${v.n}<small>VERSE</small></div><div><h3>${esc(v.title)}</h3><p>${esc(v.tr[0] || "")}</p></div></a>`).join("")}</div>
        </div>`;
      }).join("");
      $("#vlist").innerHTML = groups || `<p class="empty">No verse matches “${esc($("#q").value)}”.</p>`;
    };
    $("#q").addEventListener("input", draw);
    $("#chips").addEventListener("click", (e) => {
      const b = e.target.closest(".chip"); if (!b) return;
      f = b.dataset.f; $$(".chip").forEach((c) => c.classList.toggle("on", c === b));
      history.replaceState(null, "", f === "all" ? "#/verses" : `#/verses/${f}`);
      draw();
    });
    draw();
  }

  // ------------------------------------------------------------------ VERSE PAGE
  function versePage(n, tab, go) {
    const v = SITE.verses[n - 1];
    if (!v) return notFound();
    if (tab === "study" || tab === "watch") return verseStudy(n, go);
    const s = sec(v.section);
    const prev = SITE.verses[n - 2], next = SITE.verses[n];
    tab = ["meaning", "notes", "watch"].includes(tab) ? tab : "meaning";
    main.innerHTML = `
      <section class="vhead fade-in"><div class="wrap">
        <div class="crumbs"><a href="#/verses">Verses</a> · <a href="#/verses/${s.id}">${secLabel(s)} · ${esc(s.name)}</a></div>
        <div class="big display">${n}</div>
        <h1>${esc(v.title)}</h1>
        ${orn()}
        <div class="verse-card">
          <div class="gu">${v.gu.join("<br>")}&nbsp;<span class="nw">॥${guDigits(n)}॥</span></div>
          <div class="iast">${v.iast.join("<br>")}</div>
          <div class="tr">${v.tr.map(esc).join("<br>")}</div>
        </div>
      </div></section>
      <div class="read">
        <div class="tabs" role="tablist">
          <button class="tab" role="tab" data-t="meaning">Meaning</button>
          <button class="tab" role="tab" data-t="notes">Satsang Notes</button>
          <button class="tab" role="tab" data-t="watch">Watch &amp; Read</button>
        </div>
        <div class="panel" id="p-meaning">
          ${v.link.length ? `<h2>The Link · Sambandh</h2><ol class="link-list">${v.link.map((l) => `<li>${esc(l)}</li>`).join("")}</ol>` : ""}
          <h2>Word to Word · Śabdārth</h2>
          <table class="words"><tbody>${v.words.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join("")}</tbody></table>
          <h2>Short Meaning</h2>
          <blockquote class="short">${v.short.map((x) => `<p>${esc(x)}</p>`).join("")}</blockquote>
          <p style="margin-top:34px;text-align:center"><button class="btn ghost sm" data-go="notes">Read my satsang notes →</button></p>
        </div>
        <div class="panel" id="p-notes" hidden></div>
        <div class="panel" id="p-watch" hidden>
          ${videoBox(v.yt, `Verse ${n} · ${v.dur}`, { href: `#/verse/${n}/study`, kicker: `Verse ${n}`, title: v.title, dur: v.dur })}
          <p style="text-align:center;margin-top:18px;color:var(--muted);font-size:16px">Satsang by Pujya Gurudevshri · <a href="https://www.youtube.com/watch?v=${v.yt}&list=${SITE.playlist}" target="_blank" rel="noopener">Open on YouTube</a></p>
        </div>
        <nav class="pager">
          ${prev ? `<a href="#/verse/${prev.n}"><small>← Verse ${prev.n}</small><span>${esc(prev.title)}</span></a>` : `<span class="ph"></span>`}
          ${next ? `<a class="next" href="#/verse/${next.n}"><small>Verse ${next.n} →</small><span>${esc(next.title)}</span></a>` : `<a class="next" href="#/reflections"><small>Complete →</small><span>Reflections</span></a>`}
        </nav>
      </div>`;
    let notesLoaded = false;
    const show = (t, push) => {
      $$(".tab").forEach((b) => { b.classList.toggle("on", b.dataset.t === t); b.setAttribute("aria-selected", b.dataset.t === t); });
      ["meaning", "notes", "watch"].forEach((k) => ($(`#p-${k}`).hidden = k !== t));
      if (t === "notes" && !notesLoaded) {
        notesLoaded = true;
        v.notes ? renderNotes($("#p-notes"), `v${n}`).then(() => $("#p-notes").insertAdjacentHTML("afterbegin", studyInvite(`#/verse/${n}/study`, v.yt))) : ($("#p-notes").innerHTML = `<p class="empty">No notes for this verse.</p>`);
      }
      if (push) {
        history.replaceState(null, "", `#/verse/${n}${t === "meaning" ? "" : "/" + t}`);
        const top = $(".tabs").getBoundingClientRect().top + scrollY - 70;
        if (scrollY > top) window.scrollTo({ top, behavior: "smooth" });
      }
    };
    $(".tabs").addEventListener("click", (e) => { const b = e.target.closest(".tab"); if (!b) return; if (b.dataset.t === "watch") location.hash = `#/verse/${n}/study`; else show(b.dataset.t, true); });
    $("[data-go]").addEventListener("click", () => show("notes", true));
    show(tab, false);
  }

  // ------------------------------------------------------------------ WATCH & READ — the satsang and my notes side by side
  const studyInvite = (href, yt) => { const r = resumeAt(yt); return `<a class="st-invite" href="${href}${r ? "/resume" : ""}">
      <span class="st-thumb" style="background-image:url(https://i.ytimg.com/vi/${yt}/mqdefault.jpg)"><i></i></span>
      <span class="st-iw"><b>Watch &amp; Read</b><small>${r ? `Continue the satsang from ${clock(r.t)}, beside these notes` : "Play the satsang beside these notes"}</small></span><em>→</em></a>`; };
  const tsSecs = (t) => t.split(":").map(Number).reduce((a, b) => a * 60 + b, 0);
  function verseStudy(n, go) {
    const v = SITE.verses[n - 1], s = sec(v.section), prev = SITE.verses[n - 2], next = SITE.verses[n];
    return studyView({
      yt: v.yt, dur: v.dur, note: v.notes ? `v${n}` : null, href: `#/verse/${n}/study`, resume: go === "resume",
      crumbs: `<a href="#/verses/${s.id}">${secLabel(s)} · ${esc(s.name)}</a>`,
      kicker: `Verse ${n}`, title: v.title,
      verse: `<div class="gu">${v.gu.join("<br>")}</div><div class="tr">${v.tr.map(esc).join("<br>")}</div>`,
      back: `#/verse/${n}`, backLabel: "Meaning & word to word",
      prev: prev && { href: `#/verse/${prev.n}/study`, label: `Verse ${prev.n}` },
      next: next && { href: `#/verse/${next.n}/study`, label: `Verse ${next.n}` },
    });
  }
  function satsangStudy(i, go) {
    const e = SITE.episodes[i], s = sec(e.section);
    const hop = (x) => x && { href: x.kind === "verse" ? `#/verse/${x.n}/study` : `#/satsang/${x.id}/study`, label: x.label };
    return studyView({
      yt: e.yt, dur: e.dur, note: e.notes ? e.id : null, href: `#/satsang/${e.id}/study`, resume: go === "resume",
      crumbs: `<a href="#/satsangs">Satsangs</a> · ${secLabel(s)}`,
      kicker: e.label, title: e.title, verse: "",
      back: `#/satsang/${e.id}`, backLabel: "The satsang page",
      prev: hop(SITE.episodes[i - 1]), next: hop(SITE.episodes[i + 1]),
    });
  }
  async function studyView(o) {
    document.body.classList.add("studying");
    const meta = { href: o.href, kicker: o.kicker, title: o.title, dur: o.dur };
    let saved = resumeAt(o.yt);
    main.innerHTML = `
      <section class="study fade-in">
        <aside class="st-side">
          <div class="st-stick">
            <div class="video st-player" id="stPlayer" data-yt="${o.yt}" style="background-image:url(https://i.ytimg.com/vi/${o.yt}/hqdefault.jpg)">
              <button class="play" id="stPlay" aria-label="${saved ? `Resume the satsang from ${clock(saved.t)}` : "Play the satsang"}"><i></i></button>
              ${saved ? `<div class="vmeta"><span class="vresume">Resume from ${clock(saved.t)}</span></div>` : ""}
            </div>
            <div class="st-bar">
              <span class="st-now" id="stNow">${esc(o.kicker)} · ${saved ? `paused at ${clock(saved.t)} / ` : ""}${o.dur}</span>
              ${saved ? `<button class="st-btn" id="stOver" title="Play this satsang from the beginning">Start over</button>` : ""}
              <button class="st-btn" id="stMini" aria-pressed="false" title="Shrink the video and keep listening">Listen only</button>
              <a class="st-btn" href="https://www.youtube.com/watch?v=${o.yt}" data-ytopen="${o.yt}" target="_blank" rel="noopener" title="Carry on in the YouTube app, from this moment">YouTube ↗</a>
            </div>
          </div>
          <div class="st-info">
            <div class="crumbs">${o.crumbs}</div>
            <p class="st-kicker">${esc(o.kicker)} · Watch &amp; Read</p>
            <h1 class="st-title">${esc(o.title)}</h1>
            ${o.verse ? `<div class="st-verse">${o.verse}</div>` : ""}
            <div class="st-follow" id="stFollow" hidden><label><input type="checkbox" id="stFollowOn" checked> <span>Follow along — the notes scroll with the video</span></label><button class="linkish" id="stUnpin" type="button" hidden>Undo my timing fixes</button></div>
            <nav class="st-toc" id="stToc" aria-label="Contents of the notes"></nav>
            <div class="st-links">
              <a href="${o.back}">← ${esc(o.backLabel)}</a>
              <span>${o.prev ? `<a href="${o.prev.href}">‹ ${esc(o.prev.label)}</a>` : ""}${o.next ? `<a href="${o.next.href}">${esc(o.next.label)} ›</a>` : ""}</span>
            </div>
          </div>
        </aside>
        <div class="st-main">
          <div class="st-tabs" role="tablist" aria-label="Notes">
            <button class="st-tab" role="tab" data-pane="read" aria-selected="true">Study notes</button>
            <button class="st-tab" role="tab" data-pane="mine" aria-selected="false">My notes<i class="st-dot" id="stDot" hidden></i></button>
          </div>
          <div class="st-notes" id="stNotes" role="tabpanel"><p class="loading">Opening the notes…</p></div>
          <div class="st-mine" id="stMine" role="tabpanel" hidden></div>
          <div class="st-resync" id="stResync" hidden>
            <span>You scrolled away</span>
            <button type="button" data-a="back">Back to <i>the </i>video</button>
            <button type="button" data-a="here" title="The part of the notes at the top of the screen is what is being said now"><i>The </i>video is here</button>
          </div>
        </div>
      </section>`;

    // ---- the player: YouTube in the mini player, spoken to by postMessage so the notes can seek it and follow it
    const box = $("#stPlayer");
    const mine = () => dock.yt === o.yt;
    let playing = mine() && dock.playing;
    const start = (at = 0) => { dock.play(o.yt, meta, at, box); box.classList.add("on"); };
    if (mine()) box.classList.add("on"); // it was already playing (in the corner) — it simply comes back here
    $("#stPlay").addEventListener("click", () => start(saved ? saved.t : 0));
    const over = $("#stOver");
    if (over) over.addEventListener("click", () => { resumeForget(o.yt); saved = null; over.remove(); start(0); });
    if (o.resume) {
      history.replaceState(null, "", o.href); // a refresh shouldn't jump again
      if (saved && !mine()) start(saved.t);
    }
    let nowT = saved ? saved.t : 0; // where the video is, for stamping my notes
    myNotes(o, () => nowT, (t) => start(t));
    $("#stMini").addEventListener("click", (e) => {
      const on = $(".study").classList.toggle("mini");
      e.currentTarget.setAttribute("aria-pressed", on);
      e.currentTarget.textContent = on ? "Show video" : "Listen only";
    });

    // ---- the notes
    const html = o.note ? await getNote(o.note) : "";
    const notesEl = $("#stNotes");
    if (!notesEl || !document.body.classList.contains("studying")) return;
    notesEl.innerHTML = html ? `<article class="notes">${html}</article>` : `<p class="empty">There are no written notes for this satsang — the video is here to watch.</p>`;
    const heads = $$(".notes h3", notesEl);
    heads.forEach((h, i) => (h.id = `n${i}`));
    $("#stToc").innerHTML = heads.length ? `<p>In these notes</p>` + heads.map((h, i) => {
      const t = h.textContent.replace(/^\s*[\d.\)]+\s*/, "").replace(/^[\d:–-]+\s*—\s*/, "").trim();
      return `<a href="#" data-jump="n${i}" title="${esc(t)}">${esc(t)}</a>`;
    }).join("") : "";

    // which part of the notes am I reading → light it up in the contents
    if (heads.length) {
      const links = $$("#stToc a");
      const io = new IntersectionObserver((ents) => {
        ents.forEach((en) => { if (en.isIntersecting) links.forEach((a) => a.classList.toggle("on", a.dataset.jump === en.target.id)); });
      }, { rootMargin: "-20% 0px -70% 0px" });
      heads.forEach((h) => io.observe(h));
      ctl.signal.addEventListener("abort", () => io.disconnect());
    }

    // ---- follow along: every heading in the notes gets its place in the video, and the notes scroll with the satsang.
    // Time marks written in the notes ("0:40–1:11 — …", "(0:10–0:28)") are exact. The rest are estimated from how much
    // there is to read between them, and can be corrected: scroll to where the speaker really is and tap "The video is here".
    const art = $(".notes", notesEl), secs = [];
    const MARK = /(?:^|\()\s*(\d{1,2}:\d{2}(?::\d{2})?)\s*[–-]/;
    if (art) [...art.children].forEach((el) => {
      const m = /^H[345]$/.test(el.tagName) && el.textContent.match(MARK);
      if (/^H[34]$/.test(el.tagName) || m || !secs.length) secs.push({ h: /^H[345]$/.test(el.tagName) ? el : null, els: [], w: 0, mark: m ? tsSecs(m[1]) : null, label: m ? m[1] : null });
      const s = secs[secs.length - 1];
      s.els.push(el); s.w += el.textContent.length;
    });
    secs.forEach((s) => (s.w = Math.max(s.w, 60)));
    const SY_KEY = "atmasiddhi.sync.v1";
    const syLoad = () => { try { return JSON.parse(store.get(SY_KEY)) || {}; } catch (_) { return {}; } };
    const sySave = (d) => store.set(SY_KEY, JSON.stringify(d));
    let D = tsSecs(o.dur || "0") || 0; // how long the video is; YouTube tells us exactly once it plays
    function retime() {
      const pins = syLoad()[o.yt] || {};
      // the fixed points: my own corrections first, then the notes' written marks wherever they agree with them
      const fx = secs.map((s, i) => (pins[i] != null ? { i, t: +pins[i] } : null)).filter(Boolean);
      secs.forEach((s, i) => {
        if (s.mark == null || pins[i] != null) return;
        const b = fx.filter((a) => a.i < i).pop(), a = fx.find((x) => x.i > i);
        if ((!b || b.t < s.mark) && (!a || a.t > s.mark)) { fx.push({ i, t: s.mark }); fx.sort((x, y) => x.i - y.i); }
      });
      const cum = []; let c = 0;
      secs.forEach((s, i) => { cum[i] = c; c += s.w; });
      const last = fx[fx.length - 1], endT = Math.max(D, last ? last.t + 30 : 0);
      secs.forEach((s, i) => {
        const f = fx.find((a) => a.i === i);
        s.pin = pins[i] != null;
        if (f) { s.t = f.t; s.est = false; return; }
        const b = fx.filter((a) => a.i < i).pop(), a = fx.find((x) => x.i > i);
        const c0 = b ? cum[b.i] : 0, t0 = b ? b.t : 0, c1 = a ? cum[a.i] : c, t1 = a ? a.t : endT;
        s.t = t0 + (t1 - t0) * (cum[i] - c0) / Math.max(c1 - c0, 1);
        s.est = true;
      });
      secs.forEach((s, i) => {
        if (!s.h) return;
        let b = $(".ts", s.h);
        if (!b) { s.h.insertAdjacentHTML("afterbegin", `<button class="ts" data-i="${i}"></button> `); b = $(".ts", s.h); }
        const shown = s.label && !s.pin ? s.label : clock(s.t);
        b.classList.toggle("est", s.est);
        b.textContent = `${s.est ? "≈" : "▶"} ${shown}`;
        b.title = s.est ? `Play from about ${clock(s.t)} (estimated — tap “The video is here” to correct it)` : `Play from ${clock(s.t)}`;
      });
      $("#stUnpin").hidden = !Object.keys(pins).length;
    }
    const canFollow = secs.length && (D || secs.some((s) => s.mark != null));
    if (canFollow) { retime(); $("#stFollow").hidden = false; }
    const followOn = $("#stFollowOn");
    followOn.checked = !syLoad().off;
    followOn.addEventListener("change", () => { const d = syLoad(); d.off = !followOn.checked; sySave(d); held = false; });

    // where the video is now, ticking smoothly between YouTube's messages
    let lastT = nowT, lastAt = performance.now(), rate = 1, curI = -1, held = false, toast = 0;
    const tNow = () => (playing ? lastT + (performance.now() - lastAt) / 1000 * rate : lastT);
    const at = (t) => { let k = -1; secs.forEach((s, i) => { if (s.t <= t + 0.5) k = i; }); return Math.max(k, 0); };
    const stickH = () => (innerWidth < 1000 ? $(".st-stick").getBoundingClientRect().bottom : $(".st-tabs").getBoundingClientRect().bottom);
    const pill = $("#stResync");
    document.body.appendChild(pill); // fixed to the screen, so it lives outside the page's fade-in transform
    ctl.signal.addEventListener("abort", () => pill.remove());
    function target(t) {
      // the line being spoken sits just under the player: a section's heading at its start, its end as the next one begins
      const i = at(t), s = secs[i], n = secs[i + 1];
      const t1 = n ? n.t : Math.max(D, s.t + 1), f = Math.min(Math.max((t - s.t) / Math.max(t1 - s.t, 1), 0), 1);
      const top = s.els[0].getBoundingClientRect().top + scrollY;
      const bot = n ? n.els[0].getBoundingClientRect().top + scrollY : s.els[s.els.length - 1].getBoundingClientRect().bottom + scrollY;
      const y = top + f * (bot - top) - stickH() - 14;
      return Math.min(Math.max(y, 0), document.documentElement.scrollHeight - innerHeight);
    }
    function frame() {
      if (ctl.signal.aborted) return;
      requestAnimationFrame(frame);
      if (!canFollow || !mine() || !dock.started) { pill.hidden = true; return; }
      const t = tNow(), i = at(t);
      if (i !== curI) {
        if (secs[curI]) secs[curI].els.forEach((el) => el.classList.remove("now", "speaking"));
        curI = i;
        secs[i].els.forEach((el) => el.classList.add(el === secs[i].h ? "speaking" : "now"));
      }
      const live = followOn.checked && !notesEl.hidden;
      pill.hidden = !(live && held);
      if (!live || held) return;
      if (!playing) return; // paused: the page stays where it is
      const d = target(t) - scrollY;
      if (Math.abs(d) < 1) return;
      scrollTo({ top: scrollY + (Math.abs(d) > 3 ? d * 0.14 : d), behavior: "instant" }); // glide to a new place, then keep pace with the speaker
    }
    requestAnimationFrame(frame);

    // my own scrolling takes over: following waits until I tap "Back to the video" (or play from a heading)
    const hold = () => { if (canFollow && playing && followOn.checked && !notesEl.hidden) held = true; };
    const sig = { signal: ctl.signal, passive: true };
    addEventListener("wheel", (e) => { if (!(innerWidth >= 1000 && e.target.closest(".st-side"))) hold(); }, sig); // the contents beside the notes scroll on their own
    addEventListener("touchmove", (e) => { if (!e.target.closest(".st-stick, .vdock, .st-toc")) hold(); }, sig);
    addEventListener("keydown", (e) => { if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End| )$/.test(e.key) && !e.target.closest("input, textarea, button")) hold(); }, sig);
    addEventListener("pointerdown", (e) => { if (e.target === document.documentElement) hold(); }, sig); // the scrollbar
    $("#stToc").addEventListener("click", (e) => { if (e.target.closest("[data-jump]")) hold(); });
    pill.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.a === "here") {
        // the part at the reading line is what is being said now
        const line = stickH() + (innerHeight - stickH()) * 0.25;
        let i = 0;
        secs.forEach((s, k) => { if (s.els[0].getBoundingClientRect().top <= line) i = k; });
        const t = tNow(), d = syLoad(), p = (d[o.yt] = d[o.yt] || {});
        Object.keys(p).forEach((k) => { if ((+k < i && p[k] >= t) || (+k > i && p[k] <= t)) delete p[k]; });
        p[i] = Math.round(t);
        sySave(d); retime();
        clearTimeout(toast);
        $("#stNow").textContent = `${o.kicker} · notes set to ${clock(t)} from here`;
        toast = setTimeout(() => (toast = 0), 2500);
      }
      held = false;
    });
    $("#stUnpin").addEventListener("click", () => { const d = syLoad(); delete d[o.yt]; sySave(d); retime(); curI = -1; });
    notesEl.addEventListener("click", (e) => {
      const b = e.target.closest(".ts");
      if (!b) return;
      const s = secs[+b.dataset.i];
      start(s.t);
      lastT = s.t; lastAt = performance.now(); held = false;
      if (!followOn.checked) scrollTo({ top: s.h.getBoundingClientRect().top + scrollY - stickH() - 12, behavior: "smooth" });
    });

    dock.on((info) => {
      if (!mine()) { if (info.closed) box.classList.remove("on"); return; }
      if (typeof info.playerState === "number") { playing = info.playerState === 1; lastT = tNow(); lastAt = performance.now(); }
      if (typeof info.playbackRate === "number" && info.playbackRate > 0) rate = info.playbackRate;
      if (typeof info.duration === "number" && info.duration > 1 && Math.abs(info.duration - D) > 2) { D = info.duration; if (canFollow) retime(); }
      if (typeof info.currentTime !== "number") return;
      nowT = lastT = info.currentTime; lastAt = performance.now();
      if (!toast) $("#stNow").textContent = `${o.kicker} · ${clock(nowT)} / ${o.dur}`;
    }, ctl.signal);
  }

  // ---- my own notes, written while the satsang plays: one page of writing per video, kept on this device
  const MN_KEY = "atmasiddhi.mynotes.v1";
  const mnLoad = () => { try { const d = JSON.parse(store.get(MN_KEY)); if (d && d.n) return d; } catch (_) { /* fresh start */ } return { tab: "read", n: {} }; };
  const mnSave = (d) => store.set(MN_KEY, JSON.stringify(d));
  const MN_STAMP = /\[(\d{1,2}:\d{2}(?::\d{2})?)\][ \t]*([^\n]*)/g;
  function myNotes(o, nowT, seek) {
    const pane = $("#stMine"), read = $("#stNotes"), tabs = $$(".st-tab"), sig = { signal: ctl.signal };
    const mine = () => mnLoad().n[o.yt];
    pane.innerHTML = `
      <p class="mn-lead">Your own notes for this satsang. They are saved on this device as you type.</p>
      <div class="mn-tools">
        <button class="st-btn mn-stamp" id="mnStamp" type="button" title="Put the moment the video is at into your notes">＋ Mark <b id="mnAt">${clock(nowT())}</b></button>
        <span class="mn-saved" id="mnSaved" aria-live="polite"></span>
        <button class="st-btn" id="mnDown" type="button" title="Download these notes as a text file">Download</button>
      </div>
      <textarea id="mnText" spellcheck="true" placeholder="Write as you listen…&#10;&#10;Tap “Mark” to note the moment in the satsang, like [12:40]. Each mark becomes a button below that plays from there."></textarea>
      <div class="mn-moments" id="mnMoments"></div>`;
    const ta = $("#mnText"), at = $("#mnAt"), dot = $("#stDot");
    ta.value = (mine() || {}).text || "";
    const grow = () => { ta.style.height = "auto"; ta.style.height = Math.max(ta.scrollHeight + 2, 260) + "px"; };
    const moments = () => {
      const ms = [...ta.value.matchAll(MN_STAMP)];
      $("#mnMoments").innerHTML = ms.length ? `<p>Moments you marked</p>` + ms.map((m) =>
        `<button class="mn-m" type="button" data-t="${tsSecs(m[1])}" title="Play from ${m[1]}"><b>▶ ${m[1]}</b>${m[2].trim() ? ` ${esc(m[2].trim().slice(0, 60))}` : ""}</button>`).join("") : "";
      dot.hidden = !ta.value.trim();
    };
    let tmr = 0;
    const save = () => {
      clearTimeout(tmr);
      const d = mnLoad();
      if (ta.value.trim()) d.n[o.yt] = { text: ta.value, title: `${o.kicker} · ${o.title}`, href: o.href, at: new Date().toISOString() };
      else delete d.n[o.yt];
      mnSave(d);
      $("#mnSaved").textContent = "Saved";
    };
    ta.addEventListener("input", () => { $("#mnSaved").textContent = ""; clearTimeout(tmr); tmr = setTimeout(save, 400); grow(); moments(); });
    ta.addEventListener("blur", save);
    ctl.signal.addEventListener("abort", () => { if (tmr) save(); });
    addEventListener("pagehide", save, sig);

    $("#mnStamp").addEventListener("mousedown", (e) => e.preventDefault()); // keep the cursor where it was
    $("#mnStamp").addEventListener("click", () => {
      const v = ta.value, a = ta.selectionStart ?? v.length, b = ta.selectionEnd ?? a;
      const before = v.slice(0, a), lead = before && !before.endsWith("\n") ? "\n" : "";
      const ins = `${lead}[${clock(nowT())}] `;
      ta.value = before + ins + v.slice(b);
      ta.focus(); ta.selectionStart = ta.selectionEnd = a + ins.length;
      ta.dispatchEvent(new Event("input"));
    });
    $("#mnDown").addEventListener("click", () => {
      save();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([`${o.kicker} — ${o.title}\nhttps://www.youtube.com/watch?v=${o.yt}\n\n${ta.value}\n`], { type: "text/plain" }));
      a.download = `my-notes-${o.kicker.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.txt`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });
    $("#mnMoments").addEventListener("click", (e) => { const b = e.target.closest(".mn-m"); if (b) seek(+b.dataset.t); });
    const tick = setInterval(() => { if (!pane.hidden) at.textContent = clock(nowT()); }, 500);
    ctl.signal.addEventListener("abort", () => clearInterval(tick));

    const show = (p, remember) => {
      tabs.forEach((t) => { const on = t.dataset.pane === p; t.classList.toggle("on", on); t.setAttribute("aria-selected", on); });
      read.hidden = p !== "read"; pane.hidden = p !== "mine";
      document.body.classList.toggle("st-writing", p === "mine");
      if (p === "mine") { grow(); at.textContent = clock(nowT()); }
      if (remember) { const d = mnLoad(); d.tab = p; mnSave(d); }
    };
    tabs.forEach((t) => t.addEventListener("click", () => {
      show(t.dataset.pane, true);
      const top = $(".st-tabs").getBoundingClientRect().top;
      if (top < 0 || top > innerHeight * .6) scrollTo({ top: top + scrollY - (innerWidth < 1000 ? $(".st-stick").getBoundingClientRect().bottom : 90) - 8, behavior: "smooth" });
    }));
    $("#stToc").addEventListener("click", (e) => { if (e.target.closest("[data-jump]") && read.hidden) show("read", true); });
    moments();
    show(!o.note || mnLoad().tab === "mine" ? "mine" : "read");
  }

  // ------------------------------------------------------------------ SATSANGS
  function epHref(e) { return e.kind === "verse" ? `#/verse/${e.n}/notes` : `#/satsang/${e.id}`; }
  function epRow(e) {
    return `<li><a class="ep" href="${epHref(e)}"><span class="lb">${esc(e.label)}</span><span class="t">${esc(e.title)}${e.notes ? `<span class="badge">NOTES</span>` : ""}</span><span class="d">${e.dur}</span></a></li>`;
  }
  function satsangs() {
    const st = SITE.stats;
    main.innerHTML = `
      ${pageHead("Pujya Gurudevshri · Jñāna Yajña", "The Satsangs", `${st.satsangs} discourses, ${Math.round(st.hours)} hours — in the order they were heard, each with its notes.`)}
      <section class="wrap">${SITE.sections.map((s) => {
        const eps = SITE.episodes.filter((e) => e.section === s.id);
        const t = eps.reduce((a, e) => a + secs(e.dur), 0);
        return `<div class="sec-block reveal">
          <div class="sec-title"><span class="no">${secLabel(s)}</span><h2>${esc(s.name)}</h2><span class="r">${eps.length} satsangs · ${hrs(t)} hrs</span></div>
          <ul class="ep-list">${eps.map(epRow).join("")}</ul></div>`;
      }).join("")}
        <p class="center reveal" style="margin-top:50px"><a class="btn ghost" href="https://www.youtube.com/playlist?list=${SITE.playlist}" target="_blank" rel="noopener">Open the full playlist on YouTube</a></p>
      </section>`;
  }
  function satsangPage(id, mode, go) {
    const i = SITE.episodes.findIndex((e) => e.id === id);
    const e = SITE.episodes[i];
    if (!e) return notFound();
    if (e.kind === "verse") return versePage(e.n, mode === "study" ? "study" : "notes", go);
    if (mode === "study") return satsangStudy(i, go);
    const s = sec(e.section), prev = SITE.episodes[i - 1], next = SITE.episodes[i + 1];
    main.innerHTML = `
      <section class="vhead fade-in"><div class="wrap">
        <div class="crumbs"><a href="#/satsangs">Satsangs</a> · ${secLabel(s)} · ${esc(s.name)}</div>
        <p class="eyebrow" style="margin-top:22px">${esc(e.label)}</p>
        <h1 class="display" style="font-size:clamp(30px,5vw,58px)">${esc(e.title)}</h1>
        ${orn()}
      </div></section>
      <div class="read">
        ${e.notes ? studyInvite(`#/satsang/${e.id}/study`, e.yt) : ""}
        ${videoBox(e.yt, `${e.label} · ${e.dur}`, { href: `#/satsang/${e.id}/study`, kicker: e.label, title: e.title, dur: e.dur })}
        <div class="panel" id="p-notes"></div>
        <nav class="pager">
          ${prev ? `<a href="${epHref(prev)}"><small>← ${esc(prev.label)}</small><span>${esc(prev.title)}</span></a>` : `<span class="ph"></span>`}
          ${next ? `<a class="next" href="${epHref(next)}"><small>${esc(next.label)} →</small><span>${esc(next.title)}</span></a>` : `<span class="ph"></span>`}
        </nav>
      </div>`;
    e.notes ? renderNotes($("#p-notes"), e.id) : ($("#p-notes").innerHTML = `<p class="empty">The notes for this satsang are included with the neighbouring session.</p>`);
  }

  // ------------------------------------------------------------------ QUIZZES
  function quizMeta(q) {
    const ss = q.sections.map(sec);
    const nm = { s10a: "Part A · Verses 92 – 107", s10b: "Part B · Verses 108 – 118" }[q.id];
    const title = q.id === "intro" ? "An Introduction to the Shastra" : q.id === "s45" ? "Naming the Truths & The Soul Exists" : ss[0].name.replace(/^.*? — /, "");
    const no = q.id === "intro" ? "Introduction" : q.id === "s45" ? "Sections 4 & 5" : `Section ${ss[0].n}${q.id === "s10a" ? " · A" : q.id === "s10b" ? " · B" : ""}`;
    const range = nm || (q.id === "s45" ? "Verses 43 – 58" : rangeLabel(ss[0]));
    return { title, no, range, count: q.parts.reduce((a, p) => a + p.items.length, 0) };
  }
  const noMarks = (t) => String(t).replace(/\s*\(\s*\d+\s*marks?(\s*each)?\s*\)/i, "").trim();
  // Two ways into every page of questions: the written answers, or a blank page to answer oneself.
  const modeSwitch = (practice, read) => `<div class="center"><div class="mode" role="group" aria-label="View"><button data-m="practice" class="on" aria-pressed="true">${practice}</button><button data-m="read" aria-pressed="false">${read}</button></div></div>`;
  function bindMode() {
    document.body.classList.add("practice");
    $(".mode").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      document.body.classList.toggle("practice", b.dataset.m === "practice");
      $$(".mode button").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
    });
    main.addEventListener("input", (e) => { const t = e.target.closest("textarea[data-k]"); if (t) store.set(t.dataset.k, t.value); }, { signal: ctl.signal });
  }
  async function quizIndex() {
    main.innerHTML = `${pageHead("Subjective assessments", "The Quizzes", "At the close of every section — questions to answer in one's own words. These are the answers that were written.")}<section class="wrap"><p class="loading">Loading…</p></section>`;
    const Q = await getQuiz();
    $("section.wrap", main).innerHTML = `<div class="qgrid">${Q.quizzes.map((q) => {
      const m = quizMeta(q);
      return `<a class="qcard reveal" href="#/quiz/${q.id}"><span class="no">${m.no}</span><h3>${esc(m.title)}</h3><p>${m.range}</p>
        <span class="meta"><span>${m.count} questions</span>${q.date ? `<span>${fmtDate(q.date)}</span>` : ""}</span></a>`;
    }).join("")}
      <a class="qcard reveal" href="#/quiz/bonus" style="background:linear-gradient(165deg,rgba(214,180,108,.16),rgba(8,20,48,.5))"><span class="no">Section 12 · Bonus</span><h3>Connect the Verses</h3><p>Two hints, one Gujarati word — from the Conclusion</p>
        <span class="meta"><span>${Q.bonus.items.length} puzzles</span><span>Interactive</span></span></a>
    </div>`;
    observe();
  }
  async function quizPage(id) {
    main.innerHTML = `<p class="loading" style="padding-top:160px">Loading…</p>`;
    const Q = await getQuiz();
    if (id === "bonus") return bonusPage(Q.bonus);
    const qi = Q.quizzes.findIndex((q) => q.id === id), q = Q.quizzes[qi];
    if (!q) return notFound();
    const m = quizMeta(q), next = Q.quizzes[qi + 1];
    let k = 0;
    main.innerHTML = `
      ${pageHead(`${m.no} · ${m.range}`, esc(m.title), `${m.count} questions${q.date ? ` · submitted ${fmtDate(q.date)}` : ""}`)}
      <section class="read">
        ${modeSwitch("Enter the Inquiry", "The Seeker’s Pen")}
        ${q.parts.map((p) => `
          <div class="qpart"><div class="qpart-h"><h2>${esc(noMarks(p.title))}</h2></div>
          ${p.items.map((it) => { k++; const key = `asq:${q.id}:${k}`; return `
            <div class="qa" data-k="${key}">
              <div class="q"><b>${String(k).padStart(2, "0")}</b><span>${it.q}</span></div>
              <div class="practice"><textarea data-k="${key}" placeholder="Write your own answer… (saved in this browser)">${esc(store.get(key) || "")}</textarea><button class="btn ghost sm reveal-btn">Unveil my answer</button></div>
              <div class="a"><span class="who">MY ANSWER</span>${it.a.map((x) => `<p>${x}</p>`).join("")}</div>
            </div>`; }).join("")}
          </div>`).join("")}
        <nav class="pager">
          <a href="#/quizzes"><small>← All quizzes</small><span>The Quizzes</span></a>
          ${next ? `<a class="next" href="#/quiz/${next.id}"><small>Next →</small><span>${esc(quizMeta(next).no)}</span></a>` : `<a class="next" href="#/quiz/bonus"><small>Next →</small><span>Connect the Verses</span></a>`}
        </nav>
      </section>`;
    bindMode();
    main.addEventListener("click", (e) => { const b = e.target.closest(".reveal-btn"); if (b) { const qa = b.closest(".qa"); qa.classList.toggle("shown"); b.textContent = qa.classList.contains("shown") ? "Veil it again" : "Unveil my answer"; } }, { signal: ctl.signal });
  }
  function bonusPage(B) {
    main.innerHTML = `
      ${pageHead("Section 12 · Upasaṁhāra", "Connect the Verses", esc(B.intro))}
      <section class="read">
        <div class="bq" style="border-color:var(--line)"><span class="eyebrow" style="font-size:10px">Example</span>
          <div class="h"><b>HINT I</b><span>${esc(B.example.h1)}</span></div><div class="h"><b>HINT II</b><span>${esc(B.example.h2)}</span></div>
          <div class="res ok">Answer: ${esc(B.example.a)}</div></div>
        <div class="bonus" style="margin-top:14px">${B.items.map((it, i) => `
          <div class="bq"><span class="eyebrow" style="font-size:10px">Puzzle ${i + 1}</span>
            <div class="h"><b>HINT I</b><span>${esc(it.h1)}</span></div><div class="h"><b>HINT II</b><span>${esc(it.h2)}</span></div>
            <form data-a="${esc(it.a)}"><input placeholder="The Gujarati word…" aria-label="Your answer"><button class="btn sm">Check</button><button type="button" class="btn ghost sm" data-show>Reveal</button></form>
            <div class="res"></div></div>`).join("")}</div>
        <nav class="pager"><a href="#/quizzes"><small>← All quizzes</small><span>The Quizzes</span></a><a class="next" href="#/reflections"><small>Next →</small><span>Reflections</span></a></nav>
      </section>`;
    main.addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.target, res = f.nextElementSibling, ok = fold(f.querySelector("input").value.trim()).replace(/[^a-z]/g, "") === fold(f.dataset.a).replace(/[^a-z]/g, "");
      res.className = "res " + (ok ? "ok" : "no");
      res.textContent = ok ? `Yes — ${f.dataset.a}.` : "Not quite. Reflect on the two hints together.";
    }, { signal: ctl.signal });
    main.addEventListener("click", (e) => { const b = e.target.closest("[data-show]"); if (b) { const f = b.closest("form"), r = f.nextElementSibling; r.className = "res ok"; r.textContent = `Answer: ${f.dataset.a}`; } }, { signal: ctl.signal });
  }

  // ------------------------------------------------------------------ REFLECTIONS
  async function course() {
    main.innerHTML = `${pageHead("SRMD Courses · Online · Self-paced", "The Course", "Shri Atmasiddhi Shastra Online Course — begun in October 2025, walked one section at a time.")}<section class="wrap"><p class="loading">Loading…</p></section>`;
    const C = await fetch("data/course.json").then((r) => r.json());
    const all = C.sections.flatMap((x) => x.items);
    const n = (k, f = (i) => i.date) => all.filter((i) => i.k === k && f(i)).length;
    const icon = { objective: "◇", subjective: "✎", game: "✦", meditation: "◯" };
    const row = (i) => {
      const yet = !i.date;
      const label = { objective: "Objective quiz", subjective: "Subjective quiz", game: i.name ? `Bonus game · ${esc(i.name)}` : "Bonus game", meditation: "Guided meditation" }[i.k];
      const when = yet ? "Yet to be walked"
        : i.k === "objective" ? `Taken ${fmtDate(i.date)}`
        : i.k === "subjective" ? (i.awaiting ? `Submitted ${fmtDate(i.date)} · awaiting review` : `Submitted ${fmtDate(i.date)} · reviewed ${fmtDate(i.reviewed)}`)
        : i.k === "meditation" ? `Fifteen minutes in stillness · ${fmtDate(i.date)}`
        : (i.link ? "Submitted" : "Completed") + ` ${fmtDate(i.date)}`;
      const href = i.k === "subjective" && i.quiz && !yet ? `#/quiz/${i.quiz}` : i.link || "";
      const inner = `<span class="ic" aria-hidden="true">${icon[i.k]}</span><span class="tx"><b>${label}</b><small>${when}</small>${i.note ? `<em>${esc(i.note)}</em>` : ""}</span>${href ? `<span class="go" aria-hidden="true">→</span>` : ""}`;
      return href ? `<a class="crow${yet ? " yet" : ""}" href="${href}">${inner}</a>` : `<div class="crow${yet ? " yet" : ""}">${inner}</div>`;
    };
    $("section.wrap", main).innerHTML = `
      <div class="stats course-stats reveal">
        <div class="stat"><b>${C.sections.length}</b><span>Stages</span></div>
        <div class="stat"><b>${C.sections.reduce((a, x) => a + x.videos, 0)}</b><span>Satsangs</span></div>
        <div class="stat"><b>${n("objective")}</b><span>Objective quizzes</span></div>
        <div class="stat"><b>${n("subjective")}</b><span>Subjective quizzes</span></div>
        <div class="stat"><b>${n("game")}</b><span>Bonus games</span></div>
        <div class="stat"><b>${n("meditation")}</b><span>Meditations</span></div>
      </div>
      <div class="read course-about reveal">${C.about.map((p) => `<p>${esc(p)}</p>`).join("")}</div>
      <div class="ctl">${C.sections.map((x) => `
        <article class="cstage reveal">
          <header><span class="no">${esc(x.no)}</span><h3>${esc(x.title)}</h3><p>${esc(x.range)} · ${x.videos} satsangs</p></header>
          <div class="crows">${x.items.map(row).join("")}</div>
        </article>`).join("")}
      </div>`;
    observe();
  }
  // ------------------------------------------------------------------ MY JOURNEY · DIVINE INTERACTIONS
  const fragCache = new Map();
  const getFrag = (name) => {
    if (!fragCache.has(name)) fragCache.set(name, fetch(`data/${name}.html`).then((r) => (r.ok ? r.text() : "")));
    return fragCache.get(name);
  };
  async function journey() {
    main.innerHTML = await getFrag("journey");
  }
  async function divine() {
    main.innerHTML = pageHead("Moments with my Guru", "Divine Interactions", "Moments with my Guru, BAPA, as I remember them. As more come back to me, I will keep adding them here.") + await getFrag("divine");
    const sig = { signal: ctl.signal };
    // jump to a year or a moment without leaving the page
    main.addEventListener("click", (e) => {
      const a = e.target.closest("[data-go]");
      if (!a) return;
      e.preventDefault();
      const el = document.getElementById(a.dataset.go);
      if (!el) return;
      // photos above may still be settling, so check the landing a few times
      const go = (n) => { el.scrollIntoView({ behavior: "smooth", block: "start" }); if (n) setTimeout(() => { const off = el.getBoundingClientRect().top - parseFloat(getComputedStyle(el).scrollMarginTop); if (Math.abs(off) > 8) go(n - 1); }, 900); };
      go(3);
    }, sig);
    // photos open large
    const tiles = $$(".tile-btn", main), dlg = $("#diLb", main), im = $("#diLbImg", main), count = $("#diLbCount", main);
    let i = 0;
    const show = (n) => { i = (n + tiles.length) % tiles.length; im.src = tiles[i].dataset.full; im.alt = $("img", tiles[i]).alt; count.textContent = `${i + 1} / ${tiles.length}`; };
    tiles.forEach((t, n) => t.addEventListener("click", () => { show(n); dlg.showModal ? dlg.showModal() : dlg.setAttribute("open", ""); }, sig));
    const close = () => (dlg.close ? dlg.close() : dlg.removeAttribute("open"));
    dlg.addEventListener("click", (e) => {
      const b = e.target.closest("[data-lb]");
      if (b) return b.dataset.lb === "close" ? close() : show(i + (b.dataset.lb === "next" ? 1 : -1));
      if (e.target === dlg || e.target.classList.contains("di-lb-inner")) close();
    }, sig);
    dlg.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") show(i - 1); if (e.key === "ArrowRight") show(i + 1); }, sig);
    // the music in the top bar steps aside while a video plays, and comes back after
    const au = $("#audio"), plBtn = $("#plBtn");
    let ducked = false;
    const videos = () => $$("video", main);
    main.addEventListener("play", (e) => {
      if (e.target.tagName !== "VIDEO") return;
      videos().forEach((v) => v !== e.target && v.pause());
      if (!au.paused) { ducked = true; plBtn.click(); }
    }, { capture: true, signal: ctl.signal });
    const resume = (e) => {
      if (e.target.tagName !== "VIDEO") return;
      setTimeout(() => { if (ducked && !videos().some((v) => !v.paused && !v.ended)) { ducked = false; if (au.paused) plBtn.click(); } }, 150);
    };
    main.addEventListener("pause", resume, { capture: true, signal: ctl.signal });
    main.addEventListener("ended", resume, { capture: true, signal: ctl.signal });
  }
  // ------------------------------------------------------------------ SVADHYAY — the whole Shastra in one flow
  const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  // The SRMD Bhakti recording keeps a steady beat: verse 1 begins with the first sung word (~1.5 s)
  // and is sung twice; every verse after lasts one beat of 13.915 s through verse 142 (ends ~33:11);
  // a closing follows.
  const SING = { t0: 1.5, per: 13.915, last: 142 };
  const SPEEDS = [1, 1.2, 1.5, 1.7, 2];
  const verseAt = (t) => Math.max(1, Math.min(SING.last, Math.floor((t - SING.t0) / SING.per)));
  const verseStart = (n) => (n <= 1 ? SING.t0 : SING.t0 + n * SING.per) + 0.05;
  async function svadhyay(start) {
    const V = SITE.verses, S = SITE.sections.filter((x) => x.range);
    const modes = [["both", "Both"], ["gu", "ગુજરાતી"], ["en", "English"]];
    let mode = store.get("sv:mode") || "both";
    const short = (x) => x.name.replace(/^.*? — /, "");
    main.innerHTML = `
      <div class="sv" data-mode="${mode}">
        ${pageHead("Param Krupalu Dev · Shrimad Rajchandraji", "Svādhyāy", "The complete Śrī Ātmasiddhi Śāstra — one hundred and forty-two verses, in one unbroken flow.")}
        <div class="center sv-modes"><div class="mode" role="group" aria-label="Script">${modes.map(([k, l]) => `<button data-sv="${k}" class="${k === mode ? "on" : ""}" aria-pressed="${k === mode}">${l}</button>`).join("")}</div></div>
        <article class="sv-text">
          ${S.map((x) => `
            <header class="sv-open" id="sv-${x.id}">
              <span class="no">Section ${x.n}</span>
              <h2>${esc(short(x))}</h2>
              <p class="iast">${esc(x.iast)}</p>
              <p class="rng">${rangeLabel(x)}</p>
              ${orn()}
            </header>
            ${V.filter((v) => v.section === x.id).map((v) => `
              <div class="sv-v" id="sv-${v.n}" data-n="${v.n}" data-s="${x.id}">
                <p class="gu">${v.gu[0]}<br>${v.gu[1]}&nbsp;<a class="sv-num nw" href="#/verse/${v.n}" title="${esc(v.title)} — open verse ${v.n}">॥${guDigits(v.n)}॥</a></p>
                <p class="tr">${esc(v.tr[0])}<br>${esc(v.tr[1])}&nbsp;&nbsp;<a class="sv-num en" href="#/verse/${v.n}" title="${esc(v.title)} — open verse ${v.n}">${v.n}</a></p>
              </div>`).join("")}`).join("")}
          <footer class="sv-end">${orn()}<p class="gu">॥ શ્રી સદ્ગુરુ ચરણાર્પણમસ્તુ ॥</p><p>One hundred and forty-two verses · offered at His Lotus Feet</p></footer>
        </article>
        <nav class="sv-rail" aria-label="Sections and verses" aria-hidden="true">
          <div class="sv-rail-top"><p>Twelve sections · 142 verses</p><button class="sv-close" aria-label="Close">✕</button></div>
          <div class="sv-rec">
            <div class="sv-meta"><b>Shri Atmasiddhi Shastra</b><small>Sung by SRMD Bhakti · follows along as it plays</small></div>
            <input class="sv-seek" type="range" min="0" max="1000" value="0" step="1" aria-label="Position in the recording"><span class="sv-time">0:00 / 34:05</span>
            <div class="sv-speed" role="group" aria-label="Playback speed"><span>Speed</span>${SPEEDS.map((r) => `<button data-rate="${r}" aria-pressed="false">${r}×</button>`).join("")}</div>
          </div>
          ${S.map((x) => `
            <div class="sv-grp" data-s="${x.id}">
              <a class="sv-sec" href="#/svadhyay/${x.range[0]}" data-go="${x.range[0]}" data-sec="1"><span class="n">${x.n}</span><span class="t">${esc(short(x))}<small>${x.range[0] === x.range[1] ? x.range[0] : `${x.range[0]} – ${x.range[1]}`}</small></span></a>
              <div class="sv-chips">${V.filter((v) => v.section === x.id).map((v) => `<a href="#/svadhyay/${v.n}" data-go="${v.n}" title="${esc(v.title)}">${v.n}</a>`).join("")}</div>
            </div>`).join("")}
        </nav>
        <div class="sv-dock" role="region" aria-label="Recording">
          <button class="sv-play" title="Shri Atmasiddhi Shastra · sung by SRMD Bhakti" aria-label="Play Shri Atmasiddhi Shastra, sung by SRMD Bhakti" aria-pressed="false">
            <svg class="sv-ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/></svg>
            <svg class="pl-ic play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>
            <svg class="pl-ic pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg>
          </button>
          <button class="sv-rate" aria-label="Playback speed">1×</button>
          <button class="sv-follow" aria-label="Follow the singing">Follow</button>
          <button class="sv-jump" aria-label="Open sections and verses" aria-expanded="false"><span class="sv-where">Verse 1</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/></svg></button>
        </div>
        <div class="sv-scrim"></div>
      </div>`;
    const root = $(".sv", main), rail = $(".sv-rail", root), verses = $$(".sv-v", root);
    const au = $("#sAudio"), btn = $(".sv-play", root), seek = $(".sv-seek", root), time = $(".sv-time", root), jump = $(".sv-jump", root);
    const sig = { signal: ctl.signal };
    let cur = null, curS = null, tick = false, follow = true, sung = 0;

    // script toggle: Both / Gujarati / English (remembered)
    $(".sv-modes", root).addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      const keep = cur && cur.getBoundingClientRect().top;
      mode = b.dataset.sv; store.set("sv:mode", mode); root.dataset.mode = mode;
      $$(".sv-modes button", root).forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
      if (cur) window.scrollBy(0, cur.getBoundingClientRect().top - keep);
    });

    // the index of sections and verses: tucked away, opened only when wanted
    const panel = (open) => {
      root.classList.toggle("sheet-open", open);
      rail.setAttribute("aria-hidden", !open); jump.setAttribute("aria-expanded", open);
      if (open) { const on = $(".sv-chips a.on", rail); if (on) on.scrollIntoView({ block: "center" }); }
    };
    const scrollToVerse = (n, smooth = true) => {
      const el = $(`#sv-${n}`); if (!el) return;
      const y = el.getBoundingClientRect().top + scrollY - Math.min(innerHeight * 0.3, 260) + 0;
      window.scrollTo({ top: Math.max(0, y), behavior: smooth ? "smooth" : "auto" });
    };
    const go = (n, isSection) => {
      if (isSection) { const el = $(`#sv-${sec($(`#sv-${n}`).dataset.s).id}`); window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 70, behavior: "smooth" }); }
      else scrollToVerse(n);
      if (!au.paused) { au.currentTime = verseStart(n); sung = n; follow = !isSection; root.classList.toggle("lost", !follow); }
    };
    rail.addEventListener("click", (e) => {
      if (e.target.closest(".sv-close")) return panel(false);
      const a = e.target.closest("[data-go]"); if (!a) return;
      e.preventDefault(); panel(false); go(+a.dataset.go, !!a.dataset.sec);
    });
    jump.addEventListener("click", () => panel(!root.classList.contains("sheet-open")));
    $(".sv-scrim", root).addEventListener("click", () => panel(false));
    addEventListener("keydown", (e) => { if (e.key === "Escape") panel(false); }, sig);

    // follow the reader: brighten the verse at the reading line, keep the index in step
    const where = $(".sv-where", root);
    const spy = () => {
      tick = false;
      const line = innerHeight * 0.4;
      let best = null, bd = 1e9;
      for (const el of verses) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200) continue;
        if (r.top > innerHeight + 200) break;
        const d = Math.abs((r.top + r.bottom) / 2 - line);
        if (d < bd) { bd = d; best = el; }
      }
      if (!best || best === cur) return;
      if (cur) cur.classList.remove("now");
      best.classList.add("now"); cur = best;
      const n = +best.dataset.n, s = best.dataset.s;
      where.textContent = `Verse ${n}`;
      $$(".sv-chips a.on", rail).forEach((a) => a.classList.remove("on"));
      const chip = $(`.sv-chips a[data-go="${n}"]`, rail); if (chip) chip.classList.add("on");
      if (s !== curS) { curS = s; $$(".sv-grp", rail).forEach((g) => g.classList.toggle("on", g.dataset.s === s)); }
    };
    addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(spy); } }, { passive: true, signal: ctl.signal });
    addEventListener("resize", spy, sig);

    // the recording — Shri Atmasiddhi Shastra, sung by SRMD Bhakti — and the page that follows it
    const D = () => au.duration || 2044.66;
    let dragging = false;
    const lose = () => { if (!au.paused && follow) { follow = false; root.classList.add("lost"); } };
    ["wheel", "touchmove"].forEach((ev) => addEventListener(ev, lose, { passive: true, signal: ctl.signal }));
    addEventListener("keydown", (e) => { if (/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End| )$/.test(e.key) && !/input|textarea/i.test(document.activeElement?.tagName)) lose(); }, sig);
    const sing = () => {
      if (au.paused) return;
      const n = verseAt(au.currentTime);
      root.querySelectorAll(".sv-v.sung").forEach((el) => +el.dataset.n !== n && el.classList.remove("sung"));
      const el = $(`#sv-${n}`); if (el) el.classList.add("sung");
      if (n !== sung) { sung = n; if (follow) scrollToVerse(n); }
    };
    const ring = $(".sv-ring circle", root), RC = 2 * Math.PI * 22;
    ring.style.strokeDasharray = RC;
    const paint = () => {
      ring.style.strokeDashoffset = RC * (1 - au.currentTime / D());
      if (!dragging) seek.value = Math.round((au.currentTime / D()) * 1000);
      seek.style.setProperty("--p", `${(seek.value / 10).toFixed(1)}%`);
      time.textContent = `${mmss(au.currentTime)} / ${mmss(D())}`;
      sing();
    };
    const state = () => {
      const on = !au.paused;
      root.classList.toggle("playing", on);
      if (!on) { root.classList.remove("lost"); root.querySelectorAll(".sv-v.sung").forEach((el) => el.classList.remove("sung")); }
      btn.setAttribute("aria-pressed", on);
      btn.setAttribute("aria-label", on ? "Pause the recording" : "Play Shri Atmasiddhi Shastra, sung by SRMD Bhakti");
    };
    btn.addEventListener("click", () => {
      if (au.paused) {
        const g = $("#audio"); if (g && !g.paused) g.pause();
        follow = true; sung = 0; root.classList.remove("lost");
        au.play().catch(() => {});
      } else au.pause();
    });
    // speed: 1× · 1.2× · 1.5× · 1.7× · 2× (remembered); the page still follows, since it reads the recording's own clock
    const rateBtn = $(".sv-rate", root);
    const setRate = (r) => {
      if (!SPEEDS.includes(r)) r = 1;
      au.defaultPlaybackRate = r; au.playbackRate = r; store.set("sv:rate", r);
      rateBtn.textContent = `${r}×`; rateBtn.classList.toggle("on", r !== 1);
      rateBtn.setAttribute("aria-label", `Playback speed ${r}×, tap to change`);
      $$(".sv-speed button", root).forEach((b) => { const on = +b.dataset.rate === r; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    };
    setRate(+store.get("sv:rate") || 1);
    rateBtn.addEventListener("click", () => setRate(SPEEDS[(SPEEDS.indexOf(au.playbackRate) + 1) % SPEEDS.length]));
    $(".sv-speed", root).addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setRate(+b.dataset.rate); });
    au.addEventListener("play", () => { const r = +store.get("sv:rate") || 1; if (au.playbackRate !== r) au.playbackRate = r; }, sig);
    $(".sv-follow", root).addEventListener("click", () => { follow = true; root.classList.remove("lost"); scrollToVerse(verseAt(au.currentTime)); });
    ["play", "pause", "ended"].forEach((ev) => au.addEventListener(ev, () => { state(); paint(); }, sig));
    au.addEventListener("timeupdate", paint, sig);
    au.addEventListener("loadedmetadata", paint, sig);
    seek.addEventListener("input", () => {
      dragging = true;
      time.textContent = `${mmss((seek.value / 1000) * D())} / ${mmss(D())}`;
      seek.style.setProperty("--p", `${(seek.value / 10).toFixed(1)}%`);
    });
    seek.addEventListener("change", () => {
      dragging = false; au.currentTime = (seek.value / 1000) * D(); follow = true; sung = 0; root.classList.remove("lost");
      if (!au.paused) panel(false);
      paint();
    });
    state(); paint();

    requestAnimationFrame(() => { if (start && $(`#sv-${start}`)) scrollToVerse(start, false); spy(); });
  }
  async function reflections() {
    main.innerHTML = `${pageHead("Self-reflection · inner inquiry", "Reflections", "Where the teaching turned inward. The reflective questions from each section, and what came up in answering them.")}<section class="read"><p class="loading">Loading…</p></section>`;
    const Q = await getQuiz();
    const groups = Q.quizzes.map((q) => ({ q, m: quizMeta(q), items: q.parts.filter((p) => /reflect|inner inquiry|introspect/i.test(p.title)).flatMap((p) => p.items) })).filter((g) => g.items.length);
    const total = groups.reduce((a, g) => a + g.items.length, 0);
    $("section.read", main).innerHTML = `
      <p class="center" style="color:var(--muted);font-family:var(--display);font-size:11px;letter-spacing:.3em;margin:0 0 10px">${total} REFLECTIONS · ${groups.length} SECTIONS</p>
      <div class="chips" id="rchips" style="justify-content:center;flex-wrap:wrap;margin-bottom:30px">
        <button class="chip on" data-f="all">All</button>${groups.map((g) => `<button class="chip" data-f="${g.q.id}">${esc(g.m.no)}</button>`).join("")}
      </div>
      <div style="margin:-6px 0 34px">${modeSwitch("Turn Inward", "Echoes Within")}</div>
      <div id="refs">${groups.map((g) => g.items.map((it, i) => { const key = `asr:${g.q.id}:${i + 1}`; return `
        <article class="ref reveal" data-g="${g.q.id}">
          <div class="src">${esc(g.m.no)} · ${esc(g.m.title)}</div>
          <div class="prompt">${it.q}</div>
          <div class="body">${it.a.map((x) => `<p>${x}</p>`).join("")}</div>
          <div class="practice"><textarea data-k="${key}" placeholder="Sit with the question, then write what rises… (saved in this browser)">${esc(store.get(key) || "")}</textarea></div>
        </article>`; }).join("")).join("")}</div>`;
    $("#rchips").addEventListener("click", (e) => {
      const b = e.target.closest(".chip"); if (!b) return;
      $$("#rchips .chip").forEach((c) => c.classList.toggle("on", c === b));
      $$("#refs .ref").forEach((r) => { r.hidden = b.dataset.f !== "all" && r.dataset.g !== b.dataset.f; r.classList.add("in"); });
    });
    bindMode();
    observe();
  }

  function notFound() {
    main.innerHTML = `${pageHead("Not found", "Lost the Path?", "This page does not exist.")}<p class="center"><a class="btn" href="#/">Return home</a></p>`;
  }

  // ------------------------------------------------------------------ router
  let io;
  function observe() {
    io && io.disconnect();
    io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) {
        en.target.classList.add("in");
        $$("i[data-w]", en.target).forEach((i) => (i.style.width = i.dataset.w + "%"));
        io.unobserve(en.target);
      }
    }), { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    $$(".reveal:not(.in)").forEach((el) => io.observe(el));
  }

  async function route() {
    const [r = "", a, b, c] = location.hash.replace(/^#\/?/, "").split("/");
    ctl.abort(); ctl = new AbortController();
    document.body.classList.remove("menu-open", "practice", "studying", "st-writing");
    if (r !== "svadhyay") { const sa = $("#sAudio"); if (sa && !sa.paused) sa.pause(); }
    $("#menuBtn").setAttribute("aria-expanded", "false");
    const navKey = { verse: "verses", satsang: "satsangs", quiz: "quizzes" }[r] || r || "home";
    $$(".nav a").forEach((x) => x.classList.toggle("on", x.dataset.r === navKey));
    window.scrollTo(0, 0);
    const views = {
      "": home, shastra, verses: () => versesIndex(a), verse: () => versePage(+a, b, c), satsangs, satsang: () => satsangPage(a, b, c),
      quizzes: quizIndex, quiz: () => quizPage(a), reflections, course, svadhyay: () => svadhyay(+a), journey, divine, memorise, progress,
    };
    await (views[r] || notFound)();
    dock.adopt(); // the satsang playing carries on: back in its place if it belongs to this page, else in the corner
    const titles = { "": "", verse: `Verse ${a}${b === "study" ? " · Watch & Read" : ""}`, verses: "Verses", shastra: "The Shastra", satsangs: "Satsangs", satsang: "Satsang", quizzes: "Quizzes", quiz: "Quiz", reflections: "Reflections", course: "The Course", svadhyay: "Svādhyāy", journey: "My Journey", divine: "Divine Interactions", memorise: "Memorise", progress: "My Progress" };
    document.title = (titles[r] ? titles[r] + " · " : "") + "Shri Atmasiddhi Shastra · A Seeker's Journey";
    onScroll();
    observe();
    main.focus({ preventScroll: true });
  }

  function onScroll() {
    const home = !location.hash || location.hash === "#/" || location.hash === "#";
    $("#topbar").classList.toggle("solid", !home || scrollY > 40);
    $("#toTop").classList.toggle("show", scrollY > 900);
  }

  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("hashchange", route);
  addEventListener("keydown", (e) => {
    if (/input|textarea/i.test(document.activeElement?.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
    const m = location.hash.match(/^#\/verse\/(\d+)/);
    if (!m) return;
    const n = +m[1];
    if (e.key === "ArrowRight" && n < 142) location.hash = `#/verse/${n + 1}`;
    if (e.key === "ArrowLeft" && n > 1) location.hash = `#/verse/${n - 1}`;
  });
  const setMenu = (open) => {
    document.body.classList.toggle("menu-open", open);
    $("#menuBtn").setAttribute("aria-expanded", open);
  };
  $("#menuBtn").addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
  $("#scrim").addEventListener("click", () => setMenu(false));
  $("#nav").addEventListener("click", (e) => { if (e.target.closest("a")) { setMenu(false); setMore(false); } });
  // "My Journey" menu: opens on hover with a mouse, on tap otherwise
  const setMore = (open) => { $(".nav-group").classList.toggle("open", open); $("#navMore").setAttribute("aria-expanded", open); };
  $("#navMore").addEventListener("click", () => setMore(!$(".nav-group").classList.contains("open")));
  document.addEventListener("click", (e) => { if (!e.target.closest(".nav-group")) setMore(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") setMore(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && document.body.classList.contains("menu-open")) setMenu(false); });
  $("#toTop").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  // ------------------------------------------------------------------ AHO GURUDEV (music persists across pages)
  (() => {
    const au = $("#audio"), pl = $("#player"), btn = $("#plBtn"), ring = $(".pl-ring circle", pl);
    if (!au || !pl) return;
    const C = 2 * Math.PI * 22;
    ring.style.strokeDasharray = C;
    ring.style.strokeDashoffset = C;
    let fade;
    const ramp = (to, done) => {
      clearInterval(fade);
      fade = setInterval(() => {
        const v = au.volume + (to > au.volume ? 0.04 : -0.06);
        if ((to > au.volume && v >= to) || (to <= au.volume && v <= to)) { au.volume = Math.max(0, Math.min(1, to)); clearInterval(fade); done && done(); }
        else au.volume = Math.max(0, Math.min(1, v));
      }, 60);
    };
    const set = (on) => {
      pl.classList.toggle("on", on);
      btn.setAttribute("aria-label", on ? "Pause Aho Gurudev" : "Play Aho Gurudev — instrumental");
      btn.setAttribute("aria-pressed", on);
    };
    btn.addEventListener("click", () => {
      if (au.paused) {
        au.volume = 0;
        au.play().then(() => { set(true); ramp(0.7); }).catch(() => set(false));
      } else {
        set(false);
        ramp(0, () => au.pause());
      }
    });
    au.addEventListener("timeupdate", () => {
      if (au.duration) ring.style.strokeDashoffset = C * (1 - au.currentTime / au.duration);
    });
    au.addEventListener("pause", () => set(false));
    au.addEventListener("play", () => { set(true); const sa = $("#sAudio"); if (sa && !sa.paused) sa.pause(); });
    setTimeout(() => pl.classList.add("ready"), 1200);
  })();

  fetch("data/site.json").then((r) => r.json()).then((d) => { SITE = d; route(); })
    .catch(() => { main.innerHTML = `<p class="empty" style="padding-top:160px">Could not load the site data. If you opened index.html directly, serve the folder over HTTP (e.g. <code>python3 -m http.server</code>).</p>`; });
})();
