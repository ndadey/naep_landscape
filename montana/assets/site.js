/* NAEP state microsite: engine.
 *
 * Reads two globals and nothing else:
 *   window.NAEP_DATA     scores, standard errors and NCES significance tests (data/naep-data.js)
 *   window.STATE_CONFIG  everything else about the state (data/state-config.js)
 *
 * Rule this file enforces: no number is typed into a page. Every figure a reader sees is
 * rendered from one of those two files, and every "higher" or "lower" comes from a significance
 * code that the NAEP Data Service returned. Nothing here recomputes a significance test.
 * The intervals drawn on charts are approximations from published standard errors and are
 * labelled that way.
 */
(function () {
  "use strict";

  var D = window.NAEP_DATA, C = window.STATE_CONFIG;
  if (!D || !C) {
    document.addEventListener("DOMContentLoaded", function () {
      var m = document.getElementById("main");
      if (m) m.innerHTML = '<p class="answer">The data files did not load. Check that data/naep-data.js and data/state-config.js are next to this page.</p>';
    });
    return;
  }

  var NX = window.NX = { D: D, C: C, views: {}, state: { cell: null, since: null, open: {} } };
  var S = C.state;

  /* ------------------------------------------------------------------ cells */

  var CELL = {
    G4M: { grade: 4, subject: "math", label: "Grade 4 math" },
    G8M: { grade: 8, subject: "math", label: "Grade 8 math" },
    G4R: { grade: 4, subject: "reading", label: "Grade 4 reading" },
    G8R: { grade: 8, subject: "reading", label: "Grade 8 reading" }
  };
  var CELLS = ["G4M", "G8M", "G4R", "G8R"].filter(function (k) { return D.cells[k]; });
  NX.CELL = CELL; NX.CELLS = CELLS;
  NX.state.cell = CELLS[0];

  var JNAME = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia", DS: "DoDEA schools", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", NP: "Nation (public schools)" };
  NX.jname = function (j) { return JNAME[j] || j; };

  /* -------------------------------------------------------------- accessors */

  function cell(ck) { return D.cells[ck]; }
  function latest(ck) { return cell(ck).latest; }
  function isP(p) { return Array.isArray(p) && typeof p[0] === "number"; }
  function pair(ck, J, stat, year) {
    var c = cell(ck), a = c.t[J] && c.t[J][stat];
    if (!a) return null;
    var i = c.years.indexOf(String(year));
    return i < 0 ? null : a[i];
  }
  function num(ck, J, stat, year) { var p = pair(ck, J, stat, year); return isP(p) ? p[0] : null; }
  /* Years on the current trend line: accommodations permitted, and the state took part. */
  function trendYears(ck) {
    var c = cell(ck);
    return c.years.filter(function (y, i) { return !/R\d$/.test(y) && isP(c.t.ST.mn[i]); });
  }
  function baseYear(ck) { return trendYears(ck)[0]; }
  function sigYear(ck, J, stat, year) { var o = cell(ck).sy[J] && cell(ck).sy[J][stat]; return (o && o[String(year)]) || null; }
  function sigJuris(ck, stat, j) { var o = cell(ck).sj[stat]; return o ? (o[j] || null) : null; }

  /* A comparison = the difference, an approximate 95% interval, and the NCES verdict code. */
  function cmp(d, seA, seB, code, extra) {
    var se = Math.sqrt(seA * seA + seB * seB), o = { d: d, se: se, lo: d - 1.96 * se, hi: d + 1.96 * se, code: code };
    for (var k in extra) o[k] = extra[k];
    return o;
  }
  function vsNation(ck, stat) {
    stat = stat || "mn";
    var L = latest(ck), a = pair(ck, "ST", stat, L), b = pair(ck, "NP", stat, L), code = sigJuris(ck, stat, "NP");
    if (!isP(a) || !isP(b) || !code) return null;
    return cmp(a[0] - b[0], a[1], b[1], code, { a: a, b: b, kind: "nation", year: L });
  }
  function vsYear(ck, year, stat, J) {
    stat = stat || "mn"; J = J || "ST";
    var L = latest(ck), a = pair(ck, J, stat, L), b = pair(ck, J, stat, year), s = sigYear(ck, J, stat, year);
    if (!isP(a) || !isP(b) || !s) return null;
    return cmp(s[1], a[1], b[1], s[0], { a: a, b: b, kind: "year", year: String(year) });
  }
  function count(codes) {
    var o = { H: 0, L: 0, E: 0, n: 0 };
    codes.forEach(function (c) { if (c && o[c] !== undefined) { o[c]++; o.n++; } });
    return o;
  }

  NX.q = { cell: cell, latest: latest, isP: isP, pair: pair, num: num, trendYears: trendYears, baseYear: baseYear, sigYear: sigYear, sigJuris: sigJuris, vsNation: vsNation, vsYear: vsYear, count: count, cmp: cmp };

  /* ------------------------------------------------------------- formatting */

  var MINUS = "−";
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); }
  function r0(x) { var r = Math.round(Math.abs(x)); return (x < 0 && r !== 0 ? MINUS : "") + r; }
  function sg(x) { var r = Math.round(Math.abs(x)); return r === 0 ? "0" : (x < 0 ? MINUS : "+") + r; }
  function r1(x) { return (x < 0 ? MINUS : "") + Math.abs(x).toFixed(1); }
  function pts(x) { var r = Math.round(Math.abs(x)); return r + (r === 1 ? " point" : " points"); }
  function pc(x) { return Math.round(x) + "%"; }
  function moe(se) { return "±" + (1.96 * se).toFixed(1); }
  function words(n) { return ["none", "one", "two", "three", "four", "five", "six", "seven", "eight"][n] || String(n); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function list(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
  function testName() { var st = C.stateTest, t = st && st.programs && st.programs[st.current]; return (t && (t.short || t.name)) || "the state test"; }
  function fill(s) { return String(s).replace(/\{state\}/g, S.name).replace(/\{agency\}/g, S.agencyShort || S.agency).replace(/\{test\}/g, testName()).replace(/\{latest\}/g, latest(CELLS[0])); }
  function day(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ""); if (!m) return iso || "";
    return ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][+m[2] - 1] + " " + (+m[3]) + ", " + m[1];
  }
  function range(lo, hi) { return r0(lo) + " to " + r0(hi); }
  NX.f = { esc: esc, r0: r0, sg: sg, r1: r1, pts: pts, pc: pc, moe: moe, words: words, cap: cap, list: list, fill: fill, day: day, range: range, MINUS: MINUS };

  /* ------------------------------------------------------------------ chips */

  var SYM = { H: "▲", L: "▼", E: "○" };   /* hollow = no significant difference, as on every chart */
  var WORD = { H: "Higher", L: "Lower", E: "Not significantly different" };
  function chip(code, text, cls) {
    return '<span class="chip ' + code + (cls ? " " + cls : "") + '"><i aria-hidden="true">' + SYM[code] + "</i>" + esc(text || WORD[code]) + "</span>";
  }
  /* Verb for a sentence. "E" never becomes "flat", "unchanged" or "the same". */
  function verb(code, than) {
    return code === "H" ? "higher than " + than : code === "L" ? "lower than " + than : "not significantly different from " + than;
  }
  NX.chip = chip; NX.verb = verb; NX.WORD = WORD;

  /* A small interval bar for table cells: zero tick, approximate 95% interval, estimate. */
  function ivbar(c, half, w) {
    half = half || 15; w = w || 128;
    var h = 16, x = function (v) { return 4 + (Math.max(-half, Math.min(half, v)) + half) / (2 * half) * (w - 8); };
    var sig = c.code !== "E";
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Difference ' + sg(c.d) + ", approximate 95% interval " + range(c.lo, c.hi) + '">' +
      '<line x1="4" x2="' + (w - 4) + '" y1="8" y2="8" stroke="#E8ECF2" stroke-width="1"/>' +
      '<line x1="' + x(0) + '" x2="' + x(0) + '" y1="1" y2="15" stroke="#566180" stroke-width="1.5" stroke-dasharray="2 2"/>' +
      '<line x1="' + x(c.lo) + '" x2="' + x(c.hi) + '" y1="8" y2="8" stroke="#16213A" stroke-width="2" stroke-linecap="round"/>' +
      '<circle cx="' + x(c.d) + '" cy="8" r="4.5" fill="' + (sig ? "#16213A" : "#fff") + '" stroke="#16213A" stroke-width="2"/></svg>';
  }
  NX.ivbar = ivbar;

  /* ---------------------------------------------------------------- tooltip */

  var tipEl = null;
  NX.tip = {
    show: function (evt, html) {
      if (!tipEl) { tipEl = document.createElement("div"); tipEl.id = "nx-tip"; tipEl.setAttribute("role", "status"); document.body.appendChild(tipEl); }
      tipEl.innerHTML = html; tipEl.classList.add("on");
      var r = tipEl.getBoundingClientRect(), x = evt.clientX + 14, y = evt.clientY + 14;
      if (x + r.width > window.innerWidth - 8) x = evt.clientX - r.width - 14;
      if (x < 8) x = 8;
      if (y + r.height > window.innerHeight - 8) y = evt.clientY - r.height - 14;
      tipEl.style.left = x + "px"; tipEl.style.top = Math.max(8, y) + "px";
    },
    hide: function () { if (tipEl) tipEl.classList.remove("on"); }
  };
  /* Any SVG mark with data-tip gets a hover tooltip. The text is escaped when the mark is built. */
  document.addEventListener("pointermove", function (e) {
    var t = e.target && e.target.closest ? e.target.closest("[data-tip]") : null;
    if (t) NX.tip.show(e, t.getAttribute("data-tip")); else NX.tip.hide();
  });
  document.addEventListener("pointerdown", function (e) {
    var t = e.target && e.target.closest ? e.target.closest("[data-tip]") : null;
    if (t) NX.tip.show(e, t.getAttribute("data-tip")); else NX.tip.hide();
  });
  window.addEventListener("scroll", function () { NX.tip.hide(); }, { passive: true });
  function tipAttr(html) { return ' data-tip="' + esc(html) + '"'; }

  /* ------------------------------------------------------------ small parts */

  function lin(d0, d1, r0_, r1_) { return function (x) { return r0_ + (x - d0) / (d1 - d0) * (r1_ - r0_); }; }
  function niceStep(span, target) {
    var raw = span / target, p = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), m = raw / p;
    return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
  }
  function ticks(d0, d1, target) {
    var st = niceStep(d1 - d0, target || 5), out = [], v = Math.ceil(d0 / st) * st;
    for (; v <= d1 + 1e-9; v += st) out.push(Math.round(v * 1000) / 1000);
    return out;
  }
  function width(el, max) { return Math.max(300, Math.min(el.clientWidth || 720, max || 1020)); }
  NX.u = { lin: lin, ticks: ticks, width: width, tipAttr: tipAttr };

  function seg(attr, items, current, label) {
    return '<div class="seg" role="group" aria-label="' + esc(label) + '">' + items.map(function (it) {
      return '<button type="button" data-' + attr + '="' + esc(it[0]) + '" aria-pressed="' + (it[0] === current) + '">' + esc(it[1]) + "</button>";
    }).join("") + "</div>";
  }
  function cellSeg() {
    return '<div class="controls"><span class="lab">Showing</span>' + seg("cell", CELLS.map(function (k) { return [k, CELL[k].label]; }), NX.state.cell, "Grade and subject") + "</div>";
  }
  function srcs(ids, extra) {
    return '<p class="srcs">Sources: ' + ids.map(function (id) {
      var s = C.sources[id]; return s ? '<a href="' + esc(s.url) + '" rel="noopener" title="' + esc(s.label) + '">' + esc(s.short || s.label) + "</a>" : "";
    }).filter(Boolean).join(" · ") + '. <a href="methods.html#provenance">How each number is traced</a>.' + (extra ? " " + extra : "") + "</p>";
  }
  function notes(limits, say, avoid) {
    var h = '<div class="notes' + (say && limits && limits.length ? "" : " one") + '">';
    if (limits && limits.length) h += '<div class="note"><h3>What this cannot tell you</h3><ul>' + limits.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul></div>";
    if (say) h += '<div class="note say"><h3>Say it this way</h3><p class="ok">“' + say + '”</p>' + (avoid || []).map(function (t) { return '<p class="no"><b>Avoid:</b> ' + t + "</p>"; }).join("") + "</div>";
    return h + "</div>";
  }
  function usefor(yes, no) { return '<p class="usefor"><b>Use this for</b> ' + yes + (no ? " <b>Not for</b> " + no : "") + "</p>"; }
  /* head: [{t:"Label", n:true}] rows: [[cell, ...]] where cells are already-safe HTML strings */
  function table(key, caption, head, rows, summary) {
    var open = NX.state.open[key] ? " open" : "";
    return '<details class="tbl" data-key="' + esc(key) + '"' + open + "><summary>" + esc(summary || "Show the numbers") + '</summary><div class="scroll"><table class="data"><caption>' + caption + "</caption><thead><tr>" +
      head.map(function (h) { return '<th scope="col"' + (h.n ? ' class="n"' : "") + ">" + h.t + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr>" + r.map(function (c, i) { return i === 0 ? '<th scope="row">' + c + "</th>" : "<td" + (head[i] && head[i].n ? ' class="n"' : "") + ">" + c + "</td>"; }).join("") + "</tr>"; }).join("") +
      "</tbody></table></div></details>";
  }
  function figure(title, svg, caption, legend) {
    return '<figure class="chart">' + (title ? '<p class="chart-title">' + title + "</p>" : "") + (legend || "") + svg + (caption ? "<figcaption>" + caption + "</figcaption>" : "") + "</figure>";
  }
  /* A hard break: what follows belongs to an earlier test and is not comparable with what came before it on the page. */
  function brk(text) { return '<div class="brk" role="separator"><span>' + text + "</span></div>"; }
  NX.h = { seg: seg, cellSeg: cellSeg, srcs: srcs, notes: notes, usefor: usefor, table: table, figure: figure, brk: brk };

  /* ================================================================= CHARTS */

  var COL = { state: "#257de0", nation: "#6B7487", standard: "#f2a600", ink: "#16213A", ink2: "#33405C", muted: "#566180", grid: "#E8ECF2", axis: "#B9C1CF", band1: "#EEF1F5", band2: "#F7F8FA", card: "#FFFFFF" };
  NX.COL = COL;
  var ch = NX.charts = {};

  /* --- State and nation over time (one grade and subject) --- */
  ch.trend = function (w, ck) {
    var yrs = trendYears(ck), cuts = C.naep.cuts[ck], small = w < 520;
    var mL = 38, mR = small ? 84 : 104, mT = 14, mB = 30, h = small ? 270 : 310;
    var st = yrs.map(function (y) { return { y: +y, p: pair(ck, "ST", "mn", y) }; });
    var np = yrs.map(function (y) { return { y: +y, p: pair(ck, "NP", "mn", y) }; }).filter(function (d) { return isP(d.p); });
    var vals = st.concat(np).map(function (d) { return d.p[0]; });
    var lo = Math.floor((Math.min.apply(null, vals) - 4) / 5) * 5, hi = Math.ceil((Math.max.apply(null, vals) + 4) / 5) * 5;
    var X = lin(+yrs[0] - 0.6, +yrs[yrs.length - 1] + 0.6, mL, w - mR), Y = lin(lo, hi, h - mB, mT);
    var s = '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + esc(CELL[ck].label + ": average scores for " + S.name + " and the nation, " + yrs[0] + " to " + yrs[yrs.length - 1] + ". The table below has every value.") + '">';
    ticks(lo, hi, 5).forEach(function (t) {
      s += '<line x1="' + mL + '" x2="' + (w - mR) + '" y1="' + Y(t) + '" y2="' + Y(t) + '" stroke="' + COL.grid + '"/><text class="v" x="' + (mL - 8) + '" y="' + (Y(t) + 4) + '" text-anchor="end">' + t + "</text>";
    });
    [["NAEP Basic", cuts[0]], ["NAEP Proficient", cuts[1]]].forEach(function (c) {
      if (c[1] > lo && c[1] < hi) s += '<line x1="' + mL + '" x2="' + (w - mR) + '" y1="' + Y(c[1]) + '" y2="' + Y(c[1]) + '" stroke="' + COL.muted + '" stroke-width="1.5" stroke-dasharray="5 4"/><text class="quiet" x="' + (mL + 6) + '" y="' + (Y(c[1]) - 5) + '">' + c[0] + " " + c[1] + "</text>";
    });
    var lastLab = -99;
    yrs.slice().reverse().forEach(function (y, i) {
      var x = X(+y); if (i > 0 && lastLab - x < (small ? 34 : 38)) return; lastLab = x;
      s += '<text x="' + x + '" y="' + (h - 9) + '" text-anchor="middle">' + y + "</text>";
    });
    function path(a) { return a.map(function (d, i) { return (i ? "L" : "M") + X(d.y).toFixed(1) + " " + Y(d.p[0]).toFixed(1); }).join(" "); }
    s += '<path d="' + path(np) + '" fill="none" stroke="' + COL.nation + '" stroke-width="2" stroke-linejoin="round"/>';
    s += '<path d="' + path(st) + '" fill="none" stroke="' + COL.state + '" stroke-width="2" stroke-linejoin="round"/>';
    st.forEach(function (d) { s += '<circle cx="' + X(d.y) + '" cy="' + Y(d.p[0]) + '" r="4.5" fill="' + COL.state + '" stroke="#fff" stroke-width="2"/>'; });
    var ls = st[st.length - 1], ln = np[np.length - 1], ys = Y(ls.p[0]), yn = Y(ln.p[0]);
    if (Math.abs(ys - yn) < 16) { var mid = (ys + yn) / 2, up = ys <= yn; ys = mid + (up ? -8 : 8); yn = mid + (up ? 8 : -8); }
    s += '<text class="strong" x="' + (X(ls.y) + 10) + '" y="' + (ys + 4) + '">' + esc(S.name) + " " + r0(ls.p[0]) + "</text>";
    s += '<text x="' + (X(ln.y) + 10) + '" y="' + (yn + 4) + '">Nation ' + r0(ln.p[0]) + "</text>";
    s += '<line class="xh" x1="0" x2="0" y1="' + mT + '" y2="' + (h - mB) + '" stroke="' + COL.ink2 + '" stroke-width="1" visibility="hidden"/>';
    var L = latest(ck);
    yrs.forEach(function (y, i) {
      var x0 = i ? (X(+yrs[i - 1]) + X(+y)) / 2 : mL, x1 = i < yrs.length - 1 ? (X(+y) + X(+yrs[i + 1])) / 2 : w - mR;
      var a = pair(ck, "ST", "mn", y), b = pair(ck, "NP", "mn", y), sv = sigYear(ck, "ST", "mn", y);
      var t = "<b>" + y + "</b><br>" + esc(S.name) + ' <span class="t">' + r0(a[0]) + "</span> (margin of error " + moe(a[1]) + ")" + (isP(b) ? '<br>Nation <span class="t">' + r0(b[0]) + "</span>" : "") +
        (y === L ? "" : sv ? "<br>" + esc(S.name) + " in " + L + " was " + verb(sv[0], "in " + y) + "." : "");
      s += '<rect x="' + x0 + '" y="' + mT + '" width="' + (x1 - x0) + '" height="' + (h - mB - mT) + '" fill="transparent" data-x="' + X(+y) + '"' + tipAttr(t) + "/>";
    });
    return s + "</svg>";
  };
  /* crosshair for the trend chart */
  document.addEventListener("pointermove", function (e) {
    var r = e.target && e.target.getAttribute && e.target.getAttribute("data-x");
    var all = document.querySelectorAll("svg .xh");
    for (var i = 0; i < all.length; i++) all[i].setAttribute("visibility", "hidden");
    if (r) { var xh = e.target.ownerSVGElement.querySelector(".xh"); if (xh) { xh.setAttribute("x1", r); xh.setAttribute("x2", r); xh.setAttribute("visibility", "visible"); } }
  });

  /* --- The NAEP scale as a ruler: levels, the state's standard, and average scores --- */
  ch.ruler = function (w, ck) {
    var cuts = C.naep.cuts[ck], L = latest(ck), M = C.mapping.years, myrs = Object.keys(M).sort();
    var lo = cuts[0] - 16, hi = cuts[2] + 8, mL = 8, mR = 8, X = lin(lo, hi, mL, w - mR);
    var rowH = 22, y0 = 22, bandH = 28;
    var yMap = y0 + bandH + 44, yAvg = yMap + myrs.length * rowH + 30, h = yAvg + 2 * rowH + 30;
    var names = ["Below NAEP Basic", "NAEP Basic", "NAEP Proficient", "NAEP Advanced"], edges = [lo].concat(cuts, [hi]);
    var narrow = w < 560, prog = (C.stateTest.programs[C.mapping.program] || {}).name || "State";
    var s = '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + esc(CELL[ck].label + ": the NAEP scale with its achievement levels, where NCES placed the " + prog + " proficiency standard, and the " + L + " average scores. The table below has every value.") + '">';
    s += '<text class="strong" x="' + mL + '" y="12">NAEP achievement levels</text>';
    for (var i = 0; i < 4; i++) {
      var a = X(edges[i]), b = X(edges[i + 1]);
      s += '<rect x="' + (a + (i ? 1 : 0)) + '" y="' + y0 + '" width="' + (b - a - (i ? 1 : 0) - (i < 3 ? 1 : 0)) + '" height="' + bandH + '" rx="3" fill="' + (i % 2 ? COL.band1 : COL.band2) + '" stroke="' + COL.grid + '"/>';
      var lab = narrow ? names[i].replace("NAEP ", "").replace("Below Basic", "Below") : names[i];
      if (b - a > lab.length * 6.2) s += '<text x="' + ((a + b) / 2) + '" y="' + (y0 + bandH / 2 + 4) + '" text-anchor="middle">' + lab + "</text>";
    }
    cuts.forEach(function (c) {
      s += '<line x1="' + X(c) + '" x2="' + X(c) + '" y1="' + (y0 + bandH) + '" y2="' + (h - 26) + '" stroke="' + COL.axis + '" stroke-dasharray="3 4"/>';
      s += '<text class="v" x="' + X(c) + '" y="' + (h - 10) + '" text-anchor="middle">' + c + "</text>";
    });
    s += '<text class="strong" x="' + mL + '" y="' + (yMap - 14) + '">' + esc(prog) + (narrow ? " standard (NCES mapping)" : " proficiency standard, placed on the NAEP scale by NCES") + "</text>";
    myrs.forEach(function (y, k) {
      var m = M[y].cells[ck]; if (!m) return;
      var cy = yMap + k * rowH + 4, cx = X(m.eq), d = 6;
      var t = "<b>" + y + " state standard</b><br>NAEP equivalent <span class=\"t\">" + m.eq + "</span> (standard error " + m.se.toFixed(1) + ")<br>" + esc(M[y].program) + (m.level ? "<br>NCES places it in the NAEP " + m.level + " range." : "");
      s += '<g' + tipAttr(t) + '><rect x="' + mL + '" y="' + (cy - 10) + '" width="' + (w - mL - mR) + '" height="20" fill="transparent"/>';
      s += '<line x1="' + X(m.eq - 2 * m.se) + '" x2="' + X(m.eq + 2 * m.se) + '" y1="' + cy + '" y2="' + cy + '" stroke="' + COL.ink + '" stroke-width="2" stroke-linecap="round"/>';
      s += '<path d="M' + cx + " " + (cy - d) + "L" + (cx + d) + " " + cy + "L" + cx + " " + (cy + d) + "L" + (cx - d) + " " + cy + 'Z" fill="' + COL.standard + '" stroke="#fff" stroke-width="2"/>';
      s += '<text x="' + (X(m.eq + 2 * m.se) + 10) + '" y="' + (cy + 4) + '" style="paint-order:stroke;stroke:#fff;stroke-width:4px"><tspan class="v" style="font-family:var(--mono);fill:#16213A">' + m.eq + "</tspan> in " + y + (m.level && !narrow ? " · NCES: " + m.level + " range" : "") + "</text></g>";
    });
    s += '<text class="strong" x="' + mL + '" y="' + (yAvg - 14) + '">Average scores, ' + L + "</text>";
    var a2 = pair(ck, "ST", "mn", L), b2 = pair(ck, "NP", "mn", L);
    [[a2, S.name, true], [b2, "Nation", false]].forEach(function (r, k) {
      var cy = yAvg + k * rowH + 4, cx = X(r[0][0]);
      s += '<g' + tipAttr("<b>" + esc(r[1]) + ", " + L + '</b><br>Average score <span class="t">' + r0(r[0][0]) + "</span> (margin of error " + moe(r[0][1]) + ")") + '><rect x="' + mL + '" y="' + (cy - 10) + '" width="' + (w - mL - mR) + '" height="20" fill="transparent"/>';
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="6" fill="' + (r[2] ? COL.state : "#fff") + '" stroke="' + (r[2] ? "#fff" : COL.nation) + '" stroke-width="' + (r[2] ? 2 : 2.5) + '"/>';
      s += '<text x="' + (cx + 13) + '" y="' + (cy + 4) + '" style="paint-order:stroke;stroke:#fff;stroke-width:4px"' + (r[2] ? ' class="strong"' : "") + ">" + esc(r[1]) + " " + r0(r[0][0]) + "</text></g>";
    });
    return s + "</svg>";
  };

  /* --- Horizontal bars with a zero baseline. items: [{label, v, color, note}] --- */
  ch.bars = function (w, items, max, unit) {
    var rowH = 46, mL = 0, mR = 60, h = items.length * rowH + 6, X = lin(0, max, mL, w - mR);
    var s = '<svg viewBox="0 0 ' + w + " " + h + '" style="max-width:' + w + 'px" role="img" aria-label="' + esc(items.map(function (i) { return i.label + ": " + Math.round(i.v) + (unit || ""); }).join(". ")) + '">';
    items.forEach(function (it, k) {
      var y = k * rowH + 4, x1 = X(it.v);
      s += '<text x="0" y="' + (y + 11) + '">' + esc(it.label) + "</text>";
      s += '<path d="M0 ' + (y + 18) + "H" + (x1 - 4) + "a4 4 0 0 1 4 4v10a4 4 0 0 1 -4 4H0Z" + '" fill="' + it.color + '"' + tipAttr("<b>" + esc(it.label) + '</b><br><span class="t">' + it.v.toFixed(1) + (unit || "") + "</span>" + (it.note ? "<br>" + esc(it.note) : "")) + "/>";
      s += '<text class="v strong" x="' + (x1 + 8) + '" y="' + (y + 31) + '" style="font-family:var(--mono)">' + Math.round(it.v) + (unit || "") + "</text>";
    });
    return s + "</svg>";
  };

  /* --- Differences with approximate intervals. groups: [{title, rows:[{label, c}]}] --- */
  ch.forest = function (w, groups, half) {
    var narrow = w < 560, mL = narrow ? 112 : 150, mR = narrow ? 92 : 150, rowH = 26, gh = 30, y = 6, h = 30;
    groups.forEach(function (g) { h += gh + g.rows.length * rowH + 8; });
    half = half || 16;
    var X = lin(-half, half, mL, w - mR), cl = function (v) { return Math.max(-half, Math.min(half, v)); };
    var s = '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Differences in average score with approximate 95 percent intervals. The table below has every value.">';
    ticks(-half, half, 6).forEach(function (t) {
      s += '<line x1="' + X(t) + '" x2="' + X(t) + '" y1="4" y2="' + (h - 24) + '" stroke="' + (t === 0 ? COL.muted : COL.grid) + '"' + (t === 0 ? ' stroke-width="1.5" stroke-dasharray="5 4"' : "") + "/>";
      s += '<text class="v" x="' + X(t) + '" y="' + (h - 8) + '" text-anchor="middle">' + (t === 0 ? "0" : sg(t)) + "</text>";
    });
    groups.forEach(function (g) {
      y += gh - 8; s += '<text class="strong" x="0" y="' + y + '">' + esc(g.title) + "</text>"; y += 8;
      g.rows.forEach(function (r) {
        var c = r.c, cy = y + rowH / 2, sig = c.code !== "E";
        var t = "<b>" + esc(r.label) + "</b><br>" + esc(g.title) + '<br>Difference <span class="t">' + sg(c.d) + "</span>, approximate 95% interval " + range(c.lo, c.hi) + "<br>NCES test: " + WORD[c.code].toLowerCase();
        s += "<g" + tipAttr(t) + '><rect x="0" y="' + y + '" width="' + w + '" height="' + rowH + '" fill="transparent"/>';
        s += '<text x="12" y="' + (cy + 4) + '">' + esc(r.label) + "</text>";
        s += '<line x1="' + X(cl(c.lo)) + '" x2="' + X(cl(c.hi)) + '" y1="' + cy + '" y2="' + cy + '" stroke="' + COL.ink + '" stroke-width="2" stroke-linecap="round"/>';
        s += '<circle cx="' + X(cl(c.d)) + '" cy="' + cy + '" r="5" fill="' + (sig ? COL.ink : "#fff") + '" stroke="' + COL.ink + '" stroke-width="2"/>';
        s += '<text x="' + (w - mR + 12) + '" y="' + (cy + 4) + '"><tspan style="font-family:var(--mono);fill:#16213A">' + sg(c.d) + "</tspan>" + (narrow ? "" : " (" + range(c.lo, c.hi) + ")") + "</text></g>";
        y += rowH;
      });
      y += 8;
    });
    return s + "</svg>";
  };

  /* --- Change by percentile: who moved. One small panel per grade and subject. --- */
  ch.pctl = function (w, year) {
    var P = ["p10", "p25", "p50", "p75", "p90"], PL = ["10th", "25th", "50th", "75th", "90th"];
    var cols = w < 620 ? 2 : 4, gap = 18, pw = (w - gap * (cols - 1)) / cols, ph = 210, rows = Math.ceil(CELLS.length / cols), h = rows * ph + (rows - 1) * 14;
    var all = [];
    CELLS.forEach(function (ck) { P.forEach(function (p) { var c = vsYear(ck, year, p); if (c) all.push(c.lo, c.hi); }); });
    var lo = Math.floor(Math.min.apply(null, all.concat([-2])) / 5) * 5, hi = Math.ceil(Math.max.apply(null, all.concat([2])) / 5) * 5;
    var s = '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + esc("Change in " + S.name + "'s scores since " + year + " at the 10th, 25th, 50th, 75th and 90th percentiles, for each grade and subject. The table below has every value.") + '">';
    CELLS.forEach(function (ck, i) {
      var ox = (i % cols) * (pw + gap), oy = Math.floor(i / cols) * (ph + 14), mL = 30, mT = 26, mB = 26;
      var X = lin(-0.6, 4.6, ox + mL, ox + pw - 4), Y = lin(lo, hi, oy + ph - mB, oy + mT);
      s += '<text class="strong" x="' + ox + '" y="' + (oy + 13) + '">' + CELL[ck].label + "</text>";
      ticks(lo, hi, 4).forEach(function (t) {
        s += '<line x1="' + (ox + mL) + '" x2="' + (ox + pw) + '" y1="' + Y(t) + '" y2="' + Y(t) + '" stroke="' + (t === 0 ? COL.muted : COL.grid) + '"' + (t === 0 ? ' stroke-width="1.5" stroke-dasharray="5 4"' : "") + "/>";
        s += '<text class="v" x="' + (ox + mL - 6) + '" y="' + (Y(t) + 4) + '" text-anchor="end">' + (t === 0 ? "0" : sg(t)) + "</text>";
      });
      P.forEach(function (p, k) {
        var c = vsYear(ck, year, p), x = X(k);
        s += '<text x="' + x + '" y="' + (oy + ph - 8) + '" text-anchor="middle">' + PL[k] + "</text>";
        if (!c) return;
        var sig = c.code !== "E";
        var t = "<b>" + CELL[ck].label + ", " + PL[k] + " percentile</b><br>" + r0(c.b[0]) + " in " + year + ", " + r0(c.a[0]) + " in " + latest(ck) + '<br>Change <span class="t">' + sg(c.d) + "</span>, approximate 95% interval " + range(c.lo, c.hi) + "<br>NCES test: " + WORD[c.code].toLowerCase();
        s += "<g" + tipAttr(t) + '><rect x="' + (x - 14) + '" y="' + (oy + mT) + '" width="28" height="' + (ph - mT - mB) + '" fill="transparent"/>';
        s += '<line x1="' + x + '" x2="' + x + '" y1="' + Y(c.lo) + '" y2="' + Y(c.hi) + '" stroke="' + COL.ink + '" stroke-width="2" stroke-linecap="round"/>';
        s += '<circle cx="' + x + '" cy="' + Y(c.d) + '" r="5" fill="' + (sig ? COL.ink : "#fff") + '" stroke="' + COL.ink + '" stroke-width="2"/></g>';
      });
    });
    return s + "</svg>";
  };

  /* --- Every state in three lanes, sorted by what the NCES test says about each one --- */
  ch.lanes = function (w, ck) {
    var c = cell(ck), all = c.all.mn, sjm = c.sj.mn, me = all[S.code], np = all.NP, peers = (C.peers[0] || { members: [] }).members;
    var lanes = { L: [], E: [], H: [] };   /* L = this state is lower, so that state scored higher */
    Object.keys(all).forEach(function (j) { if (j === "NP" || j === S.code) return; var code = sjm[j]; if (lanes[code]) lanes[code].push({ j: j, v: all[j][0], se: all[j][1] }); });
    var vals = Object.keys(all).map(function (j) { return all[j][0]; });
    var lo = Math.floor((Math.min.apply(null, vals) - 2) / 5) * 5, hi = Math.ceil((Math.max.apply(null, vals) + 2) / 5) * 5;
    var mL = 10, mR = 14, X = lin(lo, hi, mL, w - mR), R = 5, step = 11.5;
    function pack(arr, withMe) {
      var pts_ = arr.slice().sort(function (a, b) { return a.v - b.v; }), placed = [], max = 0;
      if (withMe) placed.push({ x: X(me[0]), slot: 0, me: true });
      pts_.forEach(function (p) {
        var x = X(p.v), slot = 0, k = 0;
        for (;;) {
          slot = k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2);
          var hit = placed.some(function (q) { return q.slot === slot && Math.abs(q.x - x) < step; });
          if (!hit) break; k++;
        }
        placed.push({ x: x, slot: slot, p: p }); max = Math.max(max, Math.abs(slot));
      });
      return { placed: placed, max: max };
    }
    var order = [["L", "Scored higher than " + S.name], ["E", "Not significantly different from " + S.name], ["H", "Scored lower than " + S.name]];
    var y = 30, s = "";
    order.forEach(function (o) {
      var pk = pack(lanes[o[0]], o[0] === "E"), reach = pk.max * step + R, cy = y + 24 + reach + 18, lab = [];
      s += '<text class="strong" x="' + mL + '" y="' + (y + 12) + '">' + esc(o[1]) + " (" + lanes[o[0]].length + ")</text>";
      s += '<line x1="' + mL + '" x2="' + (w - mR) + '" y1="' + cy + '" y2="' + cy + '" stroke="' + COL.grid + '"/>';
      var marks = "", meMark = "";
      pk.placed.forEach(function (q) {
        var py = cy + q.slot * step;
        if (q.me) {
          meMark = '<line x1="' + q.x + '" x2="' + q.x + '" y1="' + (cy - reach - 8) + '" y2="' + py + '" stroke="' + COL.state + '" stroke-width="1.5"/>' +
            '<text class="strong" x="' + q.x + '" y="' + (cy - reach - 13) + '" text-anchor="middle" style="paint-order:stroke;stroke:#fff;stroke-width:4px">' + esc(S.name) + " " + r0(me[0]) + "</text>" +
            '<circle cx="' + q.x + '" cy="' + py + '" r="7" fill="' + COL.state + '" stroke="#fff" stroke-width="2"' + tipAttr("<b>" + esc(S.name) + '</b><br>Average score <span class="t">' + r0(me[0]) + "</span> (margin of error " + moe(me[1]) + ")") + "/>";
        } else {
          var isPeer = peers.indexOf(q.p.j) >= 0;
          var m = '<circle cx="' + q.x + '" cy="' + py + '" r="' + R + '" fill="' + (isPeer ? COL.ink : "#C5CBD8") + '" stroke="#fff" stroke-width="2"' + tipAttr("<b>" + esc(JNAME[q.p.j] || q.p.j) + '</b><br>Average score <span class="t">' + r0(q.p.v) + "</span> (margin of error " + moe(q.p.se) + ")<br>" + esc(o[1]) + ", by the NCES test") + "/>";
          if (isPeer) { lab.push({ x: q.x, y: py, t: q.p.j, m: m }); } else marks += m;
        }
      });
      s += marks;
      /* neighbors: drawn on top, labelled in a row under the lane with a leader line */
      lab.sort(function (a, b) { return a.x - b.x; });
      var last = -99, ly = cy + reach + 20;
      lab.forEach(function (l) {
        var lx = Math.max(l.x, last + 24); last = lx;
        s += '<line x1="' + l.x + '" x2="' + lx + '" y1="' + (l.y + R) + '" y2="' + (ly - 11) + '" stroke="' + COL.ink2 + '" stroke-width="1"/>' + l.m +
          '<text class="strong" x="' + lx + '" y="' + ly + '" text-anchor="middle">' + esc(l.t) + "</text>";
      });
      s += meMark;
      y = cy + reach + 30;
    });
    var h = y + 26;
    var out = '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + esc(CELL[ck].label + ", " + latest(ck) + ": every state's average score, in three groups by whether NCES finds it higher than, not significantly different from, or lower than " + S.name + ". The table below has every value.") + '">';
    out += '<line x1="' + X(np[0]) + '" x2="' + X(np[0]) + '" y1="18" y2="' + (h - 26) + '" stroke="' + COL.muted + '" stroke-width="1.5" stroke-dasharray="5 4"/>';
    out += '<text x="' + X(np[0]) + '" y="12" text-anchor="' + (X(np[0]) > w - 90 ? "end" : "middle") + '">Nation ' + r0(np[0]) + "</text>";
    out += s;
    ticks(lo, hi, 6).forEach(function (t) { out += '<text class="v" x="' + X(t) + '" y="' + (h - 6) + '" text-anchor="middle">' + t + "</text>"; });
    return out + "</svg>";
  };

  /* --- Groups: this state's group next to the same group nationally --- */
  ch.groups = function (w, ck, rows) {
    var narrow = w < 600, mL = narrow ? 150 : 250, mR = narrow ? 14 : 190, rowH = 30, h = rows.length * rowH + 36;
    var vals = []; rows.forEach(function (r) { vals.push(r.st[0], r.np[0]); });
    var lo = Math.floor((Math.min.apply(null, vals) - 4) / 10) * 10, hi = Math.ceil((Math.max.apply(null, vals) + 4) / 10) * 10, X = lin(lo, hi, mL, w - mR);
    var s = '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + esc(CELL[ck].label + ", " + latest(ck) + ": average scores for student groups in " + S.name + " and for the same groups nationally. The table below has every value.") + '">';
    ticks(lo, hi, 5).forEach(function (t) {
      s += '<line x1="' + X(t) + '" x2="' + X(t) + '" y1="0" y2="' + (h - 28) + '" stroke="' + COL.grid + '"/><text class="v" x="' + X(t) + '" y="' + (h - 10) + '" text-anchor="middle">' + t + "</text>";
    });
    rows.forEach(function (r, k) {
      var cy = k * rowH + rowH / 2 + 2, xs = X(r.st[0]), xn = X(r.np[0]);
      var t = "<b>" + esc(r.label) + "</b><br>" + esc(S.name) + ' <span class="t">' + r0(r.st[0]) + "</span> (margin of error " + moe(r.st[1]) + ')<br>Same group nationally <span class="t">' + r0(r.np[0]) + "</span><br>NCES test: " + esc(S.name) + " " + verb(r.code, "the same group nationally");
      s += "<g" + tipAttr(t) + '><rect x="0" y="' + (cy - rowH / 2) + '" width="' + w + '" height="' + rowH + '" fill="transparent"/>';
      var lab = narrow && r.label.length > 24 ? r.label.slice(0, 23) + "…" : r.label;
      s += '<text x="0" y="' + (cy + 4) + '">' + esc(lab) + "</text>";
      s += '<line x1="' + xs + '" x2="' + xn + '" y1="' + cy + '" y2="' + cy + '" stroke="' + COL.axis + '" stroke-width="2"/>';
      s += '<circle cx="' + xn + '" cy="' + cy + '" r="5.5" fill="#fff" stroke="' + COL.nation + '" stroke-width="2.5"/>';
      s += '<circle cx="' + xs + '" cy="' + cy + '" r="6" fill="' + COL.state + '" stroke="#fff" stroke-width="2"/>';
      if (!narrow) s += '<text x="' + (w - mR + 14) + '" y="' + (cy + 4) + '">' + SYM[r.code] + " " + (r.code === "E" ? "Not sig. different" : WORD[r.code] + " by " + r0(Math.abs(r.d))) + "</text>";
      s += "</g>";
    });
    return s + "</svg>";
  };

  /* --- When a program can first show up on NAEP --- */
  ch.exposure = function (w, items, grade) {
    var sched = C.naep.schedule, lastRes = +latest(CELLS[0]), narrow = w < 600;
    var x0 = Math.min.apply(null, items.map(function (i) { return i.firstFall; }).concat([sched[0]])) - 0.6, x1 = sched[sched.length - 1] + 0.9;
    var mL = narrow ? 8 : 250, mR = 14, rowH = narrow ? 58 : 46, top = 44, h = top + items.length * rowH + 34, X = lin(x0, x1, mL, w - mR);
    var s = '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + esc("Timeline: when each program started and which NAEP administration first tests grade " + grade + " students who were exposed to it. The list below says the same in words.") + '">';
    s += '<rect x="' + X(lastRes + 0.55) + '" y="' + (top - 8) + '" width="' + (w - mR - X(lastRes + 0.55)) + '" height="' + (items.length * rowH + 12) + '" fill="' + COL.band2 + '"/>';
    s += '<text class="quiet" x="' + (w - mR - 6) + '" y="' + (top + 6) + '" text-anchor="end">No NAEP results yet</text>';
    sched.forEach(function (yr) {
      var x = X(yr + 0.1), fut = yr > lastRes;
      s += '<line x1="' + x + '" x2="' + x + '" y1="' + (top - 8) + '" y2="' + (h - 30) + '" stroke="' + (yr === lastRes ? COL.ink : COL.axis) + '" stroke-width="' + (yr === lastRes ? 1.5 : 1) + '"' + (fut ? ' stroke-dasharray="3 4"' : "") + "/>";
      s += '<text class="v' + (yr === lastRes ? " strong" : "") + '" x="' + x + '" y="' + (h - 12) + '" text-anchor="middle">' + (narrow ? "’" + String(yr).slice(2) : yr) + "</text>";
    });
    s += '<text x="' + X(sched[0] + 0.1) + '" y="14" text-anchor="' + (narrow ? "start" : "middle") + '" class="quiet">NAEP years</text>';
    s += '<text class="strong" x="' + X(lastRes + 0.1) + '" y="28" text-anchor="middle">Latest results</text>';
    items.forEach(function (it, k) {
      var cy = top + k * rowH + (narrow ? 34 : rowH / 2), xs = X(it.firstFall + 0.7);
      if (narrow) s += '<text class="strong" x="' + mL + '" y="' + (cy - 18) + '">' + esc(it.name) + "</text>";
      else { s += '<text class="strong" x="0" y="' + (cy - 2) + '">' + esc(it.name) + "</text>"; s += '<text class="quiet" x="0" y="' + (cy + 14) + '">' + esc(it.cite) + "</text>"; }
      s += '<path d="M' + xs + " " + (cy - 5) + "H" + (w - mR) + "V" + (cy + 5) + "H" + xs + "a5 5 0 0 1 0 -10Z" + '" fill="#D9DEE8"' + tipAttr("<b>" + esc(it.name) + "</b><br>" + esc(it.cite) + "<br>In schools from fall " + it.firstFall + (it.firstFallAssumed ? " (start year assumed)" : "")) + "/>";
      var e = it.exp[grade];
      if (e.partial && e.partial !== e.full) s += '<circle cx="' + X(e.partial + 0.1) + '" cy="' + cy + '" r="6.5" fill="#fff" stroke="' + COL.ink + '" stroke-width="2.5"' + tipAttr("<b>NAEP " + e.partial + "</b><br>First grade " + grade + " class in which some students could have been reached, for part of the program.") + "/>";
      if (e.full) s += '<circle cx="' + X(e.full + 0.1) + '" cy="' + cy + '" r="7" fill="' + COL.ink + '" stroke="#fff" stroke-width="2"' + tipAttr("<b>NAEP " + e.full + "</b><br>First grade " + grade + " class that could have had the program from its starting point.") + "/>";
    });
    return s + "</svg>";
  };

  /* --- A calendar of results: NAEP on one line, the state's own test on another.
         Each test keeps its own line because each has its own scale. Values are labels, never positions.
         A change of state test is drawn as a hard break, and the earlier test shows no results. --- */
  ch.calendar = function (w, ck) {
    var st = C.stateTest, cur = st.programs[st.current] || {}, old = st.programs[C.mapping.program] || {};
    var sub = (st.subjects || {})[CELL[ck].subject] || {}, sw = (st.statewide || []).filter(function (r) { return r.prog === st.current && r[sub.key] != null; });
    var reg = (st.regimes || [])[0], brk = reg ? reg.year - 0.5 : null, L = +latest(ck), nx = C.nextRelease || {};
    var from = +cell(ck).pre, ny = trendYears(ck).filter(function (y) { return +y >= from && isP(pair(ck, "ST", "mn", y)); });
    var pend = nx.assessmentYear && nx.assessmentYear > L ? nx.assessmentYear : null;
    var x0 = from - 0.7, x1 = Math.max(pend || L, sw.length ? sw[sw.length - 1].y : L) + 1.2;
    var narrow = w < 600, mL = narrow ? 12 : 222, mR = 12, X = lin(x0, x1, mL, w - mR);
    var top = 34, c1 = top + (narrow ? 50 : 26), c2 = c1 + (narrow ? 92 : 76), bot = c2 + 34, h = bot + 28;
    var T_ = cur.short || cur.name || "State test", cl = CELL[ck].label.toLowerCase();
    var s = '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + esc("A calendar of results. NAEP has " + cl + " results for " + NX.f.list(ny) + (pend ? ", and its " + pend + " results are expected " + nx.when : "") + ". " + T_ + " has results for " + NX.f.list(sw.map(function (r) { return r.schoolYear; })) + ". " + (old.name ? old.name + " was the state test before that. Its results are not comparable and are not shown. " : "") + "The table below has every value.") + '">';
    if (brk != null) {
      s += '<rect x="' + X(brk) + '" y="' + (top - 8) + '" width="' + (w - mR - X(brk)) + '" height="' + (bot - top + 8) + '" fill="' + COL.band2 + '"/>';
      s += '<text class="quiet" x="' + (w - mR - 6) + '" y="' + (top - 14) + '" text-anchor="end">Since ' + esc(T_) + " began</text>";
    }
    for (var yv = Math.ceil(x0); yv <= Math.floor(x1); yv++) {
      s += '<line x1="' + X(yv) + '" x2="' + X(yv) + '" y1="' + (top - 8) + '" y2="' + bot + '" stroke="' + COL.grid + '"/>';
      s += '<text class="v" x="' + X(yv) + '" y="' + (h - 8) + '" text-anchor="middle">' + (narrow ? "’" + String(yv).slice(2) : yv) + "</text>";
    }
    function lab(cy, a, b) {
      if (narrow) return '<text class="strong" x="' + mL + '" y="' + (cy - 36) + '">' + esc(a) + '</text><text class="quiet" x="' + mL + '" y="' + (cy - 21) + '">' + esc(b) + "</text>";
      return '<text class="strong" x="0" y="' + (cy - 2) + '">' + esc(a) + '</text><text class="quiet" x="0" y="' + (cy + 14) + '">' + esc(b) + "</text>";
    }
    /* NAEP line */
    s += lab(c1, "NAEP, " + cl, "average score, NAEP scale");
    s += '<line x1="' + X(x0) + '" x2="' + (w - mR) + '" y1="' + c1 + '" y2="' + c1 + '" stroke="' + COL.axis + '"/>';
    ny.forEach(function (yr) {
      var v = pair(ck, "ST", "mn", yr), cx = X(+yr);
      s += '<g' + tipAttr("<b>NAEP " + yr + "</b><br>" + esc(S.name) + ", " + esc(cl) + '<br>Average score <span class="t">' + r0(v[0]) + "</span> (margin of error " + moe(v[1]) + ")") + '><circle cx="' + cx + '" cy="' + c1 + '" r="15" fill="transparent"/><circle cx="' + cx + '" cy="' + c1 + '" r="6.5" fill="' + COL.state + '" stroke="#fff" stroke-width="2"/>';
      s += '<text x="' + cx + '" y="' + (c1 + 25) + '" text-anchor="middle" style="font-family:var(--mono);fill:#16213A">' + r0(v[0]) + "</text></g>";
    });
    if (pend) {
      s += '<g' + tipAttr("<b>NAEP " + pend + "</b><br>" + esc(nx.note || "")) + '><circle cx="' + X(pend) + '" cy="' + c1 + '" r="15" fill="transparent"/><circle cx="' + X(pend) + '" cy="' + c1 + '" r="6" fill="#fff" stroke="' + COL.state + '" stroke-width="2.5"/>';
      s += '<text class="quiet" x="' + X(pend) + '" y="' + (c1 + 25) + '" text-anchor="middle">' + (narrow ? "due" : "due " + esc(nx.when || "")) + "</text></g>";
    }
    /* state test line */
    s += lab(c2, T_ + ", " + (sub.label || ""), st.metricShort || "percent proficient");
    s += '<line x1="' + X(brk != null ? brk : x0) + '" x2="' + (w - mR) + '" y1="' + c2 + '" y2="' + c2 + '" stroke="' + COL.axis + '"/>';
    if (brk != null && old.name) {
      var bx0 = X(x0) + 2, bx1 = X(brk) - 9, t = old.name + ": earlier test, closed", t2 = old.name + ", closed";
      s += '<g' + tipAttr("<b>" + esc(old.name) + "</b><br>" + esc(old.span || "") + "<br>" + esc(st.flags.notComparable || "")) + '><rect x="' + bx0 + '" y="' + (c2 - 12) + '" width="' + Math.max(0, bx1 - bx0) + '" height="24" rx="4" fill="#E9ECF2" stroke="' + COL.axis + '" stroke-dasharray="4 3"/>';
      var tt = bx1 - bx0 > t.length * 6.6 ? t : bx1 - bx0 > t2.length * 6.6 ? t2 : "";
      if (tt) s += '<text x="' + ((bx0 + bx1) / 2) + '" y="' + (c2 + 4) + '" text-anchor="middle">' + esc(tt) + "</text>";
      s += "</g>";
      s += '<line x1="' + X(brk) + '" x2="' + X(brk) + '" y1="' + (c2 - 26) + '" y2="' + (c2 + 26) + '" stroke="' + COL.ink + '" stroke-width="3" stroke-linecap="round"/>';
      s += '<text class="strong" x="' + (narrow ? X(brk) + 6 : X(brk)) + '" y="' + (c2 - 33) + '" text-anchor="' + (narrow ? "start" : "middle") + '">Test changed</text>';
    }
    sw.forEach(function (r, i) {
      var v = r[sub.key], prev = i ? sw[i - 1][sub.key] : null, cx = X(r.y), d = 7;
      s += '<g' + tipAttr("<b>" + esc(T_) + ", " + esc(r.schoolYear) + "</b><br>" + esc(NX.f.cap(sub.label || "")) + ': <span class="t">' + v.toFixed(1) + "%</span> at or above proficient" + (prev != null ? "<br>" + prev.toFixed(1) + "% the year before" : "<br>First year of " + esc(T_) + ". Nothing earlier is comparable.")) + '><circle cx="' + cx + '" cy="' + c2 + '" r="15" fill="transparent"/>';
      s += '<path d="M' + cx + " " + (c2 - d) + "L" + (cx + d) + " " + c2 + "L" + cx + " " + (c2 + d) + "L" + (cx - d) + " " + c2 + 'Z" fill="' + COL.standard + '" stroke="' + COL.ink + '" stroke-width="1.5"/>';
      /* On a narrow screen neighbouring years sit close together, so labels alternate below and above the line. */
      var hug = narrow && i === 0 && brk != null;   /* keep the first label clear of the break line */
      s += '<text x="' + (hug ? cx - 7 : cx) + '" y="' + (narrow && i % 2 ? c2 - 13 : c2 + 25) + '" text-anchor="' + (hug ? "start" : "middle") + '" style="font-family:var(--mono);fill:#16213A">' + v.toFixed(1) + "%</text></g>";
    });
    return s + "</svg>";
  };

  /* --- Achievement levels as one stacked bar per row. rows: [{label, v:[below, basic, proficient, advanced], tip}] --- */
  var LEVELS = ["Below NAEP Basic", "NAEP Basic", "NAEP Proficient", "NAEP Advanced"], LEVCOL = ["#DCE3EE", "#A9C9F3", "#4F96E8", "#1A5CB4"];
  ch.levelNames = LEVELS; ch.levelColors = LEVCOL;
  ch.levels = function (w, rows) {
    var narrow = w < 560, mL = narrow ? 0 : 140, rowH = narrow ? 54 : 40, h = rows.length * rowH + 4, X = lin(0, 100, mL, w - 2);
    var s = '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + esc("Percent of students at each NAEP achievement level. " + rows.map(function (r) { return r.label + ": " + r.v.map(function (v, i) { return Math.round(v) + "% " + LEVELS[i]; }).join(", "); }).join(". ")) + '">';
    rows.forEach(function (r, k) {
      var y = k * rowH + (narrow ? 20 : 6), cum = 0;
      s += '<text class="' + (r.strong ? "strong" : "") + '" x="0" y="' + (narrow ? y - 6 : y + 17) + '">' + esc(r.label) + "</text>";
      r.v.forEach(function (v, i) {
        var x0 = X(cum), x1 = X(cum + v); cum += v;
        s += '<rect x="' + (x0 + 1) + '" y="' + y + '" width="' + Math.max(0, x1 - x0 - 2) + '" height="24" rx="3" fill="' + LEVCOL[i] + '"' + tipAttr("<b>" + esc(r.label) + "</b><br>" + LEVELS[i] + ': <span class="t">' + Math.round(v) + "%</span>") + "/>";
        if (x1 - x0 > 30) s += '<text x="' + ((x0 + x1) / 2) + '" y="' + (y + 16.5) + '" text-anchor="middle" style="font-family:var(--mono);fill:' + (i >= 2 ? "#fff" : "#16213A") + ';pointer-events:none">' + Math.round(v) + "%</text>";
      });
    });
    return s + "</svg>";
  };

  /* ================================================================== LAYOUT */

  NX.PAGES = [
    { id: "index", href: "index.html", label: "Overview" },
    { id: "state-leaders", href: "state-leaders.html", label: "State leaders" },
    { id: "legislators", href: "legislators.html", label: "Legislators" },
    { id: "press", href: "press.html", label: "Press" },
    { id: "public", href: "public.html", label: "Public" },
    { id: "districts", href: "districts.html", label: "Districts" },
    { id: "researchers", href: "researchers.html", label: "Researchers" },
    { id: "methods", href: "methods.html", label: "Methods" }
  ];

  function chrome() {
    var page = document.body.getAttribute("data-page") || "index";
    /* What the site is (for example "Mock-up"). It leads the strip at the top, sits beside the site name,
       which stays on screen, and is repeated in the footer, in the page title and under each view in print. */
    var status = C.site.status || "";
    var mk = status ? '<strong class="mk">' + esc(status) + "</strong>" : "";
    var head = document.getElementById("site-header");
    if (head) {
      var home = C.site.home;
      var short = C.site.statusShort;
      head.innerHTML = '<div class="banner' + (short ? " has-short" : "") + '" role="note"><div class="wrap"><p>' + (mk ? mk + '<span class="vh-only">.</span> ' : "") +
        '<span class="full">' + esc(C.site.banner) + "</span>" + (short ? '<span class="short">' + esc(short) + "</span>" : "") + "</p>" +
        (home && home.href ? '<a class="uplink" href="' + esc(home.href) + '">← ' + esc(home.label || "Up") + "</a>" : "") + "</div></div>";
      var bar = document.createElement("div"); bar.className = "site-head";
      bar.innerHTML = '<div class="wrap"><a class="brand" href="index.html"><span>' + esc(C.site.title) + "</span> " + mk + " <small>" + esc(latest(CELLS[0])) + ' results</small></a><nav class="site-nav" aria-label="Pages">' +
        NX.PAGES.map(function (p) { return '<a href="' + p.href + '"' + (p.id === page ? ' aria-current="page"' : "") + ">" + p.label + "</a>"; }).join("") + "</nav></div>";
      head.parentNode.insertBefore(bar, head.nextSibling);
    }
    var foot = document.getElementById("site-footer");
    if (foot) {
      foot.className = "site-foot";
      foot.innerHTML = '<div class="wrap"><div class="cols"><div><h2>About these numbers</h2><p>NAEP scores, standard errors and significance tests were pulled from the NAEP Data Service on ' + day(D.pulled) +
        " (service version " + esc(D.api.serviceVersion) + ", " + D.api.calls + " calls, " + D.api.failed + " failed). “The nation” means public schools nationwide, the group NCES uses for state comparisons. Facts about " + esc(S.name) + "’s own tests and laws were checked against their sources on " + day(C.site.checked) +
        '. <a href="methods.html">Methods and sources</a>.</p><p>' + (status ? "<strong>" + esc(status) + ".</strong> " : "") + esc(C.site.banner) + "</p></div><div><h2>Pages</h2><ul>" +
        NX.PAGES.map(function (p) { return '<li><a href="' + p.href + '">' + p.label + "</a></li>"; }).join("") + "</ul></div></div></div>";
    }
    document.querySelectorAll("[data-fill]").forEach(function (n) { n.textContent = fill(n.getAttribute("data-fill")); });
    /* The page title is written from the template on <body>, with the status at the end. The <title> in the
       page itself is what a reader without JavaScript gets. */
    var tpl = document.body.getAttribute("data-title");
    if (tpl) document.title = fill(tpl) + (status ? " (" + status.toLowerCase() + ")" : "");
    else if (document.title.indexOf("{") >= 0) document.title = fill(document.title);
    if (status) {
      /* Paper copies: one line closes every view, and browsers that support page margin boxes repeat it at the foot of every page. */
      var line = (status + "." + (C.site.statusShort ? " " + C.site.statusShort : "")).replace(/[\r\n]+/g, " ");
      document.querySelectorAll("section.view").forEach(function (v) { v.setAttribute("data-caveat", line); });
      var pg = document.createElement("style");
      pg.textContent = '@page { @bottom-center { content: "' + line.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"; font: 600 8pt/1.2 Inter, system-ui, sans-serif; color: #333; } }';
      document.head.appendChild(pg);
    }
  }

  function subnav() {
    var holder = document.getElementById("subnav"); if (!holder) return;
    var views = document.querySelectorAll("section.view[id]");
    holder.className = "subnav";
    holder.innerHTML = '<div class="wrap">' + Array.prototype.map.call(views, function (v) {
      return '<a href="#' + v.id + '">' + esc(fill(v.getAttribute("data-nav") || v.id)) + "</a>";
    }).join("") + "</div>";
    if (!("IntersectionObserver" in window)) return;
    var links = holder.querySelectorAll("a");
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        for (var i = 0; i < links.length; i++) links[i].classList.toggle("on", links[i].getAttribute("href") === "#" + e.target.id);
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    Array.prototype.forEach.call(views, function (v) { io.observe(v); });
  }

  function renderAll() {
    document.querySelectorAll("[data-view]").forEach(function (el) {
      var fn = NX.views[el.getAttribute("data-view")]; if (!fn) return;
      var body = el.querySelector(".vb");
      if (!body) {
        var q = el.getAttribute("data-q");
        el.innerHTML = (q ? '<div class="q"><h2>' + esc(fill(q)) + "</h2></div>" : "") + '<div class="vb"></div>';
        body = el.querySelector(".vb");
      }
      try { fn(body, el.dataset || {}, el); }
      catch (err) { body.innerHTML = '<p class="because">This view could not be drawn (' + esc(err.message) + ").</p>"; if (window.console) console.error(el.id, err); }
    });
  }
  NX.renderAll = renderAll;

  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[data-setcell]") : null; if (!a) return;
    try { window.sessionStorage.setItem("nx-cell", a.getAttribute("data-setcell")); } catch (err) { /* the link still works without it */ }
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button[data-cell],button[data-since],button[data-grade]") : null; if (!b) return;
    var host = b.closest("[data-view]"), attr = b.hasAttribute("data-cell") ? "cell" : b.hasAttribute("data-since") ? "since" : "grade", val = b.getAttribute("data-" + attr);
    NX.state[attr] = val; renderAll();
    if (host) { var again = host.querySelector('button[data-' + attr + '="' + val + '"]'); if (again) again.focus({ preventScroll: true }); }
  });
  document.addEventListener("toggle", function (e) {
    var d = e.target; if (d && d.matches && d.matches("details.tbl[data-key]")) NX.state.open[d.getAttribute("data-key")] = d.open;
  }, true);

  var lastW = 0, timer = null;
  window.addEventListener("resize", function () {
    clearTimeout(timer);
    timer = setTimeout(function () { if (window.innerWidth !== lastW) { lastW = window.innerWidth; renderAll(); landingLine(); } }, 160);
  });

  /* Where a link to a section stops. The header stays on screen, and on a page with section tabs so do the tabs,
     so a section has to stop below both. Otherwise its heading, the question the reader came for, is hidden. */
  function landingLine() {
    var head = document.querySelector(".site-head"), tabs = document.querySelector(".subnav");
    var bars = (head ? head.offsetHeight : 0) + (tabs ? tabs.offsetHeight : 0);
    document.documentElement.style.scrollPaddingTop = Math.max(76, bars + 8) + "px";
  }
  /* A link to a section of another page. The browser scrolls to the section before the views are drawn and before
     the web fonts arrive, and each of those moves the section. So the page lines the section up again after each,
     for a few seconds, and stops as soon as the reader moves the page. */
  function settle() {
    landingLine();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(landingLine);
    var id = location.hash.slice(1); try { id = decodeURIComponent(id); } catch (err) { /* keep the text as written */ }
    var el = id && document.getElementById(id); if (!el) return;
    var root = document.documentElement, live = true;
    function stop() { live = false; }
    function go() {
      if (!live) return;
      landingLine();
      var was = root.style.scrollBehavior; root.style.scrollBehavior = "auto"; el.scrollIntoView(); root.style.scrollBehavior = was;
    }
    ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (ev) { window.addEventListener(ev, stop, { capture: true, passive: true }); });
    go();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { window.requestAnimationFrame(go); });
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { window.requestAnimationFrame(go); });
    window.addEventListener("load", function () { window.requestAnimationFrame(go); });
    window.setTimeout(stop, 8000);
  }

  NX.start = function () {
    /* A grade and subject can be handed to this page in the address (?cell=G8M) or by a link on another page of the site. */
    var m = /[?&]cell=(G[48][MR])/.exec(location.search); if (m && D.cells[m[1]]) NX.state.cell = m[1];
    else { try { var sc = window.sessionStorage.getItem("nx-cell"); if (sc && D.cells[sc]) NX.state.cell = sc; window.sessionStorage.removeItem("nx-cell"); } catch (err) { /* storage is not available: the default grade and subject is shown */ } }
    lastW = window.innerWidth;
    chrome(); renderAll(); subnav();
    settle();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { NX.start(); });
  else setTimeout(function () { NX.start(); }, 0);
})();
