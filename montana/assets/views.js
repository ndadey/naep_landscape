/* NAEP state microsite: views, part 1.
 * Shared sentence builders, the overview page, and the views first written for state leaders
 * (several are reused on other pages with different wording).
 *
 * Every view follows the same order: the answer in words, one chart, the numbers behind it,
 * what it cannot tell you, a sentence that is safe to say, and the sources.
 */
(function () {
  "use strict";
  var NX = window.NX; if (!NX) return;
  var q = NX.q, f = NX.f, h = NX.h, ch = NX.charts, u = NX.u, chip = NX.chip, verb = NX.verb;
  var CELLS = NX.CELLS, CELL = NX.CELL, D = NX.D, C = NX.C, S = C.state, V = NX.views, esc = f.esc;
  var L = q.latest(CELLS[0]), PRIOR = D.cells[CELLS[0]].prior, PRE = D.cells[CELLS[0]].pre;
  var N = CELLS.length, ST = esc(S.name);
  NX.state.since = PRE; NX.state.grade = "4";

  /* ------------------------------------------------------ sentence builders */

  function lc(ck) { return CELL[ck].label.toLowerCase(); }
  function names(cks) { return f.list(cks.map(lc)); }
  function allOr(cks) { return cks.length === N ? "all " + f.words(N) : names(cks); }
  function anyOr(cks) { return cks.length === N ? "any of the " + f.words(N) : names(cks); }   /* after a negative */
  function nOf(n) { return n === N ? "all " + f.words(N) : f.words(n) + " of " + f.words(N); }
  function clauses(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + ", and " + a[a.length - 1]; }
  function tally(fn) {
    var t = { H: [], L: [], E: [], c: {} };
    CELLS.forEach(function (k) { var c = fn(k); if (c) { t[c.code].push(k); t.c[k] = c; } });
    return t;
  }
  /* "higher in A and B, and not significantly different in C". `than` is added to each verb when given. */
  function phrase(t, than) {
    var p = [], w = than ? [" than " + than, " than " + than, " from " + than] : ["", "", ""];
    if (t.H.length) p.push("<strong>higher" + w[0] + "</strong> in " + allOr(t.H));
    if (t.L.length) p.push("<strong>lower" + w[1] + "</strong> in " + allOr(t.L));
    if (t.E.length) p.push("<strong>not significantly different" + w[2] + "</strong> in " + anyOr(t.E));
    return clauses(p);
  }
  function vsBase(k) { return q.vsYear(k, q.baseYear(k)); }
  var T = {
    nation: function () { return tally(q.vsNation); },
    prior: function () { return tally(function (k) { return q.vsYear(k, PRIOR); }); },
    pre: function () { return tally(function (k) { return q.vsYear(k, PRE); }); },
    base: function () { return tally(vsBase); }
  };
  var SHORT = { H: "Higher", L: "Lower", E: "Not significantly different" };
  function dpts(d) { var r = Math.round(Math.abs(d)); return f.sg(d) + (r === 1 ? " point" : " points"); }
  function nice(label) {
    return ({ "Identified as students with disabilities": "Students with disabilities", "Not identified as students with disabilities": "Students without disabilities", "ELL": "English learners", "Not ELL": "Students who are not English learners", "Economically disadvantaged": "Economically disadvantaged students", "Not economically disadvantaged": "Students who are not economically disadvantaged", "Male": "Boys", "Female": "Girls", "White": "White students", "Black": "Black students", "Hispanic": "Hispanic students", "Asian/Pacific Islander": "Asian/Pacific Islander students", "American Indian/Alaska Native": "American Indian/Alaska Native students", "Two or more races": "Students of two or more races" })[label] || label;
  }
  function low(label) { var n = nice(label); return /^(White|Black|Hispanic|Asian|American|English)/.test(n) ? n : n.charAt(0).toLowerCase() + n.slice(1); }
  function catName(g, id) { for (var i = 0; i < g.cats.length; i++) if (g.cats[i][0] === id) return g.cats[i][1]; return id; }
  NX.s = { lc: lc, names: names, allOr: allOr, anyOr: anyOr, nOf: nOf, clauses: clauses, tally: tally, phrase: phrase, T: T, SHORT: SHORT, dpts: dpts, nice: nice, low: low, catName: catName, vsBase: vsBase };

  /* ------------------------------------------------- facts several views use */

  /* Student groups that NCES's tests flag: lower than the comparison year, or below the same group nationally. */
  function groupFlags(year) {
    var out = [];
    CELLS.forEach(function (ck) {
      var G = q.cell(ck).g;
      Object.keys(G).forEach(function (vn) {
        var g = G[vn], li = g.years.indexOf(L);
        g.cats.forEach(function (cat) {
          var id = cat[0];
          if (/not available/i.test(cat[1])) return;
          var mn = g.ST.mn[id] && g.ST.mn[id][li], rp = g.ST.rp[id] && g.ST.rp[id][li];
          if (!q.isP(mn)) return;
          if (q.isP(rp) && rp[0] > 80) return;           /* nearly everyone: mirrors the overall result */
          var sig = [], a = g.sy[id] && g.sy[id][year], b = g.sj[id];
          if (a && a[0] === "L") sig.push({ k: "since", code: "L", text: "Lower than " + year + " (" + f.sg(a[1]) + ")", mag: Math.abs(a[1]) });
          if (b && b[0] === "L") sig.push({ k: "nation", code: "L", text: "Below the same group nationally (" + f.sg(b[1]) + ")", mag: Math.abs(b[1]) });
          if (sig.length) out.push({ ck: ck, v: vn, id: id, label: cat[1], mn: mn, rp: rp, sig: sig, mag: Math.max.apply(null, sig.map(function (s) { return s.mag; })) });
        });
      });
    });
    out.sort(function (x, y) { return y.sig.length - x.sig.length || y.mag - x.mag; });
    return out;
  }
  /* Gaps between two groups, with whether NCES finds the gap changed since `year`. */
  function gaps(year) {
    var out = [];
    CELLS.forEach(function (ck) {
      var G = q.cell(ck).g;
      Object.keys(G).forEach(function (vn) {
        var g = G[vn], chg = {};
        ((g.gy && g.gy[year]) || []).forEach(function (e) { chg[e[0] + "|" + e[1]] = e; });
        (g.sv || []).forEach(function (e) {
          var c = chg[e[0] + "|" + e[1]];
          out.push({ ck: ck, v: vn, a: e[0], b: e[1], an: catName(g, e[0]), bn: catName(g, e[1]), code: e[2], gap: e[3], then: c ? c[3] : null, change: c ? c[4] : null, ccode: c ? c[5] : null });
        });
      });
    });
    return out;
  }
  /* The pair of groups with the largest significant gap, described across all grades and subjects. */
  function largestGap(vn, year) {
    var all = gaps(year).filter(function (g) { return g.v === vn && g.code !== "E"; }), by = {};
    all.forEach(function (g) { var k = g.a + "|" + g.b; (by[k] = by[k] || []).push(g); });
    var best = null;
    Object.keys(by).forEach(function (k) {
      var arr = by[k], mean = arr.reduce(function (s, g) { return s + Math.abs(g.gap); }, 0) / arr.length;
      if (arr.length >= Math.min(N, 3) && (!best || mean > best.mean)) best = { arr: arr, mean: mean };
    });
    if (!best) return null;
    var abs = best.arr.map(function (g) { return Math.abs(g.gap); }), g0 = best.arr[0], hiFirst = g0.gap > 0;
    return { hi: hiFirst ? g0.an : g0.bn, lo: hiFirst ? g0.bn : g0.an, min: Math.min.apply(null, abs), max: Math.max.apply(null, abs), n: best.arr.length, changed: best.arr.filter(function (g) { return g.ccode && g.ccode !== "E"; }), arr: best.arr };
  }
  /* Groups NAEP cannot report for this state in the latest year, in every grade and subject. */
  function suppressed() {
    var seen = {}, out = [];
    CELLS.forEach(function (ck) {
      var G = q.cell(ck).g;
      Object.keys(G).forEach(function (vn) {
        var g = G[vn], li = g.years.indexOf(L);
        g.cats.forEach(function (cat) {
          if (/not available/i.test(cat[1])) return;
          var k = vn + "|" + cat[0]; seen[k] = seen[k] || { label: cat[1], cells: [] };
          if (!q.isP(g.ST.mn[cat[0]] && g.ST.mn[cat[0]][li])) seen[k].cells.push(ck);
        });
      });
    });
    Object.keys(seen).forEach(function (k) { if (seen[k].cells.length) out.push(seen[k]); });
    return out;
  }
  /* Which NAEP administration first tests students a program could have reached. */
  function nextNaep(y) { var s = C.naep.schedule; for (var i = 0; i < s.length; i++) if (s[i] >= y) return s[i]; return null; }
  function exposure(it) {
    var o = {};
    [4, 8].forEach(function (g) {
      o[g] = { full: nextNaep(it.firstFall + (g - it.entryGrade) + 1), partial: nextNaep(it.firstFall + Math.max(0, g - it.lastGrade) + 1) };
    });
    return o;
  }
  function verdictFor(e) {
    var last = +L;
    if (e.full && e.full <= last) return { k: "part", label: "Can be examined, with limits" };
    if (e.partial && e.partial <= last) return { k: "no", label: "Too early to judge" };
    return { k: "cant", label: "Cannot be judged yet" };
  }
  function initiatives() {
    return (C.initiatives || []).map(function (it) { var o = {}; for (var k in it) o[k] = it[k]; o.exp = exposure(it); return o; });
  }
  function whenResults(year) { return C.nextRelease && year === C.nextRelease.assessmentYear ? " (results expected " + esc(C.nextRelease.when) + ")" : ""; }
  NX.facts = { groupFlags: groupFlags, gaps: gaps, largestGap: largestGap, suppressed: suppressed, exposure: exposure, verdictFor: verdictFor, initiatives: initiatives, whenResults: whenResults };

  /* ============================================================== OVERVIEW */

  /* The results in plain words. This comes before any table or chart. */
  V.summary = function (el) {
    var tn = T.nation(), tp = T.prior(), t9 = T.pre();
    el.innerHTML = '<p class="lede-two">In ' + L + ", " + ST + " scored " + phrase(tn, "the nation") + '.</p><p class="lede-two">Compared with its own ' + PRIOR + " results, " + ST + " was " + phrase(tp) + '.</p><p class="lede-two">Compared with ' + PRE + ", it was " + phrase(t9) + ".</p>";
  };

  V.readings = function (el) {
    var s = "";
    function cmpCell(c, label, cls, extra) {
      if (!c) return '<td class="' + cls + '" data-label="' + esc(label) + '">Not available</td>';
      return '<td class="' + cls + '" data-label="' + esc(label) + '"><div class="cmp">' + chip(c.code, SHORT[c.code]) + '<span class="d">' + (extra ? f.sg(c.d) + extra : dpts(c.d)) + "</span>" + NX.ivbar(c) + "</div></td>";
    }
    s += '<div class="two"><table class="readings"><colgroup><col class="c1"><col class="c2"><col><col><col><col></colgroup><thead><tr class="grp"><th></th><th></th><th class="r1" scope="col">Next to the nation</th><th class="r2" colspan="3" scope="colgroup">Next to its own past</th></tr>' +
      '<tr><th scope="col">Grade and subject</th><th scope="col">' + ST + ", " + L + '</th><th scope="col">Against the nation, ' + L + '</th><th scope="col">Against ' + PRIOR + '</th><th scope="col">Against ' + PRE + '</th><th scope="col">Against the first comparable year</th></tr></thead><tbody>';
    CELLS.forEach(function (k) {
      var a = q.pair(k, "ST", "mn", L), b = q.pair(k, "NP", "mn", L), by = q.baseYear(k);
      s += '<tr><th scope="row"><a href="state-leaders.html#standing" data-setcell="' + k + '">' + CELL[k].label + "</a></th>" +
        '<td data-label="' + ST + ", " + L + '"><span class="score">' + f.r0(a[0]) + "<small>nation " + f.r0(b[0]) + "</small></span></td>" +
        cmpCell(q.vsNation(k), "Against the nation", "r1") + cmpCell(q.vsYear(k, PRIOR), "Against " + PRIOR, "r2first") + cmpCell(q.vsYear(k, PRE), "Against " + PRE, "") + cmpCell(vsBase(k), "Against " + by, "", " since " + by) + "</tr>";
    });
    s += "</tbody></table>";
    s += '<p class="keyline"><span>' + chip("H", "Higher") + " " + chip("L", "Lower") + " " + chip("E", "Not significantly different") + " are NCES’s own significance tests.</span><span>Each bar is the difference in score points with an approximate 95% interval. The dashed tick is zero. A filled dot means NCES found a difference.</span></p></div>";
    s += h.srcs(["naep"]);
    el.innerHTML = s;
  };

  var QUESTIONS = [
    { q: "Is {state} above or below the nation?", to: "state-leaders.html#standing", who: "State leaders", kw: "above below nation national average compare standing higher lower behind ahead", alt: [["Public", "public.html#tiles"]] },
    { q: "Are {state}’s scores going up or down?", to: "press.html#change", who: "Press", kw: "up down trend rise fall drop decline improve increase decrease change gain loss", alt: [["Public", "public.html#clocks"]] },
    { q: "Have scores recovered from the pandemic?", to: "state-leaders.html#standing", who: "State leaders", kw: "pandemic covid recover recovery 2019 learning loss rebound back", alt: [["Legislators", "legislators.html#claims"]] },
    { q: "Can {test} results be lined up with NAEP’s?", to: "state-leaders.html#compare", who: "State leaders", kw: "state test own assessment compare comparison line up results discrepancy honesty gap different scale", tests: true, alt: [["Districts", "districts.html#statetest"]] },
    { q: "Is {state}’s proficiency bar high or low?", to: "legislators.html#bar", who: "Legislators", kw: "bar standard rigor cut score proficiency high low mapping easy hard", alt: [["Researchers", "researchers.html#linking"]] },
    { q: "What does “proficient” actually mean?", to: "public.html#proficient", who: "Public", kw: "proficient proficiency grade level basic advanced meaning mean achievement levels", alt: [["Press", "press.html#proficient"]] },
    { q: "Which students need attention most?", to: "state-leaders.html#attention", who: "State leaders", kw: "gap gaps equity students groups subgroups attention lowest struggling native american indian disabilities poverty girls boys", alt: [["Districts", "districts.html#hypotheses"]] },
    { q: "Did the law or program we passed work?", to: "legislators.html#law", who: "Legislators", kw: "law bill program policy initiative work effect impact literacy numeracy dyslexia funding cause credit", alt: [["State leaders", "state-leaders.html#initiatives"], ["Press", "press.html#credit"]] },
    { q: "How does {state} compare with neighboring states?", to: "state-leaders.html#benchmark", who: "State leaders", kw: "neighbors neighboring states rank ranking peers idaho wyoming dakota compare benchmark target goal", alt: [] },
    { q: "Can I say this in public?", to: "legislators.html#claims", who: "Legislators", kw: "claim say statement talking point speech accurate true fact check quote", alt: [["Press", "press.html#headline"]] },
    { q: "What does NAEP say about my district or school?", to: "districts.html#ladder", who: "Districts", kw: "district school my child student local superintendent principal teacher classroom", alt: [["Public", "public.html#limits"]] },
    { q: "How sure are these numbers?", to: "researchers.html#uncertainty", who: "Researchers", kw: "sure certain uncertainty margin error significant significance standard sample confidence interval reliable", alt: [["Methods", "methods.html"]] }
  ];
  NX.QUESTIONS = QUESTIONS;
  var STOP = { the: 1, and: 1, are: 1, for: 1, how: 1, what: 1, does: 1, did: 1, our: 1, with: 1, about: 1, this: 1, that: 1, can: 1, is: 1, of: 1, in: 1, to: 1, a: 1, or: 1, my: 1, it: 1, do: 1, on: 1, we: 1 };

  V.frontdoor = function (el) {
    if (el.firstChild) return;
    el.innerHTML = '<div class="finder"><label class="vh-only" for="nx-find">Type a question or a few words</label><input id="nx-find" type="search" autocomplete="off" placeholder="Type a question or a few words, for example: literacy law, neighbors, proficient"></div><p class="finder-msg" id="nx-find-msg" aria-live="polite"></p><ol class="qlist" id="nx-qlist"></ol>';
    var listEl = el.querySelector("#nx-qlist"), msg = el.querySelector("#nx-find-msg"), input = el.querySelector("#nx-find");
    function item(Q) {
      return '<li><a class="main" href="' + Q.to + '">' + esc(f.fill(Q.q)) + '</a><span class="to">On the ' + esc(Q.who) + " page" +
        Q.alt.map(function (a) { return ' · <a href="' + a[1] + '">also on ' + esc(a[0]) + "</a>"; }).join("") + "</span></li>";
    }
    function draw(qs) { listEl.innerHTML = qs.map(item).join(""); }
    draw(QUESTIONS);
    input.addEventListener("input", function () {
      var toks = input.value.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(function (t) { return t.length > 1 && !STOP[t]; });
      if (!toks.length) { msg.textContent = ""; draw(QUESTIONS); return; }
      var scored = QUESTIONS.map(function (Q) {
        var hay = (f.fill(Q.q) + " " + Q.kw + (Q.tests ? " " + Object.keys(C.stateTest.programs).map(function (k) { return k + " " + C.stateTest.programs[k].name; }).join(" ") : "")).toLowerCase().split(/[^a-z0-9]+/), sc = 0;
        toks.forEach(function (t) { if (hay.some(function (w) { return w === t || (t.length > 3 && (w.indexOf(t) === 0 || t.indexOf(w) === 0 && w.length > 3)); })) sc++; });
        return { Q: Q, sc: sc };
      }).filter(function (x) { return x.sc > 0; }).sort(function (a, b) { return b.sc - a.sc; });
      if (scored.length) { msg.textContent = scored.length === 1 ? "One question matches." : "Closest " + Math.min(3, scored.length) + " of " + scored.length + " matching questions."; draw(scored.slice(0, 3).map(function (x) { return x.Q; })); }
      else { msg.textContent = "No clean match. NAEP may not be able to answer that. All twelve questions are below, and the methods page lists what NAEP cannot say."; draw(QUESTIONS); }
    });
  };

  /* ========================================================== STATE LEADERS */

  function sayStanding(ck, vn, vp, v9) {
    var head = ST + "’s " + lc(ck) + " score in " + L + " was ";
    if (vn.code === "E" && vp.code === "E" && v9.code === "E") return head + "not significantly different from the nation’s, or from " + ST + "’s own scores in " + PRIOR + " and " + PRE + ".";
    if (vp.code === "E" && v9.code === "E") return head + verb(vn.code, "the nation’s") + ", and not significantly different from " + ST + "’s own scores in " + PRIOR + " or " + PRE + ".";
    return head + verb(vn.code, "the nation’s") + ", " + (vp.code === "E" ? "not significantly different from " + PRIOR : verb(vp.code, "in " + PRIOR)) + ", and " + (v9.code === "E" ? "not significantly different from " + PRE : verb(v9.code, "in " + PRE)) + ".";
  }

  V.standing = function (el, o) {
    var ck = NX.state.cell, c = q.cell(ck), a = q.pair(ck, "ST", "mn", L), b = q.pair(ck, "NP", "mn", L), by = q.baseYear(ck);
    var vn = q.vsNation(ck), vp = q.vsYear(ck, PRIOR), v9 = q.vsYear(ck, PRE), vb = vsBase(ck);
    /* Own-past comparisons, merging years that get the same "not significantly different" verdict. */
    var pastItems = [[vp, PRIOR, ""], [v9, PRE, ""], [vb, by, ", the first comparable year"]], same = [], moved = [];
    pastItems.forEach(function (p) {
      if (p[0].code === "E") same.push(p[1] + p[2]);
      else moved.push("<strong>" + (p[0].code === "H" ? "higher" : "lower") + " than in " + p[1] + "</strong>" + p[2] + ", by about " + f.pts(p[0].d));
    });
    var pastTxt = [];
    if (same.length) pastTxt.push("<strong>not significantly different from " + (same.length > 1 ? same.slice(0, -1).join(", ") + " or " + same[same.length - 1] : same[0]) + "</strong>");
    pastTxt = pastTxt.concat(moved);
    var s = h.cellSeg();
    s += '<p class="answer">In ' + L + ", " + ST + "’s " + lc(ck) + " average was <strong>" + f.r0(a[0]) + "</strong>, <strong>" + verb(vn.code, "the nation’s") + "</strong> (" + f.r0(b[0]) + "). Against " + ST + "’s own past it was " + pastTxt.join("; ") + ".</p>";
    var cv = c.cvn && c.cvn[PRE], extra = [];
    if (cv && cv[3] !== "E") extra.push("Since " + PRE + ", " + ST + "’s change (" + f.sg(cv[0]) + ") was " + (cv[3] === "H" ? "more favorable" : "less favorable") + " than the nation’s (" + f.sg(cv[1]) + "), and NCES finds that difference significant.");
    var ap = q.pair(ck, "ST", "ap", L), bb = q.pair(ck, "ST", "bb", L), apn = q.pair(ck, "NP", "ap", L), apc = q.sigJuris(ck, "ap", "NP");
    extra.push(f.pc(ap[0]) + " of " + ST + "’s grade " + CELL[ck].grade + " students scored at or above NAEP Proficient (" + verb(apc, "the nation’s " + f.pc(apn[0])) + ") and " + f.pc(bb[0]) + " scored below NAEP Basic.");
    s += '<p class="because">' + extra.join(" ") + "</p>";
    s += '<div class="rowchips"><span class="pair">Against the nation ' + chip(vn.code, SHORT[vn.code]) + '</span><span class="pair">' + PRIOR + " " + chip(vp.code, SHORT[vp.code]) + '</span><span class="pair">' + PRE + " " + chip(v9.code, SHORT[v9.code]) + '</span><span class="pair">' + by + " " + chip(vb.code, SHORT[vb.code]) + "</span></div>";
    var w = u.width(el);
    s += h.figure(CELL[ck].label + ": average score, " + by + " to " + L, ch.trend(w, ck),
      "Scores are on the NAEP scale of 0 to 500. NAEP tests a sample of students, so every score has a margin of error. Point at a year to see it, and to see how " + L + " compares with that year.",
      '<div class="legend"><span><i class="dot"></i>' + ST + '</span><span><i style="border-top-color:#6B7487"></i>Nation (public schools)</span><span><i class="dash"></i>NAEP achievement level</span></div>');
    var yrs = q.trendYears(ck);
    s += h.table("standing", CELL[ck].label + ": average scores by year. The last column is NCES’s test of " + ST + "’s " + L + " score against that year.",
      [{ t: "Year" }, { t: ST, n: 1 }, { t: "Margin of error", n: 1 }, { t: "Nation", n: 1 }, { t: L + " against this year" }],
      yrs.map(function (y) {
        var p = q.pair(ck, "ST", "mn", y), n = q.pair(ck, "NP", "mn", y), sv = q.sigYear(ck, "ST", "mn", y);
        return [y, f.r0(p[0]), f.moe(p[1]), q.isP(n) ? f.r0(n[0]) : "–", y === L ? "–" : sv ? chip(sv[0], SHORT[sv[0]]) + " " + dpts(sv[1]) : "Not tested"];
      }));
    s += h.notes([
      "<b>Why scores moved.</b> NAEP measures what students know and can do. It does not measure causes.",
      "<b>How any district, school or student did.</b> For " + ST + ", NAEP reports the state as a whole and nothing smaller.",
      "<b>Whether students are at grade level.</b> NAEP’s achievement levels are not grade-level standards."
    ], sayStanding(ck, vn, vp, v9),
      ["“Flat”, “unchanged” or “held steady” for a difference that is not significant. NAEP could not detect a change. That is not proof there was none.",
        "A rank among states. Many states’ scores are too close to tell apart."]);
    s += h.usefor("a shared, defensible statement of where " + ST + " stands and which way it has moved.", "judging a program, a district or a school year.");
    s += h.srcs(["naep", "cuts"]);
    el.innerHTML = s;
  };

  /* ---- The state's own test beside NAEP.
     Rules: a score means something only on its own scale. Results from two tests are never set
     side by side as levels. Change is read within one test. A change of test is a break. ---- */
  function curTest() { var st = C.stateTest; return st.programs[st.current] || {}; }
  function oldTest() { return C.stateTest.programs[C.mapping.program] || {}; }
  function ownRows(ck) {
    var st = C.stateTest, sub = (st.subjects || {})[CELL[ck].subject] || {};
    return { sub: sub, rows: (st.statewide || []).filter(function (r) { return r.prog === st.current && r[sub.key] != null; }) };
  }

  V.compare = function (el) {
    var ck = NX.state.cell, st = C.stateTest, cur = curTest(), old = oldTest(), T_ = esc(cur.short || cur.name || "the state test"), own = ownRows(ck), sw = own.rows, sub = own.sub;
    var first = sw[0], last = sw[sw.length - 1], prev = sw.length > 1 ? sw[sw.length - 2] : null, nx = C.nextRelease || {}, Lk = q.latest(ck);
    var s = h.cellSeg();
    if (!first) { el.innerHTML = s + '<p class="answer">No statewide ' + T_ + " results are on this site yet.</p>"; return; }
    var overlap = +Lk >= first.y;
    s += '<p class="answer">' + (overlap
      ? "<strong>Only by direction, never by level.</strong> " + T_ + " and NAEP both have results since " + esc(first.schoolYear) + ". Each can be read for whether it moved up or down on its own scale."
      : "<strong>Not yet, and never by their levels.</strong> " + T_ + ", " + ST + "’s own test since " + esc(first.schoolYear) + ", has " + f.words(sw.length) + (sw.length === 1 ? " year" : " years") + " of statewide results. NAEP last tested " + ST + " in " + Lk + ", before " + T_ + " began. The first NAEP results that overlap it are the " + esc(nx.label || "next results") + ", expected " + esc(nx.when || "later") + ".") + "</p>";
    s += '<p class="because">' + (overlap ? "" : "When they do overlap, the fair reading is whether each test moved up or down on its own scale. ") + "A " + T_ + " percentage and a NAEP score or percentage sit on different scales and are not comparable.</p>";
    var w = u.width(el);
    s += h.figure(CELL[ck].label + " on NAEP, and " + esc(sub.label || "") + " on " + T_ + ": when each test has a result", ch.calendar(w, ck),
      "Each test has its own line because each has its own scale. The numbers are labels. Nothing here places a NAEP score and a " + T_ + " percentage on one axis." + (old.name ? " " + esc(old.name) + " results are not shown, because a change of test is a break that no line crosses." : ""),
      '<div class="legend"><span><i class="dot"></i>NAEP result</span>' + (nx.assessmentYear > +Lk ? '<span><i class="ring" style="border-color:#257de0"></i>NAEP given, results not out</span>' : "") + '<span><i class="dia"></i>' + T_ + " result</span></div>");
    var c = q.vsYear(ck, PRIOR), a = q.pair(ck, "ST", "mn", Lk), b = q.pair(ck, "ST", "mn", PRIOR), v1 = last[sub.key], v0 = prev ? prev[sub.key] : null;
    s += '<div class="cards2"><div class="mini"><h3>Change on NAEP, ' + lc(ck) + "</h3><p>Average score <b class=\"mono\">" + f.r0(a[0]) + "</b> in " + Lk + " and <b class=\"mono\">" + f.r0(b[0]) + "</b> in " + PRIOR + ".</p><p>" + (c ? chip(c.code, SHORT[c.code]) + " NCES’s test of " + Lk + " against " + PRIOR + "." : "No test available.") + "</p></div>";
    s += '<div class="mini"><h3>Change on ' + T_ + ", " + esc(sub.label || "") + "</h3><p><b class=\"mono\">" + v1.toFixed(1) + "%</b> at or above proficient in " + esc(last.schoolYear) + (prev ? " and <b class=\"mono\">" + v0.toFixed(1) + "%</b> in " + esc(prev.schoolYear) + ": " + f.r1(Math.abs(v1 - v0)) + " percentage points " + (v1 > v0 ? "higher" : v1 < v0 ? "lower" : "apart") + "." : ". This is its first year, so there is no change to read yet.") + "</p><p>" + esc(st.changeNote || "") + "</p></div></div>";
    s += '<p class="because"><b>Read each card on its own.</b> The two changes cover different years, different grades and different scales, so they are not evidence that the tests agree or disagree.</p>';
    var head = [{ t: "Test" }, { t: "What is reported" }, { t: "Year" }, { t: "Result", n: 1 }], rows = [];
    q.trendYears(ck).filter(function (y) { return +y >= +PRE && q.isP(q.pair(ck, "ST", "mn", y)); }).forEach(function (y) { var p = q.pair(ck, "ST", "mn", y); rows.push(["NAEP", "Average score, " + lc(ck) + ", a sample of students", y, f.r0(p[0]) + " (" + f.moe(p[1]) + ")"]); });
    sw.forEach(function (r) { rows.push([T_, esc(st.metric) + ", " + esc(sub.label || ""), esc(r.schoolYear), r[sub.key].toFixed(1) + "%"]); });
    s += h.table("compare", "Every result on the calendar above. NAEP rows and " + T_ + " rows are on different scales and are listed together only for reference.", head, rows);
    s += h.notes([
      "<b>Whether " + T_ + " is harder or easier than NAEP.</b> " + esc(C.mapping.unmapped.note),
      "<b>Anything across the change of tests.</b> " + esc(st.flags.notComparable || ""),
      "<b>A grade-by-grade match.</b> " + esc(st.flags.combined || ""),
      "<b>How " + T_ + " compares with other states’ tests.</b> Every state test has its own scale. NAEP is the common yardstick across states."
    ], "On " + (cur.name || "the state test") + ", " + v1.toFixed(1) + "% of students" + (cur.grades ? " in " + cur.grades.toLowerCase() : "") + " were at or above proficient in " + (sub.label || "") + " in " + last.schoolYear + (prev ? ", compared with " + v0.toFixed(1) + "% the year before" : "") + ". NAEP’s next reading of " + S.name + " comes with the " + (nx.label || "next results") + ".",
      ["Setting a " + T_ + " percentage beside a NAEP percentage. They are on different scales and are not comparable.",
        (old.name ? "A trend line that runs from " + esc(old.name) + " into " + T_ + "." : "A trend line that crosses a change of test."),
        "Ranking " + T_ + " results against another state’s test results."]);
    s += h.usefor("explaining why the two tests are reported separately, before someone lines them up for you.", "predicting NAEP from " + T_ + ", or the reverse.");
    s += '<p class="because">Where the state’s proficiency bar sits against NAEP’s is a separate question. <a href="legislators.html#bar">See the proficiency bar</a>.</p>';
    s += h.srcs(["mast2026", "mast2025", "naep", "schedule"]);
    el.innerHTML = s;
  };

  V.bar = function (el) {
    var ck = NX.state.cell, M = C.mapping, yr = M.latest, m = M.years[yr].cells[ck], cuts = C.naep.cuts[ck], cur = curTest(), old = oldTest(), un = M.unmapped;
    var T_ = esc(cur.short || cur.name || "the current test"), O_ = esc(old.name || "the earlier test");
    var yrsM = Object.keys(M.years).sort(), prevY = yrsM[yrsM.indexOf(yr) - 1], pm = prevY ? M.years[prevY].cells[ck] : null;
    var s = '<p class="answer"><strong>For ' + T_ + ", that is not known yet.</strong> The bridge this site uses between a state’s standard and the NAEP scale is NCES’s state mapping study, and it has not mapped " + T_ + ". Its newest edition (" + yr + ") rests on results from " + ST + "’s earlier test, " + O_ + ".</p>";
    s += '<p class="because">The mapping places a standard on the NAEP scale. It does not convert scores, and it says nothing about how students did on ' + T_ + ".</p>";
    s += h.brk("Earlier test, closed: " + O_ + (old.span ? ", " + esc(old.span) : ""));
    s += '<div class="closed">' + h.cellSeg();
    var levelTxt = m.level === "Proficient" ? "in the <strong>NAEP Proficient range</strong> (NAEP Proficient starts at " + cuts[1] + ")" : m.level === "Basic" ? "in the <strong>NAEP Basic range</strong> (NAEP Basic starts at " + cuts[0] + " and NAEP Proficient at " + cuts[1] + ")" : m.level === "Advanced" ? "in the <strong>NAEP Advanced range</strong>" : "<strong>below NAEP Basic</strong> (which starts at " + cuts[0] + ")";
    s += '<p class="because"><b>Where NCES placed the ' + O_ + " standard.</b> For " + lc(ck) + ", at a NAEP score of <strong>" + m.eq + "</strong> in " + yr + ", which NCES places " + levelTxt + "." + (m.covPop != null ? " That year’s mapping rests on schools with about " + f.pc(m.covPop) + " of students." : "") + "</p>";
    var w = Math.max(300, u.width(el) - 34);
    s += h.figure(CELL[ck].label + ": where NCES placed the " + O_ + " proficiency standard on the NAEP scale", ch.ruler(w, ck),
      "Each diamond is NCES’s estimate of the NAEP score that matches the " + O_ + " proficiency standard that year. The line through it is plus or minus two standard errors. Dashed lines mark the NAEP achievement-level cut scores.",
      '<div class="legend"><span><i class="dia"></i>' + O_ + ' proficiency standard</span><span><i class="dot"></i>' + ST + ' average on NAEP</span><span><i class="ring" style="border-color:#6B7487"></i>Nation average on NAEP</span></div>');
    if (pm && pm.level && m.level && pm.level !== m.level && Math.abs(pm.eq - m.eq) <= 2)
      s += '<p class="because"><b>A caution on the label.</b> NCES’s label for this standard moved from ' + pm.level + " (" + prevY + ") to " + m.level + " (" + yr + ") while its estimate " + (pm.eq === m.eq ? "stayed at " + m.eq : "went from " + pm.eq + " to " + m.eq) + ". NCES itself cautions that a change in the mapped level does not always mean the score changed significantly.</p>";
    s += h.table("bar", CELL[ck].label + ": NCES mapping of the " + O_ + " proficiency standard onto the NAEP scale.",
      [{ t: "Year" }, { t: "NAEP equivalent", n: 1 }, { t: "Standard error", n: 1 }, { t: "Relative error", n: 1 }, { t: "NCES level range" }, { t: "Students covered", n: 1 }, { t: "State test" }],
      yrsM.map(function (y) {
        var x = M.years[y].cells[ck];
        return [y, String(x.eq), x.se.toFixed(1), x.re.toFixed(1), x.level || "–", x.covPop != null ? x.covPop.toFixed(1) + "%" : "–", esc(M.years[y].program)];
      }));
    s += "</div>";
    var byLevel = {};
    CELLS.forEach(function (k) { var x = M.years[yr].cells[k]; if (x && x.level) (byLevel[x.level] = byLevel[x.level] || []).push(k); });
    var sayParts = Object.keys(byLevel).map(function (lv) { return "in the NAEP " + lv + " range for " + names(byLevel[lv]); });
    s += h.notes([
      "<b>Anything about " + T_ + ".</b> " + esc(un.note),
      "<b>How students did.</b> The mapping places a standard on the NAEP scale. It does not turn state test results into NAEP results.",
      "<b>Whether the bar is right.</b> Where a state sets proficient is a policy choice.",
      "<b>All of " + ST + " in " + yr + ".</b> " + esc(M.coverageNote || "")
    ], "NCES has not yet placed " + (cur.name || "the current test") + "’s proficiency standard on the NAEP scale. For the earlier test, " + (old.name || "") + ", NCES placed the standards " + clauses(sayParts) + " in " + yr + ".",
      ["Reading the mapping as a verdict on " + T_ + ". The mapping is older than the test.",
        "Subtracting a state test percentage from a NAEP percentage. The tests, the grades and the standards all differ."]);
    s += h.usefor("answering how demanding the earlier standard was, in NCES’s own terms.", "any statement about " + T_ + ", or turning state test scores into NAEP scores.");
    s += h.srcs(["map2024", "map2022", "map2019", "cuts", "opi2024"]);
    el.innerHTML = s;
  };

  V.attention = function (el, o) {
    var since = NX.state.since, P = ["p10", "p25", "p50", "p75", "p90"], PL = ["10th", "25th", "50th", "75th", "90th"];
    var cnt = P.map(function (p) { var t = tally(function (k) { return q.vsYear(k, since, p); }); return { L: t.L.length, H: t.H.length, t: t }; });
    var bottom = cnt[0].L + cnt[1].L, top = cnt[3].L + cnt[4].L, totL = cnt.reduce(function (s, c) { return s + c.L; }, 0), totH = cnt.reduce(function (s, c) { return s + c.H; }, 0);
    var lead = totL === 0 ? (totH ? "Nothing fell significantly since " + since + "." : "No part of the score range changed significantly since " + since + ".") :
      bottom > top ? "Lower-scoring students lost the most ground since " + since + "." : bottom < top ? "Higher-scoring students lost the most ground since " + since + "." : "Declines since " + since + " were spread across the score range.";
    var flags = groupFlags(since), gp = gaps(since).filter(function (g) { return g.ccode && g.ccode !== "E"; });
    var s = '<div class="controls"><span class="lab">Compare ' + L + " with</span>" + h.seg("since", [[PRE, PRE], [PRIOR, PRIOR]], since, "Comparison year") + "</div>";
    s += '<p class="answer"><strong>' + lead + "</strong> " +
      (totL ? "Scores at the 25th percentile were lower in " + nOf(cnt[1].L) + " grade and subject combinations, and scores at the 90th percentile were lower in " + (cnt[4].L ? nOf(cnt[4].L) : "none") + "." : "") +
      (totH ? " Scores rose at " + f.list(P.map(function (p, i) { return cnt[i].H ? "the " + PL[i] + " percentile in " + names(cnt[i].t.H) : null; }).filter(Boolean)) + "." : "") + "</p>";
    s += '<p class="because">' + (flags.length ? "NCES’s tests flag " + flags.length + " results for student groups: lower than " + since + ", or below the same group nationally. The largest are listed under the chart. " : "No student group is flagged by NCES’s tests for this comparison. ") +
      (gp.length ? "Among gaps between groups, " + f.words(gp.length) + " changed significantly: " + f.list(gp.map(function (g) { return "the " + lc(g.ck) + " gap between " + low(g.an) + " and " + low(g.bn) + " (" + f.r0(Math.abs(g.gap)) + " points now, " + f.r0(Math.abs(g.then)) + " in " + since + ")"; })) + "." : "No gap between student groups changed significantly since " + since + ".") + "</p>";
    var w = u.width(el);
    s += h.figure("Change in score since " + since + ", by percentile", ch.pctl(w, since),
      "The 10th percentile is the score that 10% of students score below, so the left of each panel is lower-scoring students and the right is higher-scoring students. Lines are approximate 95% intervals.",
      '<div class="legend"><span><i class="dot" style="background:#16213A"></i>NCES finds a significant change</span><span><i class="ring"></i>No significant change</span></div>');
    s += h.table("attention-p", "Change in " + ST + "’s score since " + since + " at each percentile.",
      [{ t: "Grade and subject" }].concat(PL.map(function (p) { return { t: p + " percentile" }; })),
      CELLS.map(function (k) { return [CELL[k].label].concat(P.map(function (p) { var c = q.vsYear(k, since, p); return c ? chip(c.code, SHORT[c.code]) + " " + dpts(c.d) : "–"; })); }));
    if (flags.length) {
      var frow = function (fl) {
        return [esc(nice(fl.label)), CELL[fl.ck].label, f.r0(fl.mn[0]) + " (" + f.moe(fl.mn[1]) + ")", q.isP(fl.rp) ? f.pc(fl.rp[0]) : "–", fl.sig.map(function (x) { return chip(x.code, x.text, "wrapok"); }).join(" ")];
      }, fhead = [{ t: "Student group" }, { t: "Grade and subject" }, { t: L + " average", n: 1 }, { t: "Share of students", n: 1 }, { t: "What the tests show" }], top = flags.slice(0, 6);
      s += '<div class="scroll"><table class="data"><caption>The ' + (flags.length > 6 ? "six largest flagged results" : "flagged results") + " for student groups. Groups too small for NAEP to report cannot appear here.</caption><thead><tr>" + fhead.map(function (x) { return '<th scope="col"' + (x.n ? ' class="n"' : "") + ">" + x.t + "</th>"; }).join("") + "</tr></thead><tbody>" +
        top.map(function (fl) { var r = frow(fl); return '<tr><th scope="row">' + r[0] + "</th><td>" + r[1] + '</td><td class="n">' + r[2] + '</td><td class="n">' + r[3] + "</td><td>" + r[4] + "</td></tr>"; }).join("") + "</tbody></table></div>";
      if (flags.length > 6) s += h.table("attention-g", "Every student group result flagged by NCES’s tests for this comparison, largest first.", fhead, flags.map(frow), "Show all " + flags.length + " flagged results");
    }
    s += h.notes([
      "<b>Which schools or districts these students are in.</b> NAEP reports " + ST + " as a whole.",
      "<b>Anything about small groups.</b> A wide margin of error means a large drop can still fail the test, and a group NAEP cannot report at all is invisible here.",
      "<b>Why a group moved.</b> A flag says where to look, not what happened."
    ], lead.replace(/\.$/, "") + (totL ? ": scores at the 25th percentile were lower than in " + since + " in " + nOf(cnt[1].L) + " tested grade and subject combinations" : "") + ".",
      ["Naming a group as “failing”. The flag is a statistical signal about a statewide sample.",
        "Treating an unflagged group as fine. Not significant is not the same as no change."]);
    s += h.usefor("deciding where to look first in the state’s own data, which covers every student.", "allocating resources on NAEP alone.");
    s += h.srcs(["naep"]);
    el.innerHTML = s;
  };

  V.initiatives = function (el, o) {
    var items = initiatives(), g = NX.state.grade, aud = o.aud || "leaders";
    if (!items.length) { el.innerHTML = '<p class="answer">No laws or programs are listed for ' + ST + ' yet. They are added in the state configuration file.</p>'; return; }
    var by = { part: [], no: [], cant: [] };
    items.forEach(function (it) { it.v = verdictFor(it.exp[g]); by[it.v.k].push(it); });
    var parts = [];
    if (by.cant.length) parts.push("<strong>" + f.words(by.cant.length) + " cannot be judged yet</strong>, because no grade " + g + " student NAEP has tested could have been reached");
    if (by.no.length) parts.push("<strong>" + f.words(by.no.length) + (by.no.length === 1 ? " is" : " are") + " too early to judge</strong>, because tested students met only part of the program");
    if (by.part.length) parts.push("<strong>" + f.words(by.part.length) + " can be examined, with limits</strong>");
    var s = '<div class="controls"><span class="lab">NAEP grade</span>' + h.seg("grade", [["4", "Grade 4"], ["8", "Grade 8"]], g, "NAEP grade") + "</div>";
    s += '<p class="answer">' + (aud === "press" ? "NAEP cannot assign credit or blame. " : "") + "Of the " + f.words(items.length) + " " + (items.length === 1 ? "program" : "programs") + " listed here, " + clauses(parts) + ".</p>";
    s += '<p class="because">A program can show up on NAEP only after the children it reached are old enough to be tested. The chart places each program against the NAEP calendar. The dates are arithmetic from when a program started and which grades it serves, not a finding about whether it worked.</p>';
    var w = u.width(el);
    s += h.figure("When each program can first show up in NAEP grade " + g + " results", ch.exposure(w, items, +g),
      "Bars start in the fall a program reached schools. NAEP is given early in the calendar year.",
      '<div class="legend"><span><i class="ring"></i>First tested class with some exposure</span><span><i class="dot" style="background:#16213A"></i>First tested class with full exposure</span></div>');
    s += '<ul class="tl-verdict">' + items.map(function (it) {
      var e = it.exp[g], src = C.sources[it.src];
      return "<li><div><h3>" + esc(it.name) + ' <span class="cite">' + esc(it.cite) + "</span></h3></div>" +
        '<span class="vd"><span class="verdict ' + it.v.k + '">' + it.v.label + "</span></span>" +
        "<p>" + esc(it.reach) + (it.firstFallAssumed ? ' <span class="flag-assumed">start year assumed: fall ' + it.firstFall + "</span>" : "") + "</p>" +
        "<p><b>On NAEP grade " + g + ":</b> " + (e.partial ? "some exposure first in NAEP " + e.partial + whenResults(e.partial) : "no exposure within the scheduled assessments") + "; " + (e.full ? "full exposure first in NAEP " + e.full + whenResults(e.full) : "full exposure after the last scheduled assessment (" + C.naep.schedule[C.naep.schedule.length - 1] + ")") + ". It targets " + esc(it.subject) + ", so " + esc(it.subject) + " is the result to watch.</p>" +
        "<p>" + esc(it.share) + (it.confound ? " " + esc(it.confound) : "") + (src ? ' <a href="' + esc(src.url) + '" rel="noopener">Source</a>' : "") + "</p></li>";
    }).join("") + "</ul>";
    var nxt = items.filter(function (it) { return it.v.k !== "part"; })[0] || items[0], ne = nxt.exp[g];
    s += h.notes([
      "<b>Whether a program worked.</b> NAEP does not follow students over time and does not record who took part in a program.",
      "<b>The effect on the children who took part.</b> When only some students are served, a statewide average moves very little even if the program works.",
      "<b>Exact timing where a start year is marked assumed.</b> Every date after it moves with it."
    ], "The first NAEP results that could include students reached by " + nxt.name.toLowerCase() + " are from " + (ne.partial || "a later assessment") + ". A full test comes with NAEP " + (ne.full || "after " + C.naep.schedule[C.naep.schedule.length - 1]) + ".",
      ["Crediting or blaming a program for a NAEP change before any exposed class has been tested.",
        "Reading a statewide average as a program evaluation."]);
    s += h.usefor(aud === "legislators" ? "knowing when a fair first look is possible, and asking now for the evidence that can answer sooner: who took part, and how those children did on the state’s own measures." : "deciding when to look, and what to collect before then: participation counts, screening results and the state’s own results for the children served.", "a verdict on any program.");
    s += h.srcs(["schedule"].concat(items.map(function (it) { return it.src; })));
    el.innerHTML = s;
  };
  V.law = V.initiatives;

  V.benchmark = function (el, o) {
    var ck = NX.state.cell, c = q.cell(ck), sjm = c.sj.mn, all = c.all.mn, me = all[S.code], cnt = { H: 0, L: 0, E: 0 };
    Object.keys(all).forEach(function (j) { if (j !== "NP" && j !== S.code && cnt[sjm[j]] !== undefined) cnt[sjm[j]]++; });
    var set = C.peers[0] || { label: "Peers", members: [] }, pg = { H: [], L: [], E: [] };
    set.members.forEach(function (j) { if (all[j] && pg[sjm[j]]) pg[sjm[j]].push(j); });
    var pp = [];
    if (pg.H.length) pp.push("higher than " + f.list(pg.H.map(NX.jname)));
    if (pg.L.length) pp.push("lower than " + f.list(pg.L.map(NX.jname)));
    if (pg.E.length) pp.push("not significantly different from " + f.list(pg.E.map(NX.jname)));
    var s = h.cellSeg();
    s += '<p class="answer">In ' + lc(ck) + ", " + ST + " scored <strong>higher than " + cnt.H + "</strong> states and jurisdictions, <strong>lower than " + cnt.L + "</strong>, and <strong>not significantly different from " + cnt.E + "</strong>. Among its neighbors, it scored " + clauses(pp) + ".</p>";
    var w = u.width(el);
    s += h.figure(CELL[ck].label + ", " + L + ": every state, grouped by NCES’s test against " + ST, ch.lanes(w, ck),
      "One dot per state, the District of Columbia and Department of Defense schools, placed by average score. Which lane a state falls in comes from NCES’s significance test, which accounts for each state’s margin of error and for making many comparisons at once.",
      '<div class="legend"><span><i class="dot"></i>' + ST + '</span><span><i class="dot" style="background:#16213A"></i>' + esc(set.label) + '</span><span><i class="dot" style="background:#C5CBD8"></i>Other states</span><span><i class="dash"></i>Nation</span></div>');
    var rows = Object.keys(all).filter(function (j) { return j !== "NP"; }).sort(function (a, b) { return all[b][0] - all[a][0]; });
    s += h.table("benchmark", CELL[ck].label + ", " + L + ": average score by state, highest first. The last column is NCES’s test of " + ST + " against that state.",
      [{ t: "State or jurisdiction" }, { t: "Average", n: 1 }, { t: "Margin of error", n: 1 }, { t: ST + " compared with it" }],
      rows.map(function (j) { return [esc(NX.jname(j)), f.r0(all[j][0]), f.moe(all[j][1]), j === S.code ? "–" : chip(sjm[j], SHORT[sjm[j]])]; }));
    var vn = q.vsNation(ck), v9 = q.vsYear(ck, PRE), yrs = q.trendYears(ck), peak = null;
    yrs.forEach(function (y) { var p = q.pair(ck, "ST", "mn", y); if (!peak || p[0] > peak.v) peak = { y: y, v: p[0] }; });
    var need = 1.96 * Math.SQRT2 * me[1], pk = peak.y === L ? null : q.sigYear(ck, "ST", "mn", peak.y);
    s += '<div class="cards3">' +
      '<div class="mini"><h3>Target framing 1: the nation</h3><p>' + ST + " is now " + verb(vn.code, "the nation") + (vn.code === "E" ? "" : ", by about " + f.pts(vn.d)) + ".</p><p>A standing target says where " + ST + " sits. It can be met while " + ST + "’s own scores fall, if the nation falls faster.</p></div>" +
      '<div class="mini"><h3>Target framing 2: ' + ST + "’s own past</h3><p>The " + PRE + " score was " + f.r0(v9.b[0]) + ", and " + L + " is " + (v9.code === "E" ? "not significantly different from it" : verb(v9.code, "it") + " by about " + f.pts(v9.d)) + "." + (pk ? " The highest score on this trend line was " + f.r0(peak.v) + " in " + peak.y + ", and " + L + " is " + verb(pk[0], "it") + (pk[0] === "E" ? "" : " by about " + f.pts(pk[1])) + "." : " " + L + " is the highest score on this trend line.") + "</p><p>A trend target says which way " + ST + " is moving. It says nothing about anyone else.</p></div>" +
      '<div class="mini"><h3>Target framing 3: ' + esc(set.label.toLowerCase()) + "</h3><p>" + set.members.filter(function (j) { return all[j]; }).map(function (j) { return esc(NX.jname(j)) + " " + f.r0(all[j][0]); }).join(", ") + ". " + ST + ": " + f.r0(me[0]) + ".</p><p>A peer target is only as good as the choice of peers. These are neighbors by geography, nothing more.</p></div></div>";
    s += '<p class="because"><b>Size matters for any target.</b> With margins of error like ' + L + "’s, NAEP needs a change of roughly " + Math.floor(need) + " to " + (Math.floor(need) + 1) + " points in " + lc(ck) + " before it can call the change significant. A smaller target could be met without NAEP being able to confirm it. This is a rule of thumb from the standard errors. NCES’s own test decides.</p>";
    s += h.notes([
      "<b>A rank.</b> " + ST + " cannot be told apart from " + cnt.E + " states, so any single rank number overstates what is known.",
      "<b>Which states are fair comparisons.</b> States differ in who their students are. NAEP does not adjust for that.",
      "<b>What a realistic gain is.</b> NAEP shows what has happened, not what is achievable."
    ], ST + "’s " + lc(ck) + " score was higher than " + cnt.H + " states and jurisdictions, lower than " + cnt.L + ", and not significantly different from " + cnt.E + ".",
      ["Any single rank number. States next to each other in a ranking are usually within the margin of error.",
        "A one-cycle target smaller than NAEP can detect."]);
    s += h.usefor("choosing which comparison a target should be written against, and how large it must be to be confirmable.", "setting the number itself.");
    s += h.srcs(["naep"]);
    el.innerHTML = s;
  };

  /* ================================================================== CLAIMS */

  var VLAB = { yes: "Supported", part: "Partly supported", no: "Not supported", cant: "NAEP cannot say", nc: "Not comparable" };
  var CHECK = {
    aboveNationAll: function () {
      var t = T.nation();
      if (t.H.length === N) return { v: "yes", why: ST + " scored higher than the nation in all " + f.words(N) + ".", say: ST + " scored higher than the nation in all " + f.words(N) + " grade and subject combinations in " + L + "." };
      var soft = t.E.map(function (k) { return lc(k) + " (" + dpts(t.c[k].d) + ")"; });
      return { v: t.H.length ? "part" : "no",
        why: (t.H.length ? "Higher than the nation in " + names(t.H) + ". " : "") + (t.E.length ? "In " + f.list(soft) + " the difference is within sampling error, so NCES reports it as not significantly different. " : "") + (t.L.length ? "Lower than the nation in " + names(t.L) + "." : ""),
        say: ST + " scored higher than the nation in " + nOf(t.H.length) + " NAEP grade and subject combinations in " + L + "." };
    },
    recovered: function (c) {
      var t = tally(function (k) { return q.vsYear(k, c.year); });
      if (!t.L.length) return { v: "part", why: "No " + L + " score is significantly lower than " + c.year + ". That is not the same as proof of full recovery, because a real difference can be too small for NAEP to detect.", say: ST + "’s " + L + " scores were not significantly different from " + c.year + "." };
      return { v: t.L.length > t.E.length + t.H.length ? "no" : "part",
        why: "Still lower than " + c.year + " in " + names(t.L) + "." + (t.E.length ? " Not significantly different from " + c.year + " in " + names(t.E) + "." : "") + (t.H.length ? " Higher in " + names(t.H) + "." : ""),
        say: ST + "’s " + L + " scores remain lower than in " + c.year + " in " + names(t.L) + "." };
    },
    fellSince: function (c) {
      var t = tally(function (k) { return q.vsYear(k, c.year); });
      if (t.L.length === N) return { v: "yes", why: "Lower than " + c.year + " in all " + f.words(N) + ".", say: ST + "’s scores were lower in " + L + " than in " + c.year + " in all " + f.words(N) + "." };
      if (!t.L.length) return { v: "no", why: "No " + L + " score is significantly different from " + c.year + (t.H.length ? ", except " + names(t.H) + ", which " + (t.H.length === 1 ? "is" : "are") + " higher" : "") + ". Small differences in the published averages are within the margin of error.", say: ST + "’s " + L + " scores were not significantly different from " + c.year + (t.H.length ? " in " + names(t.E) : " in any of the " + f.words(N) + " grade and subject combinations") + "." };
      return { v: "part", why: "Lower than " + c.year + " in " + names(t.L) + " only.", say: ST + "’s scores were lower than in " + c.year + " in " + names(t.L) + "." };
    },
    changeVsNation: function (c) {
      var cv = q.cell(c.cell).cvn[c.year]; if (!cv) return null;
      var txt = ST + ": " + dpts(cv[0]) + " since " + c.year + ". Nation: " + dpts(cv[1]) + ". ";
      if (cv[3] === "H" && cv[0] < 0 && cv[1] < 0) return { v: "yes", why: txt + "NCES finds the two changes significantly different.", say: "Since " + c.year + ", " + ST + "’s " + lc(c.cell) + " score fell by less than the nation’s." };
      if (cv[3] === "E") return { v: "no", why: txt + "NCES does not find the two changes significantly different.", say: "Since " + c.year + ", the change in " + ST + "’s " + lc(c.cell) + " score was not significantly different from the nation’s." };
      return { v: "no", why: txt + "The two changes differ significantly, but not in the direction claimed.", say: "Since " + c.year + ", " + ST + "’s " + lc(c.cell) + " score changed by " + dpts(cv[0]) + " and the nation’s by " + dpts(cv[1]) + "." };
    },
    initiative: function (c) {
      var it = initiatives().filter(function (i) { return i.id === c.initiative; })[0]; if (!it) return null;
      var e = it.exp[4], v = verdictFor(e);
      if (v.k === "cant") return { v: "cant", why: "The program reached schools in fall " + it.firstFall + ". No student NAEP has tested so far could have been reached. The first who could are in NAEP " + e.partial + whenResults(e.partial) + ", and only for part of the program.", say: "It is too early for NAEP to show anything about the program. The first results that could are from " + e.partial + "." };
      if (v.k === "no") return { v: "cant", why: "Students tested so far met only part of the program. The first fully exposed grade 4 class is tested in NAEP " + e.full + ".", say: "NAEP cannot yet give a fair reading of the program." };
      return { v: "cant", why: "One or more exposed classes have been tested, but NAEP does not record who took part and cannot separate the program from everything else that happened to those students.", say: "NAEP alone cannot show whether the program raised scores." };
    },
    gapChange: function (c) {
      var arr = gaps(c.year).filter(function (g) { return g.v === c.variable && ((g.a === c.a && g.b === c.b) || (g.a === c.b && g.b === c.a)); });
      if (!arr.length) return { v: "cant", why: "NAEP does not report enough students in one of these groups to measure the gap.", say: "NAEP cannot measure this gap for " + ST + "." };
      var abs = arr.map(function (g) { return Math.abs(g.gap); }), ch_ = arr.filter(function (g) { return g.ccode && g.ccode !== "E"; });
      var rng = f.r0(Math.min.apply(null, abs)) + " to " + f.r0(Math.max.apply(null, abs)) + " points";
      if (!ch_.length) return { v: "no", why: "The gap was " + rng + " across the " + f.words(arr.length) + " grade and subject combinations in " + L + ". NCES does not find that it changed significantly since " + c.year + " in any of them, in either direction.", say: "The gap was " + rng + " in " + L + " and has not changed significantly since " + c.year + "." };
      var nar = ch_.filter(function (g) { return Math.abs(g.gap) < Math.abs(g.then); });
      return { v: nar.length === arr.length ? "yes" : nar.length ? "part" : "no", why: "The gap changed significantly in " + names(ch_.map(function (g) { return g.ck; })) + ": " + (nar.length ? "narrower in " + names(nar.map(function (g) { return g.ck; })) : "wider, not narrower") + ".", say: "The gap was " + rng + " in " + L + "." };
    },
    gradeLevel: function () {
      var k = CELLS.indexOf("G4R") >= 0 ? "G4R" : CELLS[0], ap = q.pair(k, "ST", "ap", L);
      return { v: "cant", why: "NAEP has no grade-level measure. Its achievement levels are set by the National Assessment Governing Board, and NCES states that NAEP Proficient “does not signify meeting grade level expectations”. Grade-level expectations are set through the state’s own test.", say: f.pc(ap[0]) + " of " + ST + "’s grade " + CELL[k].grade + " students scored at or above NAEP Proficient in " + CELL[k].subject + " in " + L + "." };
    },
    district: function () {
      return { v: "cant", why: esc(C.naep.districtResults.note), say: "NAEP reports " + ST + " as a whole. District and school results come from the state’s own test, " + esc(C.mapping.unmapped.program) + "." };
    },
    /* Two tests, two scales: a sentence that sets their results side by side is not comparable. */
    crossScale: function () {
      var t = curTest(), T_ = esc(t.name || "the state test");
      return { v: "nc", why: "A " + T_ + " percentage and a NAEP percentage come from different tests, with different scales, grades and standards. A score means something only on its own scale. " + esc(C.mapping.unmapped.note), say: T_ + " and NAEP set proficient differently, so their percentages are not comparable. NCES has not yet placed " + T_ + "’s standard on the NAEP scale." };
    },
    /* A change of test, scale or cut score is a break. No sentence crosses it. */
    acrossBreak: function () {
      var st = C.stateTest, t = curTest(), T_ = esc(t.name || "the state test"), reg = (st.regimes || [])[0] || {}, sw = (st.statewide || []).filter(function (r) { return r.prog === st.current; });
      return { v: "nc", why: esc(st.flags.notComparable || "") + " A change of test is a break, and no line or sentence crosses it.", say: T_ + " results start a new baseline in " + esc(reg.schoolYear || "its first year") + "." + (sw.length > 1 ? " The first change that can be read is " + esc(sw[0].schoolYear) + " to " + esc(sw[1].schoolYear) + ", on " + T_ + " alone." : "") };
    }
  };
  NX.CHECK = CHECK; NX.VLAB = VLAB;

  V.claims = function (el, o) {
    var st = C.statements || [], done = [];
    st.forEach(function (c) { var fn = CHECK[c.check], r = fn ? fn(c) : null; if (r) done.push({ c: c, r: r }); });
    var cnt = { yes: 0, part: 0, no: 0, cant: 0, nc: 0 }; done.forEach(function (d) { cnt[d.r.v]++; });
    var bits = [];
    ["yes", "part", "no", "cant", "nc"].forEach(function (k) { if (cnt[k]) bits.push(f.words(cnt[k]) + " " + (k === "cant" ? (cnt[k] === 1 ? "is a question NAEP cannot answer" : "are questions NAEP cannot answer") : k === "nc" ? (cnt[k] === 1 ? "sets results from two different tests side by side" : "set results from two different tests side by side") : (cnt[k] === 1 ? "is " : "are ") + VLAB[k].toLowerCase())); });
    var s = '<p class="answer">Of ' + f.words(done.length) + " claims you may hear about " + ST + "’s results, " + clauses(bits) + ".</p>";
    s += '<p class="because">Each verdict is worked out from the data on this site by a fixed rule, and each comes with a sentence that is safe to say instead.</p><div>';
    done.forEach(function (d) {
      s += '<div class="claim"><p class="c">“' + esc(f.fill(d.c.claim)) + '”</p><span class="vd"><span class="verdict ' + d.r.v + '">' + VLAB[d.r.v] + "</span></span>" +
        '<p class="why">' + d.r.why + '</p><p class="instead"><b>Safe to say:</b> ' + d.r.say + "</p></div>";
    });
    s += "</div>";
    s += h.notes([
      "<b>Whether a claim is fair in context.</b> A supported claim can still mislead by what it leaves out.",
      "<b>Anything about causes.</b> No claim that a law, a budget or a leader moved the scores can be supported by NAEP alone."
    ], null);
    s += h.usefor("checking a sentence before it goes into a speech, a hearing or a release.", "settling an argument about why scores moved.");
    s += h.srcs(["naep", "cuts", "schedule"]);
    el.innerHTML = s;
  };
})();
