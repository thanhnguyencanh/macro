// MARCO project page: headline numbers, baseline explorer, local rules, ablation tables, YouTube facade. No dependencies.
(function () {
  "use strict";
  var D = window.MARCO;
  if (!D) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var el = function (tag, attrs, html) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (html !== undefined) e.innerHTML = html;
    return e;
  };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var OURS = /^MARCO/;

  var tip = el("div", { class: "tip", role: "tooltip", hidden: "" });
  document.body.appendChild(tip);
  var hideTip = function () { tip.hidden = true; };
  window.addEventListener("scroll", hideTip, { passive: true });
  function hover(node, html) {
    var show = function () {
      tip.innerHTML = html; tip.hidden = false;
      var r = node.getBoundingClientRect();
      tip.style.left = Math.min(window.innerWidth - tip.offsetWidth - 12, Math.max(12, r.left)) + "px";
      tip.style.top = (r.bottom + 8 + tip.offsetHeight > window.innerHeight ? r.top - tip.offsetHeight - 8 : r.bottom + 8) + "px";
    };
    node.addEventListener("mouseenter", show); node.addEventListener("focus", show);
    node.addEventListener("mouseleave", hideTip); node.addEventListener("blur", hideTip);
  }
  // items [{name, v (null = no solved mission), note}], better "low" | "high"
  function bars(box, items, better, digits, unit) {
    box.innerHTML = "";
    var solved = items.filter(function (x) { return x.v !== null; }).sort(function (a, b) { return better === "low" ? a.v - b.v : b.v - a.v; });
    var none = items.filter(function (x) { return x.v === null; });
    var max = Math.max.apply(null, solved.map(function (x) { return x.v; }).concat([1e-9]));
    solved.concat(none).forEach(function (x) {
      var w = x.v === null ? 0 : Math.max(0.6, 100 * x.v / max);
      var val = x.v === null ? "–" : x.v.toFixed(digits);
      var row = el("div", { class: "bar-row" + (OURS.test(x.name) ? " ours" : "") + (x.part ? " part" : ""), tabindex: "0" },
        '<span class="bar-name">' + esc(x.name) + '</span><span class="bar-track"><span class="bar" style="width:' + w.toFixed(1) + '%"></span></span><span class="bar-val">' + val + "</span>");
      hover(row, "<strong>" + esc(x.name) + "</strong> " + (x.v === null ? "solved no mission" : val + " " + unit) + (x.note ? "<br>" + esc(x.note) : ""));
      box.appendChild(row);
    });
    return solved;
  }
  function chips(container, opts, get, set) {
    container.innerHTML = "";
    opts.forEach(function (o) {
      var b = el("button", { type: "button", class: "chip", "aria-pressed": String(get() === o[0]) }, esc(o[1]));
      b.addEventListener("click", function () { set(o[0]); });
      container.appendChild(b);
    });
  }

  // ---- headline ----
  var all = D.ext.All, ours = all.filter(function (r) { return OURS.test(r.method); })[0];
  var mLoc = D.local.filter(function (r) { return OURS.test(r.method); })[0];
  var gain = Math.max.apply(null, D.local.filter(function (r) { return /^Local|Downstream/.test(r.method); }).map(function (r) { return (r.vals[0] - mLoc.vals[0]) / r.vals[0]; }));
  [["100%", "of the 20 controlled and 52 randomized missions solved, the only method to solve all"],
   [ours.ctrl[1].toFixed(3) + " / " + ours.rand[1].toFixed(3), "success-weighted efficiency E, the highest of all methods"],
   [(100 * gain).toFixed(1) + "%", "shorter makespan than local decision rules on the controlled missions"],
   ["9 of 10", "real-robot trials completed, 0.21 s median planning per conflict"]].forEach(function (h) {
    $("#headline").appendChild(el("div", {}, "<dt>" + esc(h[0]) + "</dt><dd>" + esc(h[1]) + "</dd>"));
  });

  // ---- external baselines (Table I) ----
  var METRICS = [[0, "Success rate (%)", "high", 0, "%"], [1, "Efficiency E", "high", 3, ""], [2, "SQG (%)", "low", 1, "%"], [3, "Makespan T (s)", "low", 2, "s"], [4, "Travel (m)", "low", 2, "m"], [5, "Computation (s)", "low", 3, "s"]];
  var DS = [["ctrl", "Controlled", 20], ["rand", "Randomized", 52]];
  var ds = "ctrl", room = "All", metric = 0;
  DS.forEach(function (d) {
    var b = el("button", { type: "button", class: "tab", role: "tab", "data-d": d[0] }, esc(d[1]) + " <b>" + d[2] + " missions</b>");
    b.addEventListener("click", function () { ds = d[0]; drawExt(); });
    $("#ds-tabs").appendChild(b);
  });
  function drawExt() {
    $("#ds-tabs").querySelectorAll(".tab").forEach(function (b) { b.setAttribute("aria-selected", String(b.dataset.d === ds)); });
    chips($("#room-tabs"), Object.keys(D.ext).map(function (k) { return [k, k === "All" ? "All rooms" : k]; }), function () { return room; }, function (v) { room = v; drawExt(); });
    chips($("#metric-tabs"), METRICS.map(function (m) { return [m[0], m[1]]; }), function () { return metric; }, function (v) { metric = v; drawExt(); });
    var m = METRICS[metric], rows = D.ext[room];
    var items = rows.map(function (r) {  // over solved missions only: a method that fails missions is marked with its success rate
      var v = r[ds], part = metric >= 2 && v[0] < 100;
      return { name: r.method + (part ? " (SR " + v[0] + "%)" : ""), v: v[m[0]], sr: v[0], part: part, note: "success rate " + v[0] + "%" };
    });
    bars($("#ext-chart .bars"), items, m[2], m[3], m[4]);
    $("#ext-title").textContent = m[1] + " · " + (ds === "ctrl" ? "controlled" : "randomized") + " · " + (room === "All" ? "all rooms" : room);
    $("#ext-sub").textContent = (m[2] === "low" ? "lower" : "higher") + " is better" + (metric >= 2 ? " · over each method's solved missions" : "");
    var me = items.filter(function (x) { return OURS.test(x.name); })[0];
    var pool = items.filter(function (x) { return !OURS.test(x.name) && x.v !== null && (metric < 2 || x.sr === 100); });
    var verdict = $("#ext-verdict");
    if (!pool.length) {
      verdict.innerHTML = "No baseline solves every mission here, so only MARCO is compared fairly on this metric.";
      verdict.className = "verdict is-good";
      return;
    }
    pool.sort(function (a, b) { return m[2] === "low" ? a.v - b.v : b.v - a.v; });
    var best = pool[0], good = m[2] === "low" ? me.v <= best.v : me.v >= best.v;
    verdict.innerHTML = (good ? "MARCO is best or tied here. " : "A baseline is better here. ") + (metric >= 2 ? "Among methods that solve every mission, " : "Best baseline ") +
      "<strong>" + esc(best.name) + "</strong> " + best.v.toFixed(m[3]) + " vs MARCO " + me.v.toFixed(m[3]) + (m[4] ? " " + m[4] : "") + ".";
    verdict.className = "verdict " + (good ? "is-good" : "is-other");
  }
  drawExt();

  // ---- local decision rules (Table II) ----
  var LM = [[0, "Makespan (s)", 2, "s"], [2, "Travel (m)", 2, "m"], [4, "Computation (s)", 3, "s"]];
  var lds = 0, lm = 0;
  function drawLoc() {
    chips($("#loc-ds"), [[0, "Controlled (20)"], [1, "Randomized (52)"]], function () { return lds; }, function (v) { lds = v; drawLoc(); });
    chips($("#loc-metric"), LM.map(function (m, i) { return [i, m[1]]; }), function () { return lm; }, function (v) { lm = v; drawLoc(); });
    var m = LM[lm];
    $("#loc-title").textContent = m[1] + " · " + (lds ? "randomized" : "controlled") + " missions";
    bars($("#loc-chart .bars"), D.local.map(function (r) { return { name: r.method, v: r.vals[m[0] + lds] }; }), "low", m[2], m[3]);
  }
  drawLoc();

  // ---- tables ----
  var cell = function (v, d) { return v === null || v === undefined ? "–" : (typeof v === "number" ? v.toFixed(d) : esc(v)); };
  var robot = function (s) { return esc(s).replace(/R_(\d+)/g, "R<sub>$1</sub>"); };  // "R_2" from the LaTeX table
  D.crit.forEach(function (r) {
    var tr = el("tr", r.dT > 0 ? { class: "win" } : {}, "<td>" + (r.delta > 0 ? "+" : "") + r.delta + "</td><td>" + robot(r.first[0]) + "</td><td>" + robot(r.first[1]) + "</td><td>" + cell(r.T[0], 2) + "</td><td>" + cell(r.T[1], 2) + "</td><td>" + cell(r.red, 1) + "%</td>");
    $("#crit-table tbody").appendChild(tr);
  });
  D.abl.forEach(function (r, i) { $("#abl-table tbody").appendChild(el("tr", i ? {} : { class: "win" }, "<td>" + esc(r.variant) + "</td><td>" + cell(r.T, 2) + "</td><td>" + cell(r.comp, 3) + "</td><td>" + cell(r.dT, 2) + "</td>")); });
  D.real.forEach(function (r) { $("#real-table tbody").appendChild(el("tr", {}, "<td>" + esc(r.event) + "</td><td>" + cell(r.pred, 2) + "</td><td>" + cell(r.obs, 2) + "</td><td>" + cell(r.lag, 2) + "</td>")); });

  // ---- YouTube facade ----
  var yt = $("#yt");
  yt.querySelector("button").addEventListener("click", function () {
    yt.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + yt.dataset.id + '?autoplay=1&rel=0" title="MARCO video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>';
  });

  var links = document.querySelectorAll(".toc a");
  if ("IntersectionObserver" in window) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) links.forEach(function (l) { l.classList.toggle("on", l.getAttribute("href") === "#" + e.target.id); }); });
    }, { rootMargin: "-40% 0px -55% 0px" });
    document.querySelectorAll("main section[id]").forEach(function (s) { so.observe(s); });
  }
  var copy = $("#copy-bib");
  copy.addEventListener("click", function () {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText($("#bibtex").textContent).then(function () { copy.textContent = "Copied"; setTimeout(function () { copy.textContent = "Copy"; }, 1600); }, function () {});
  });
})();
