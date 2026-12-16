/* NAEP state microsite: views, part 2.
 * Press, public, districts, researchers and the methods page.
 * Same order in every view: answer, one chart or table, limits, safe wording, sources.
 */
(function () {
  "use strict";
  var NX = window.NX; if (!NX || !NX.s) return;
  var q = NX.q, f = NX.f, h = NX.h, ch = NX.charts, u = NX.u, chip = NX.chip, verb = NX.verb, sx = NX.s, F = NX.facts;
  var CELLS = NX.CELLS, CELL = NX.CELL, D = NX.D, C = NX.C, S = C.state, V = NX.views, esc = f.esc;
  var L = q.latest(CELLS[0]), PRIOR = D.cells[CELLS[0]].prior, PRE = D.cells[CELLS[0]].pre, N = CELLS.length, ST = esc(S.name);
  var T = sx.T, lc = sx.lc, names = sx.names, nOf = sx.nOf, phrase = sx.phrase, clauses = sx.clauses, dpts = sx.dpts, SHORT = sx.SHORT, nice = sx.nice, low = sx.low;
  var MAST = C.mapping.unmapped.program, stp = C.stateTest.programs, own = stp.mast || {};
  function plain(html) { return html.replace(/<\/?strong>/g, ""); }
  function baseBySubject() {
    var m = {}; CELLS.forEach(function (k) { m[CELL[k].subject] = q.baseYear(k); });
    return Object.keys(m).map(function (sj) { return m[sj] + " in " + sj; }).join(", ");
  }
  function stateTestCards() {
    var st = C.stateTest, sw = (st.statewide || []).filter(function (r) { return r.prog === st.current; }); if (!sw.length) return "";
    var subs = Object.keys(st.subjects || {}).map(function (k) { return st.subjects[k]; });
    return '<div class="cards2">' + sw.slice().reverse().map(function (r, i) {
      var prev = sw[sw.length - 2 - i];
      return '<div class="mini"><h3>' + esc(stp[r.prog].name) + ", " + esc(r.schoolYear) + "</h3><p>" + subs.filter(function (x) { return r[x.key] != null; }).map(function (x, n) {
        return esc(f.cap(x.label)) + ': <b class="mono">' + r[x.key].toFixed(1) + "%</b>" + (n ? "" : " at or above proficient") + (prev && prev[x.key] != null ? " (" + prev[x.key].toFixed(1) + "% the year before)" : "") + ".";
      }).join("<br>") + "</p><p>" + (prev ? "" : "First year of " + esc(stp[r.prog].name) + ". Nothing earlier is comparable. ") + esc(st.metric) + '. <a href="' + esc(C.sources[r.src].url) + '" rel="noopener">Source</a></p></div>';
    }).join("") + "</div>";
  }

  /* ==================================================================== PRESS */

  V.frames = function (el) {
    var tn = T.nation(), tp = T.prior(), t9 = T.pre(), tb = T.base(), lg = F.largestGap("SDRACE", PRE), sup = F.suppressed();
    var standing = tn.H.length ? ST + " outscored the nation in " + nOf(tn.H.length) + " tested grade and subject combinations" + (tn.L.length ? " and trailed it in " + names(tn.L) : "") :
      tn.L.length ? ST + " scored below the nation in " + nOf(tn.L.length) + " tested grade and subject combinations" : ST + "’s scores were not significantly different from the nation’s";
    var traj = (tp.E.length === N ? ST + "’s scores did not change significantly from " + PRIOR : "Since " + PRIOR + ", " + ST + " was " + plain(phrase(tp))) +
      (t9.L.length ? ", and " + nOf(t9.L.length) + (t9.L.length === 1 ? " remains" : " remain") + " lower than in " + PRE : t9.H.length ? ", and " + nOf(t9.H.length) + " are higher than in " + PRE : ", and none differs significantly from " + PRE);
    var arc = "Compared with the first comparable year (" + baseBySubject() + "), " + ST + " is " + plain(phrase(tb));
    var eq = lg ? nice(lg.lo) + " scored " + f.r0(lg.min) + " to " + f.r0(lg.max) + " points below " + low(lg.hi) + (lg.changed.length ? "" : ", with no significant change since " + PRE) : "NAEP reports too few student groups in " + ST + " to describe gaps";
    var allSup = sup.filter(function (x) { return x.cells.length === N; }).map(function (x) { return low(x.label); });
    var minBase = Math.min.apply(null, CELLS.map(function (k) { return +q.baseYear(k); }));
    var cards = [
      ["Standing", standing, "Higher in " + (tn.H.length ? names(tn.H) : "none") + "." + (tn.E.length ? " Not significantly different in " + names(tn.E) + "." : "") + (tn.L.length ? " Lower in " + names(tn.L) + "." : ""), "Direction. A state can stay above the nation while its own scores fall."],
      ["Trajectory", traj, "Against " + PRE + ": " + (t9.L.length ? "lower in " + names(t9.L) + "." : "") + (t9.E.length ? " Not significantly different in " + names(t9.E) + "." : "") + (t9.H.length ? " Higher in " + names(t9.H) + "." : ""), "Standing. The nation’s scores moved over the same years, so a change here says nothing by itself about how " + ST + " compares."],
      ["Long arc", arc, "", "Who is tested. Today’s students are a different population from those tested in " + minBase + ", and NAEP does not adjust for that."],
      ["Equity", eq, lg ? "The gap is significant in " + nOf(lg.n) + " grade and subject combinations." : "", "Groups NAEP cannot report." + (allSup.length ? " Results for " + f.list(allSup) + " are not published for " + ST + " in any grade or subject, because too few were sampled." : "")]
    ];
    var s = '<p class="answer">There are <strong>four true headlines</strong> in these results, and each one leaves something out. A fair story pairs where ' + ST + " stands with which way it is moving.</p>";
    s += '<div class="cards2">' + cards.map(function (c) {
      return '<div class="mini"><p class="frame-tag">' + c[0] + '</p><p class="headline">' + c[1] + ".</p>" + (c[2] ? "<p>" + c[2] + "</p>" : "") + '<p class="leaves"><b>What it leaves out:</b> ' + c[3] + "</p></div>";
    }).join("") + "</div>";
    s += h.notes([
      "<b>Which frame matters most.</b> That is an editorial judgment. The data supports all four.",
      "<b>Anything below the state.</b> None of these describes a district or a school."
    ], plain(standing) + ". " + plain(traj) + ".",
      ["A single frame alone. “Above the nation” and “below " + PRE + "” can both be true in the same year.",
        "Superlatives. “Best”, “worst” and ranks need a significance test this site does not make for you."]);
    s += h.usefor("choosing a headline you can defend line by line.", "deciding what the story means.");
    s += h.srcs(["naep"]);
    el.innerHTML = s;
  };

  V.change = function (el) {
    var tp = T.prior(), t9 = T.pre();
    var s = '<p class="answer">Compared with ' + PRIOR + ", " + ST + "’s scores were " + phrase(tp) + ". Compared with " + PRE + ", they were " + phrase(t9) + ".</p>";
    var w = u.width(el);
    s += h.figure("Change in " + ST + "’s average score, in points", ch.forest(w, [
      { title: L + " compared with " + PRIOR, rows: CELLS.map(function (k) { return { label: CELL[k].label, c: q.vsYear(k, PRIOR) }; }) },
      { title: L + " compared with " + PRE, rows: CELLS.map(function (k) { return { label: CELL[k].label, c: q.vsYear(k, PRE) }; }) }
    ], 12), "Each line is an approximate 95% interval around the change. A line that crosses zero usually means NCES’s test finds no significant change. Where the two disagree, this site follows NCES.",
      '<div class="legend"><span><i class="dot" style="background:#16213A"></i>NCES finds a significant change</span><span><i class="ring"></i>No significant change</span></div>');
    s += h.table("change", "Change in " + ST + "’s average score.",
      [{ t: "Grade and subject" }, { t: L, n: 1 }, { t: PRIOR, n: 1 }, { t: "Change since " + PRIOR }, { t: PRE, n: 1 }, { t: "Change since " + PRE }],
      CELLS.map(function (k) { var a = q.vsYear(k, PRIOR), b = q.vsYear(k, PRE); return [CELL[k].label, f.r0(a.a[0]), f.r0(a.b[0]), chip(a.code, SHORT[a.code]) + " " + dpts(a.d), f.r0(b.b[0]), chip(b.code, SHORT[b.code]) + " " + dpts(b.d)]; }));
    s += '<div class="scroll"><table class="data"><caption>Verbs the data has earned.</caption><thead><tr><th scope="col">NCES’s test says</th><th scope="col">You can write</th><th scope="col">Do not write</th></tr></thead><tbody>' +
      '<tr><th scope="row">' + chip("H", "Higher") + "</th><td>rose, increased, was higher than</td><td>surged, soared, unless the size supports it</td></tr>" +
      '<tr><th scope="row">' + chip("L", "Lower") + "</th><td>fell, declined, was lower than</td><td>plummeted, collapsed, unless the size supports it</td></tr>" +
      '<tr><th scope="row">' + chip("E", "Not significantly different") + "</th><td>did not change significantly, was not significantly different from</td><td>flat, unchanged, held steady, stable, stagnant</td></tr></tbody></table></div>";
    s += h.notes([
      "<b>That nothing changed.</b> A result that is not significant means NAEP could not detect a change of this size, not that there was none.",
      "<b>Why.</b> A change in scores is not evidence about any cause."
    ], ST + "’s " + L + " scores were " + plain(phrase(tp, PRIOR)) + ", and " + plain(phrase(t9, PRE)) + ".",
      ["Comparing two published averages by eye. A one or two point difference is usually inside the margin of error.",
        "Leaving out the comparison year. “Scores fell” is true against " + PRE + " and not against " + PRIOR + "."]);
    s += h.usefor("every sentence in a story that says scores went up, went down or did neither.", "explaining the change.");
    s += h.srcs(["naep"]);
    el.innerHTML = s;
  };

  V.proficient = function (el, o) {
    var pub = o.aud === "public";
    var rows = CELLS.map(function (k) {
      var bb = q.num(k, "ST", "bb", L), ap = q.num(k, "ST", "ap", L), ad = q.num(k, "ST", "ad", L);
      return { label: CELL[k].label, v: [bb, 100 - bb - ap, ap - ad, ad], k: k, ap: ap, bb: bb, ad: ad };
    });
    var s = '<p class="answer">' + (pub ? "<strong>It depends on the test.</strong> NAEP Proficient is a national benchmark for solid command of challenging material. It is not the same as being at grade level. " + ST + "’s own test, " + esc(MAST) + ", has its own definition of proficient, set by the state."
      : "<strong>Two different things.</strong> On NAEP, Proficient is one of three achievement levels set by the National Assessment Governing Board, and NCES states that it “does not signify meeting grade level expectations”. On " + esc(MAST) + ", proficient is the state’s own standard for its own content standards. The two percentages are not comparable.") + "</p>";
    var w = u.width(el);
    s += h.figure(ST + ", " + L + ": percent of students at each NAEP achievement level", ch.levels(w, rows),
      "Read “at or above NAEP Proficient” as the two darkest segments together, and “at or above NAEP Basic” as everything except the grey segment.",
      '<div class="legend">' + ch.levelNames.map(function (n, i) { return '<span><i class="dot" style="background:' + ch.levelColors[i] + ';border-radius:2px"></i>' + n + "</span>"; }).join("") + "</div>");
    s += h.table("proficient", ST + ", " + L + ": percent of students by NAEP achievement level. The last column is NCES’s test of " + ST + " against the nation for the share at or above NAEP Proficient.",
      [{ t: "Grade and subject" }, { t: "Below Basic", n: 1 }, { t: "At or above Basic", n: 1 }, { t: "At or above Proficient", n: 1 }, { t: "Advanced", n: 1 }, { t: "Nation, at or above Proficient", n: 1 }, { t: ST + " against the nation" }],
      rows.map(function (r) { var c = q.sigJuris(r.k, "ap", "NP"); return [r.label, f.pc(r.bb), f.pc(100 - r.bb), f.pc(r.ap), f.pc(r.ad), f.pc(q.num(r.k, "NP", "ap", L)), chip(c, SHORT[c])]; }));
    s += '<p class="because"><b>' + esc(MAST) + " uses the same word for a different bar.</b> Its proficient is the state’s own standard, on its own scale. A " + esc(MAST) + ' percentage and a NAEP percentage are not comparable, so they are not shown together here. <a href="districts.html#statetest">' + esc(MAST) + " results are on the districts page</a>.</p>";
    var k0 = CELLS.indexOf("G4R") >= 0 ? "G4R" : CELLS[0], ap0 = q.num(k0, "ST", "ap", L);
    s += h.notes([
      "<b>Whether students are at grade level.</b> NAEP has no grade-level measure.",
      "<b>How many students passed the state test.</b> That is a different test with a different standard.",
      pub ? "<b>How your child or school is doing.</b> NAEP gives no scores for students or schools." : "<b>Whether the state’s bar is right.</b> Where a state sets proficient is a policy choice."
    ], f.pc(ap0) + " of " + S.name + "’s grade " + CELL[k0].grade + " students scored at or above NAEP Proficient in " + CELL[k0].subject + " in " + L + ", a national benchmark that is not the same as grade level.",
      ["“Can’t read” or “below grade level” for students below NAEP Proficient. Students at NAEP Basic show partial mastery of the knowledge and skills that proficient work at their grade requires.",
        "Setting a NAEP percentage beside a " + esc(MAST) + " percentage. They are on different scales and are not comparable."]);
    s += h.usefor(pub ? "understanding the word before reading any percentage that uses it." : "defining the word the first time it appears in a story.", "judging whether " + ST + "’s students are on grade level.");
    s += h.srcs(["naep", "cuts", "mast2025"]);
    el.innerHTML = s;
  };

  V.credit = function (el) {
    var tp = T.prior(), t9 = T.pre(), items = F.initiatives();
    var diff = CELLS.filter(function (k) { var cv = q.cell(k).cvn[PRE]; return cv && cv[3] !== "E"; });
    var none = items.filter(function (it) { return F.verdictFor(it.exp[4]).k === "cant"; });
    var s = '<p class="answer"><strong>NAEP cannot assign either.</strong> It shows what a sample of students knew in early ' + L + ". It does not show why. Before a story credits or blames a person, a law or a budget, four checks are worth running.</p>";
    var checks = [
      ["Is the change itself real?", "Compared with " + PRIOR + ", " + ST + " was " + phrase(tp) + ". Compared with " + PRE + ", it was " + phrase(t9) + "."],
      ["Did the nation move the same way?", diff.length ? "Since " + PRE + ", " + ST + "’s change differed significantly from the nation’s only in " + f.list(diff.map(function (k) { var cv = q.cell(k).cvn[PRE]; return lc(k) + " (" + f.sg(cv[0]) + " for " + ST + ", " + f.sg(cv[1]) + " for the nation)"; })) + ". Everywhere else, " + ST + " moved with the country." : "In no grade or subject did " + ST + "’s change since " + PRE + " differ significantly from the nation’s. Whatever moved " + ST + " moved the country too."],
      ["Could the tested students have been reached?", items.length ? "Of the " + f.words(items.length) + " " + ST + " programs tracked on this site, " + f.words(none.length) + " had reached no grade 4 student NAEP has tested. <a href=\"legislators.html#law\">See the timeline.</a>" : "No programs are listed for " + ST + "."],
      ["What else happened to these students?", "The grade 4 students tested in " + L + " were in kindergarten in spring " + (+L - 4) + ", and the grade 8 students were in grade 4" + (+L - 4 === 2020 ? ", when schools closed for the pandemic" : "") + ". Nothing in NAEP separates that from anything a state did."]
    ];
    s += '<div class="cards2">' + checks.map(function (c, i) { return '<div class="mini"><p class="frame-tag">Check ' + (i + 1) + '</p><h3>' + c[0] + "</h3><p>" + c[1] + "</p></div>"; }).join("") + "</div>";
    s += '<div class="note" style="margin-top:20px"><h3>Before publishing</h3><ul class="check">' + [
      "Every “rose” or “fell” matches a significant result, and names the comparison year.",
      "“The nation” is described as public schools nationwide.",
      "Proficient is written as NAEP Proficient, and is not called grade level.",
      "No claim about a district, a school or a student rests on NAEP.",
      "No cause is asserted on NAEP alone.",
      "Any state test figure is named as a different test."
    ].map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul></div>";
    s += h.notes([
      "<b>Who or what moved the scores.</b> NAEP is a snapshot of different students each time, with no record of what any of them experienced."
    ], ST + "’s scores changed alongside the nation’s. NAEP by itself cannot say what caused the change.",
      ["“Thanks to”, “because of” or “despite” followed by a policy, on NAEP evidence alone."]);
    s += h.usefor("the paragraph where a source claims credit or assigns blame.", "ruling a cause in or out.");
    s += h.srcs(["naep", "schedule"]);
    el.innerHTML = s;
  };

  /* =================================================================== PUBLIC */

  var PLAIN = { H: "Higher than the nation", L: "Lower than the nation", E: "No measurable difference from the nation" };
  var PLAINY = { H: "Higher", L: "Lower", E: "No measurable change" };

  V.tiles = function (el) {
    var tn = T.nation(), parts = [];
    if (tn.H.length) parts.push("scored <strong>higher than students nationwide</strong> in " + sx.allOr(tn.H));
    if (tn.L.length) parts.push("scored <strong>lower than students nationwide</strong> in " + sx.allOr(tn.L));
    if (tn.E.length) parts.push("showed <strong>no measurable difference</strong> in " + sx.anyOr(tn.E));
    var s = '<p class="answer">In ' + L + ", " + ST + "’s students " + clauses(parts) + ". NAEP tests a sample of students in grades 4 and 8 in every state, so it is the one test that lets states be compared.</p>";
    s += '<div class="cards4">' + CELLS.map(function (k) {
      var a = q.pair(k, "ST", "mn", L), b = q.pair(k, "NP", "mn", L), c = q.vsNation(k), ap = q.num(k, "ST", "ap", L);
      return '<div class="mini"><h3>' + CELL[k].label + '</h3><p class="big">' + f.r0(a[0]) + "<small>nation " + f.r0(b[0]) + "</small></p><p>" + chip(c.code, PLAIN[c.code], "wrapok") + "</p><p>" + f.pc(ap) + " scored at or above NAEP Proficient.</p></div>";
    }).join("") + "</div>";
    s += '<p class="because">Scores are on a scale of 0 to 500. Because NAEP tests a sample, small differences can be due to chance. “No measurable difference” means the gap is too small to be sure it is real.</p>';
    s += h.notes([
      "<b>How your child is doing.</b> NAEP gives no scores for students.",
      "<b>How your school or district is doing.</b> NAEP reports " + ST + " as a whole.",
      "<b>Whether students are at grade level.</b> NAEP Proficient is a different yardstick."
    ], null);
    s += h.srcs(["naep"]);
    el.innerHTML = s;
  };

  V.clocks = function (el) {
    var tp = T.prior(), t9 = T.pre(), tb = T.base();
    function pl(t) { var p = []; if (t.H.length) p.push("<strong>higher</strong> in " + sx.allOr(t.H)); if (t.L.length) p.push("<strong>lower</strong> in " + sx.allOr(t.L)); if (t.E.length) p.push("<strong>not measurably different</strong> in " + sx.anyOr(t.E)); return clauses(p); }
    var s = '<p class="answer">It depends on which year you compare with. Against ' + PRIOR + ", " + ST + "’s scores were " + pl(tp) + ". Against " + PRE + (+PRE === 2019 ? ", before the pandemic," : ",") + " they were " + pl(t9) + ".</p>";
    function card(title, sub, fn, yrOf) {
      return '<div class="mini"><h3>' + title + "</h3><p>" + sub + '</p><table class="data"><tbody>' + CELLS.map(function (k) {
        var c = fn(k); return '<tr><th scope="row">' + CELL[k].label + (yrOf ? " <span style=\"font-weight:400\">(since " + yrOf(k) + ")</span>" : "") + "</th><td>" + (c ? chip(c.code, PLAINY[c.code]) + (c.code === "E" ? "" : ' <span class="mono">' + dpts(c.d) + "</span>") : "–") + "</td></tr>";
      }).join("") + "</tbody></table></div>";
    }
    s += '<div class="cards3">' +
      card("Since " + PRIOR, "The last time the test was given.", function (k) { return q.vsYear(k, PRIOR); }) +
      card("Since " + PRE, +PRE === 2019 ? "The last test before the pandemic." : "Two tests ago.", function (k) { return q.vsYear(k, PRE); }) +
      card("Over the long run", "Since the first year with comparable results.", sx.vsBase, q.baseYear) + "</div>";
    s += h.notes([
      "<b>Why scores changed.</b> NAEP measures what students know, not what caused it.",
      "<b>Whether the same students improved.</b> Each test is given to a new group of students.",
      "<b>What comes next.</b> " + esc(C.nextRelease.note)
    ], null);
    s += h.srcs(["naep", "schedule"]);
    el.innerHTML = s;
  };

  V.limits = function (el) {
    var s = '<p class="answer"><strong>Quite a lot.</strong> NAEP is built to describe a whole state. Here is what it leaves to other sources, and what to ask instead.</p>';
    s += '<div class="cards2"><div class="mini"><h3>NAEP cannot tell you</h3><ul class="plain">' + [
      "How your child is doing. No student gets a NAEP score.",
      "How your school or district is doing. " + esc(C.naep.districtResults.note),
      "Whether students are at grade level. NAEP’s levels are national benchmarks, not grade-level standards.",
      "Why scores went up or down.",
      "How this year’s students will do. The next results are expected " + esc(C.nextRelease.when) + "."
    ].map(function (t) { return "<li>" + t + "</li>"; }).join("") + '</ul></div><div class="mini"><h3>Questions worth asking your school</h3><ul class="plain">' + [
      "How did our school do on " + esc(MAST) + " this year, and how does that compare with last year?",
      "Which students in our school are furthest from where they need to be, and what is being done for them?",
      "How will I know during the year, not only at the end, whether my child is on track?",
      "What does the school look at besides test scores?"
    ].map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul><p>" + esc(own.name || MAST) + " is the state’s own test. " + esc(own.reports || "") + " get results from it.</p></div></div>";
    s += h.srcs(["naep", "schedule", "mast2025"]);
    el.innerHTML = s;
  };

  /* ================================================================ DISTRICTS */

  V.ladder = function (el) {
    var dr = C.naep.districtResults;
    var s = '<p class="answer"><strong>' + (dr.any ? "Only for some districts." : "No.") + "</strong> NAEP reports " + ST + " as a whole and nothing smaller. " + esc(dr.note) + "</p>";
    var rungs = [
      ["The nation", "NAEP reports it", "Scores, achievement levels and trends for public schools nationwide.", ""],
      [S.name, "NAEP reports it", "The same, for the state as a whole and for student groups large enough to report.", ""],
      ["Your district", "NAEP stops here", "No NAEP result exists. Look to " + esc(own.name || MAST) + " and your own measures.", "stop cut"],
      ["Your school", "Not reported", "Only some schools are sampled, and none gets a result.", "stop"],
      ["A student", "Not reported", "No student takes the whole test, and none gets a score.", "stop"]
    ];
    s += '<ol class="ladder">' + rungs.map(function (r) { return '<li class="' + r[3] + '"><span class="lvl">' + esc(r[0]) + '<span class="tag">' + r[1] + '</span></span><span class="what">' + r[2] + "</span></li>"; }).join("") + "</ol>";
    s += '<p class="because"><b>What statewide NAEP is still good for locally.</b> It is the outside check on whether the state as a whole is moving, and a source of questions to put to your own data. It is never the answer about a district.</p>';
    s += h.notes([
      "<b>Where your district sits in the state.</b> NAEP has no district figures for " + ST + " to compare with.",
      "<b>Whether statewide patterns hold locally.</b> A statewide average covers very different communities."
    ], "NAEP describes " + S.name + " as a whole. For our district, the evidence is " + (own.name || MAST) + " and our own assessments.",
      ["“Our district beat the state on NAEP.” No such comparison exists.",
        "Assuming a statewide decline happened in your schools."]);
    s += h.usefor("setting expectations with a board or a community about what NAEP can say.", "any statement about a district or a school.");
    s += h.srcs(["naep", "mast2025"]);
    el.innerHTML = s;
  };

  V.statetest = function (el) {
    var st = C.stateTest, fl = st.flags, by = baseBySubject(), old = stp[C.mapping.program] || {}, reg = (st.regimes || [])[0] || {};
    var s = '<p class="answer"><strong>Use each test for its own job, and keep their numbers apart.</strong> Only ' + esc(MAST) + " can say anything about your district, and only NAEP can compare " + ST + " with other states. Their results sit on different scales and are not comparable.</p>";
    var rows = [
      ["Who takes it", "A sample of students in a sample of schools", esc(own.who || "")],
      ["Grades", "Grades 4 and 8 for state results", esc(own.grades || "")],
      ["How often", "About every two years", esc(own.when || "")],
      ["Smallest result reported", "The state", esc(own.reports || "")],
      ["Comparable across states", "Yes", "No"],
      ["Comparable over time", "Yes, back to " + by, esc(own.comparable || "")],
      ["Who sets “proficient”", "The National Assessment Governing Board, as a national benchmark", esc(own.setBy || "")]
    ];
    s += '<div class="scroll"><table class="data"><caption>Two tests built for different jobs.</caption><thead><tr><th scope="col"></th><th scope="col">NAEP</th><th scope="col">' + esc(own.name || MAST) + "</th></tr></thead><tbody>" +
      rows.map(function (r) { return '<tr><th scope="row">' + r[0] + "</th><td>" + r[1] + "</td><td>" + r[2] + "</td></tr>"; }).join("") + "</tbody></table></div>";
    s += '<p class="because"><b>What ' + esc(MAST) + " shows statewide so far.</b> " + esc(own.note || "") + " " + esc(fl.firstTrend || "") + "</p>" + stateTestCards();
    if (st.changeNote) s += '<p class="because">' + esc(st.changeNote) + "</p>";
    if (old.name) s += h.brk("Earlier test, closed: " + esc(old.name) + (old.span ? ", " + esc(old.span) : "")) + '<p class="because">' + esc(fl.notComparable || "") + " " + esc(reg.note || "") + " No " + esc(old.name) + " results are shown on this site.</p>";
    s += h.notes([
      "<b>Whether " + esc(MAST) + " is harder or easier than NAEP.</b> " + esc(C.mapping.unmapped.note),
      "<b>Anything across the change of tests.</b> A change of test, scale or cut score is a break. No line and no sentence crosses it.",
      "<b>A grade-by-grade match.</b> " + esc(fl.combined || ""),
      "<b>How " + esc(MAST) + " compares with other states’ tests.</b> Every state test has its own scale. NAEP is the common yardstick across states."
    ], "On " + (own.name || MAST) + ", our results are comparable from " + (reg.schoolYear || "its first year") + " on. NAEP tells us how the state as a whole compares with the country.",
      [(old.name ? "A trend line that runs from " + esc(old.name) + " into " + esc(MAST) + "." : "A trend line that crosses a change of test."),
        "Using a NAEP percentage as a correction to a " + esc(MAST) + " figure. They are different standards on different scales.",
        "Ranking " + esc(MAST) + " results against another state’s test results."]);
    s += h.usefor("explaining to a board why the two tests are reported separately.", "predicting one test from the other.");
    s += h.srcs(["mast2026", "mast2025", "opi2024", "naep"]);
    el.innerHTML = s;
  };

  V.hypotheses = function (el) {
    var ck = NX.state.cell, G = q.cell(ck).g, rows = [];
    Object.keys(G).forEach(function (vn) {
      var g = G[vn], li = g.years.indexOf(L);
      g.cats.forEach(function (cat) {
        var id = cat[0], st = g.ST.mn[id] && g.ST.mn[id][li], np = g.NP.mn[id] && g.NP.mn[id][li], sj = g.sj[id];
        if (/not available/i.test(cat[1]) || !q.isP(st) || !q.isP(np) || !sj) return;
        rows.push({ label: nice(cat[1]), st: st, np: np, code: sj[0], d: sj[1] });
      });
    });
    var below = rows.filter(function (r) { return r.code === "L"; }), above = rows.filter(function (r) { return r.code === "H"; });
    var s = h.cellSeg();
    s += '<p class="answer">Statewide results are <strong>questions to put to your own data</strong>, not findings about your students. In ' + lc(ck) + ", " +
      (below.length ? f.list(below.map(function (r) { return low(r.label); })) + " scored lower in " + ST + " than the same " + (below.length === 1 ? "group" : "groups") + " nationally" : "no reported group scored lower in " + ST + " than the same group nationally") +
      (above.length ? ", and " + f.list(above.map(function (r) { return low(r.label); })) + " scored higher" : "") + ".</p>";
    var w = u.width(el);
    s += h.figure(CELL[ck].label + ", " + L + ": each group in " + ST + " next to the same group nationally", ch.groups(w, ck, rows),
      "Groups with too few sampled students are not shown. The verdict at right is NCES’s test of " + ST + "’s group against the same group nationally.",
      '<div class="legend"><span><i class="dot"></i>' + ST + '</span><span><i class="ring" style="border-color:#6B7487"></i>Same group, nation</span></div>');
    s += h.table("hypotheses", CELL[ck].label + ", " + L + ": average score by student group.",
      [{ t: "Student group" }, { t: ST, n: 1 }, { t: "Margin of error", n: 1 }, { t: "Same group, nation", n: 1 }, { t: ST + " against the nation" }],
      rows.map(function (r) { return [esc(r.label), f.r0(r.st[0]), f.moe(r.st[1]), f.r0(r.np[0]), chip(r.code, SHORT[r.code]) + (r.code === "E" ? "" : " " + dpts(r.d))]; }));
    var lg = F.largestGap("SDRACE", PRE), gp = F.gaps(PRE).filter(function (g) { return g.ccode && g.ccode !== "E"; });
    var p25 = sx.tally(function (k) { return q.vsYear(k, PRE, "p25"); });
    var pairs = [];
    if (p25.L.length) pairs.push(["Scores at the 25th percentile were lower than in " + PRE + " in " + nOf(p25.L.length) + " grade and subject combinations.", "Track your lowest-scoring quarter of students separately from your average, over the same years."]);
    if (lg) pairs.push([nice(lg.lo) + " scored " + f.r0(lg.min) + " to " + f.r0(lg.max) + " points below " + low(lg.hi) + " statewide.", "Is the gap in your district larger or smaller, on " + esc(MAST) + " and on your own measures? A statewide gap is an average over very different communities."]);
    gp.forEach(function (g) { pairs.push(["The " + lc(g.ck) + " gap between " + low(g.an) + " and " + low(g.bn) + " went from " + f.r0(Math.abs(g.then)) + " to " + f.r0(Math.abs(g.gap)) + " points since " + PRE + ".", "Look at the same subject and the grades leading up to it, by the same groups, over the same years."]); });
    s += '<div class="scroll"><table class="data"><caption>From a statewide signal to a local check.</caption><thead><tr><th scope="col">Statewide NAEP shows</th><th scope="col">Worth checking in your own data</th></tr></thead><tbody>' +
      pairs.map(function (p) { return '<tr><th scope="row" style="font-weight:500">' + p[0] + "</th><td>" + p[1] + "</td></tr>"; }).join("") + "</tbody></table></div>";
    s += h.notes([
      "<b>Whether any of this is true in your district.</b> Only your data can say.",
      "<b>Anything about groups too small to report.</b> They are missing here, not fine."
    ], "Statewide, NAEP points to questions we are checking in our own data. It does not describe our students.",
      ["Presenting a statewide gap as your district’s gap.", "Reading a group’s absence from NAEP as the absence of a problem."]);
    s += h.usefor("deciding which local analyses to run first.", "describing your own students.");
    s += h.srcs(["naep"]);
    el.innerHTML = s;
  };

  /* ============================================================== RESEARCHERS */

  function allComparisons() {
    var out = [];
    CELLS.forEach(function (k) {
      [["Against the nation, " + L, q.vsNation(k)], ["Against " + PRIOR, q.vsYear(k, PRIOR)], ["Against " + PRE, q.vsYear(k, PRE)], ["Against " + q.baseYear(k), sx.vsBase(k)]].forEach(function (x) { if (x[1]) out.push({ k: k, what: x[0], c: x[1] }); });
    });
    return out;
  }
  NX.allComparisons = allComparisons;

  V.uncertainty = function (el) {
    var all = allComparisons(), dis = all.filter(function (x) { return ((x.c.lo > 0 || x.c.hi < 0) !== (x.c.code !== "E")); });
    var s = '<p class="answer">Every comparison on this site carries NCES’s own significance test and an approximate 95% interval built from the published standard errors. Of ' + all.length + " headline comparisons, the interval and the test " + (dis.length ? "disagree in <strong>" + f.words(dis.length) + "</strong>" : "<strong>agree in every one</strong>") + ". Where they disagree, the site follows NCES.</p>";
    var w = u.width(el), groups = [
      { title: ST + " against the nation, " + L, rows: CELLS.map(function (k) { return { label: CELL[k].label, c: q.vsNation(k) }; }) },
      { title: L + " against " + PRIOR, rows: CELLS.map(function (k) { return { label: CELL[k].label, c: q.vsYear(k, PRIOR) }; }) },
      { title: L + " against " + PRE, rows: CELLS.map(function (k) { return { label: CELL[k].label, c: q.vsYear(k, PRE) }; }) },
      { title: L + " against the first comparable year", rows: CELLS.map(function (k) { return { label: CELL[k].label + " (" + q.baseYear(k) + ")", c: sx.vsBase(k) }; }) }
    ];
    s += h.figure("Differences in average score, in points, with approximate 95% intervals", ch.forest(w, groups, 16),
      "Intervals are the difference plus or minus 1.96 times the square root of the summed squared standard errors, treating the two estimates as independent. NCES’s tests do not always make that assumption.",
      '<div class="legend"><span><i class="dot" style="background:#16213A"></i>Significant by NCES’s test</span><span><i class="ring"></i>Not significant</span></div>');
    s += '<div class="scroll"><table class="data"><caption>Every headline comparison: estimates, standard errors and the NCES verdict.' + (dis.length ? " Rows marked with a dagger are where the approximate interval and the NCES test disagree." : "") + '</caption><thead><tr><th scope="col">Grade and subject</th><th scope="col">Comparison</th><th scope="col" class="n">' + L + '</th><th scope="col" class="n">SE</th><th scope="col" class="n">Compared with</th><th scope="col" class="n">SE</th><th scope="col" class="n">Difference</th><th scope="col" class="n">Approx. 95% interval</th><th scope="col">NCES test</th></tr></thead><tbody>' +
      all.map(function (x) {
        var c = x.c, d = dis.indexOf(x) >= 0;
        return '<tr><th scope="row">' + CELL[x.k].label + "</th><td>" + x.what + (d ? " †" : "") + '</td><td class="n">' + c.a[0].toFixed(1) + '</td><td class="n">' + c.a[1].toFixed(2) + '</td><td class="n">' + c.b[0].toFixed(1) + '</td><td class="n">' + c.b[1].toFixed(2) + '</td><td class="n">' + f.r1(c.d) + '</td><td class="n">' + f.r1(c.lo) + " to " + f.r1(c.hi) + "</td><td>" + chip(c.code, SHORT[c.code]) + "</td></tr>";
      }).join("") + "</tbody></table></div>";
    s += h.notes([
      "<b>Exact p-values.</b> The NAEP Data Service returns a verdict, not a p-value, and applies its own adjustments.",
      "<b>Design effects by group.</b> Standard errors here are NCES’s published jackknife estimates. Nothing is re-estimated.",
      "<b>Anything at full precision.</b> The data file holds values and standard errors rounded to two decimals."
    ], null);
    s += h.usefor("judging how much weight a comparison can bear before building on it.", "re-testing significance. Use NCES’s tools for that.");
    s += h.srcs(["naep"]);
    el.innerHTML = s;
  };

  V.linking = function (el) {
    var M = C.mapping, yrs = Object.keys(M.years).sort(), yr = M.latest, rows = [], st = C.stateTest, old = stp[M.program] || {}, O_ = esc(old.name || "the earlier test");
    yrs.forEach(function (y) { CELLS.forEach(function (k) { var x = M.years[y].cells[k]; if (x) rows.push({ y: y, k: k, x: x }); }); });
    var cov = CELLS.map(function (k) { return M.years[yr].cells[k].covPop; }).filter(function (v) { return v != null; });
    var maxRe = Math.max.apply(null, rows.map(function (r) { return r.x.re; }));
    var sw = (st.statewide || []).filter(function (r) { return r.prog === st.current; }), overlap = sw.length && +L >= sw[0].y;
    var s = '<p class="answer"><strong>Not for ' + esc(MAST) + ".</strong> The bridge this site uses between a state’s standard and the NAEP scale is NCES’s state mapping study. For " + ST + " it covers only the earlier test, " + O_ + ": solid through " + yrs[yrs.length - 2] + " and thinner in " + yr + (cov.length ? ", when it rests on schools with " + f.r0(Math.min.apply(null, cov)) + " to " + f.r0(Math.max.apply(null, cov)) + " percent of students" : "") + ".</p>";
    s += '<p class="because">The mapping places a standard on the NAEP scale. It does not convert scores, so it cannot carry a ' + esc(MAST) + " result onto the NAEP scale, or a NAEP result onto the " + esc(MAST) + " scale.</p>";
    s += '<p class="because"><b>What a fair comparison of the two tests would need.</b> Change within each test over the same window, in standard deviation units, taken from means and standard deviations or from several cut scores. One percent-proficient figure is the weakest route.' + (sw.length ? " " + esc(MAST) + " has " + f.words(sw.length) + (sw.length === 1 ? " year" : " years") + " of statewide results" + (overlap ? "." : ", and no NAEP result falls inside them yet.") : "") + "</p>";
    s += h.brk("Earlier test, closed: " + O_ + (old.span ? ", " + esc(old.span) : ""));
    s += '<div class="scroll"><table class="data"><caption>NAEP equivalent of the ' + O_ + " proficiency standard, by year. Relative error is the share of the mapping’s error not explained by sampling. NCES treats values above 0.5 as a caution. The largest here is " + maxRe.toFixed(1) + '.</caption><thead><tr><th scope="col">Year</th><th scope="col">Grade and subject</th><th scope="col" class="n">NAEP equivalent</th><th scope="col" class="n">SE</th><th scope="col" class="n">Relative error</th><th scope="col">NCES level range</th><th scope="col" class="n">Students covered</th></tr></thead><tbody>' +
      rows.map(function (r) {
        var x = r.x;
        return '<tr><th scope="row">' + r.y + "</th><td>" + CELL[r.k].label + '</td><td class="n">' + x.eq + '</td><td class="n">' + x.se.toFixed(1) + '</td><td class="n">' + x.re.toFixed(1) + "</td><td>" + (x.level || "–") + '</td><td class="n">' + (x.covPop != null ? x.covPop.toFixed(1) + "%" : "–") + "</td></tr>";
      }).join("") + "</tbody></table></div>";
    var moved = CELLS.filter(function (k) { var a = M.years[yrs[yrs.length - 2]].cells[k], b = M.years[yr].cells[k]; return a && b && a.level && b.level && a.level !== b.level; });
    s += '<p class="because">' + esc(M.coverageNote) + (moved.length ? " NCES’s level label changed between " + yrs[yrs.length - 2] + " and " + yr + " for " + names(moved) + ", while the estimates " + (moved.every(function (k) { return M.years[yr].cells[k].eq === M.years[yrs[yrs.length - 2]].cells[k].eq; }) ? "did not move" : "moved by " + f.list(moved.map(function (k) { return String(Math.abs(M.years[yr].cells[k].eq - M.years[yrs[yrs.length - 2]].cells[k].eq)); })) + " points") + ". NCES cautions that a change in the mapped level does not always mean the score changed significantly." : "") + "</p>";
    s += h.notes([
      "<b>Anything about " + esc(MAST) + ".</b> " + esc(M.unmapped.note),
      "<b>A score crosswalk.</b> The mapping is an equipercentile link built from school-level percentages. It is not a concordance of student scores.",
      "<b>What other linkings would show.</b> Research linkings exist that place district and group results from state tests on a NAEP-based scale. They rest on their own assumptions, and this site does not use them.",
      "<b>Why a level label moved.</b> The label depends on the estimate and its standard error together."
    ], null);
    s += h.usefor("bounding claims about how demanding the state’s earlier standard was.", "converting state test scores to NAEP scores, or any statement about " + esc(MAST) + ".");
    s += h.srcs(["map2024", "map2022", "map2019", "opi2024"]);
    el.innerHTML = s;
  };

  V.designs = function (el) {
    var items = F.initiatives(), g = NX.state.grade, sup = F.suppressed();
    var s = '<div class="controls"><span class="lab">NAEP grade</span>' + h.seg("grade", [["4", "Grade 4"], ["8", "Grade 8"]], g, "NAEP grade") + "</div>";
    s += '<p class="answer">State NAEP supports <strong>descriptive comparisons of repeated cross-sections</strong>: this state against the nation and against its own past, overall and for groups large enough to report. It does not support program evaluation by itself, because it has no student panel, no record of participation, and for ' + ST + " nothing below the state.</p>";
    var w = u.width(el);
    if (items.length) s += h.figure("Earliest NAEP grade " + g + " administration that tests an exposed cohort", ch.exposure(w, items, +g),
      "Computed from each program’s first school year and the grades it serves. An open circle is the first cohort with partial exposure and a filled circle the first with full exposure.",
      '<div class="legend"><span><i class="ring"></i>Partial exposure</span><span><i class="dot" style="background:#16213A"></i>Full exposure</span></div>');
    if (items.length) s += h.table("designs", "Earliest NAEP administration testing an exposed cohort, by program and grade.",
      [{ t: "Program" }, { t: "First school year" }, { t: "Grade 4, partial", n: 1 }, { t: "Grade 4, full", n: 1 }, { t: "Grade 8, partial", n: 1 }, { t: "Grade 8, full", n: 1 }],
      items.map(function (it) { function y(v) { return v ? String(v) : "after " + C.naep.schedule[C.naep.schedule.length - 1]; } return [esc(it.name) + " (" + esc(it.cite) + ")", it.firstFall + "-" + String(it.firstFall + 1).slice(2) + (it.firstFallAssumed ? " (assumed)" : ""), y(it.exp[4].partial), y(it.exp[4].full), y(it.exp[8].partial), y(it.exp[8].full)]; }));
    s += '<div class="cards2"><div class="mini"><h3>Threats to carry into any design</h3><ul class="plain">' + [
      "Different students each time. Cohort composition shifts, and NAEP does not adjust for it.",
      "Partial take-up. Where a program is optional or targeted, the statewide estimate is diluted by students who were never served.",
      "Coincident shocks. The " + L + " grade 4 cohort was in kindergarten in spring " + (+L - 4) + ".",
      "Small groups. " + (sup.length ? "NAEP suppresses results for " + f.list(sup.filter(function (x) { return x.cells.length === N; }).map(function (x) { return low(x.label); })) + " in " + ST + " in every grade and subject." : "Some group results are suppressed.")
    ].map(function (t) { return "<li>" + t + "</li>"; }).join("") + '</ul></div><div class="mini"><h3>Before the ' + esc(C.nextRelease.label) + "</h3><p>" + esc(C.nextRelease.note) + '</p><ul class="plain">' + [
      "Write down now which grade, subject and comparison year is the test of your hypothesis.",
      "Write down what size of change would count, given the standard errors on this page.",
      "Name the participation data you will need to interpret it, and ask for it before the release."
    ].map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul></div></div>";
    s += h.notes([
      "<b>Causal effects.</b> Nothing here identifies one.",
      "<b>Within-state variation.</b> There are no district or school estimates for " + ST + ".",
      "<b>Dates marked assumed.</b> They are placeholders until a primary source confirms the first school year."
    ], null);
    s += h.usefor("deciding whether state NAEP can carry a question at all, and when.", "estimating a program effect.");
    s += h.srcs(["naep", "schedule"].concat(items.map(function (it) { return it.src; })));
    el.innerHTML = s;
  };

  /* ================================================================== METHODS */

  V.sources = function (el) {
    var s = '<div class="scroll"><table class="data"><caption>Every source this site draws on. NAEP figures were pulled on ' + f.day(D.pulled) + ". Everything else was checked on " + f.day(C.site.checked) + '.</caption><thead><tr><th scope="col">Source</th><th scope="col">What it supplies</th></tr></thead><tbody>' +
      Object.keys(C.sources).map(function (k) { var x = C.sources[k]; return '<tr><th scope="row" style="font-weight:500"><a href="' + esc(x.url) + '" rel="noopener">' + esc(x.label) + "</a></th><td>" + esc(x.what) + "</td></tr>"; }).join("") + "</tbody></table></div>";
    el.innerHTML = s;
  };

  V.provenance = function (el) {
    var R = C.reference, checks = [], bad = 0;
    function add(k, what, mine, ref) { var ok = String(mine) === String(ref); if (!ok) bad++; checks.push([CELL[k].label, what, String(mine), String(ref), ok ? "Match" : "<b>Differs</b>"]); }
    if (R) CELLS.forEach(function (k) {
      var r = R.cells[k]; if (!r) return;
      var c = q.cell(k), cnt = { H: 0, L: 0, E: 0 };
      Object.keys(c.all.mn).forEach(function (j) { if (j !== "NP" && j !== S.code && cnt[c.sj.mn[j]] !== undefined) cnt[c.sj.mn[j]]++; });
      add(k, ST + " average score", f.r0(q.num(k, "ST", "mn", L)), r.score);
      add(k, "Nation average score", f.r0(q.num(k, "NP", "mn", L)), r.nation);
      add(k, "Against the nation", SHORT[q.sigJuris(k, "mn", "NP")], SHORT[r.vsNation]);
      add(k, "Against " + PRIOR, SHORT[q.sigYear(k, "ST", "mn", PRIOR)[0]], SHORT[r.vsPrior]);
      add(k, "Percent at or above NAEP Proficient", Math.round(q.num(k, "ST", "ap", L)), r.ap);
      add(k, "States scored higher than", cnt.H, r.higher);
      add(k, "States scored lower than", cnt.L, r.lower);
      add(k, "States not significantly different", cnt.E, r.nsd);
    });
    var s = '<p class="answer">Every NAEP number on this site comes from one dated pull of the NAEP Data Service, held in a single data file. ' + (R ? "As a check, <strong>" + (checks.length - bad) + " of " + checks.length + "</strong> headline values match the " + esc(R.label) + " that NCES published for " + ST + "." : "") + "</p>";
    s += '<p class="because">Pulled ' + f.day(D.pulled) + " from <span class=\"mono\">" + esc(D.api.base) + "</span>, service version " + esc(D.api.serviceVersion) + ", " + D.api.calls + " calls, " + D.api.failed + " failed." + (D.patches && D.patches.length ? " The file was amended " + (D.patches.length === 1 ? "once" : D.patches.length + " times") + " after the first pull, and records what changed: state-to-state comparisons were pulled again with every state in one call, so that NCES’s adjustment for making many comparisons applies." : "") + "</p>";
    if (R) s += '<div class="scroll"><table class="data"><caption>This site against the ' + esc(R.label) + '.</caption><thead><tr><th scope="col">Grade and subject</th><th scope="col">Value</th><th scope="col" class="n">This site</th><th scope="col" class="n">NCES snapshot</th><th scope="col">Check</th></tr></thead><tbody>' +
      checks.map(function (r) { return '<tr><th scope="row">' + r[0] + "</th><td>" + r[1] + '</td><td class="n">' + r[2] + '</td><td class="n">' + r[3] + "</td><td>" + r[4] + "</td></tr>"; }).join("") + "</tbody></table></div>" +
      '<p class="srcs">Snapshot reports: ' + CELLS.map(function (k) { return R.cells[k] ? '<a href="' + esc(R.cells[k].url) + '" rel="noopener">' + CELL[k].label + "</a>" : ""; }).filter(Boolean).join(" · ") + ".</p>";
    el.innerHTML = s;
  };

  V.missing = function (el) {
    var sup = F.suppressed(), items = F.initiatives(), out = [];
    sup.forEach(function (x) { out.push(["Results for " + low(x.label), x.cells.length === N ? "Not published for " + ST + " in any grade or subject in " + L + "." : "Not published in " + names(x.cells) + " in " + L + ".", "NAEP suppresses a result when too few students were sampled to report it reliably."]); });
    out.push(["District and school results", "None for " + ST + ".", esc(C.naep.districtResults.note)]);
    out.push([esc(MAST) + " on the NAEP scale", "Not available.", esc(C.mapping.unmapped.note)]);
    out.push(["State test results by grade", "Not shown.", esc(C.stateTest.statusNote)]);
    var oldT = stp[C.mapping.program];
    if (oldT && oldT.closed) out.push([esc(oldT.name) + " results", "Not shown.", "The earlier state test is closed history. Its results are not comparable with " + esc(MAST) + ", so the site carries none of them. It shows only where NCES placed that test’s standard on the NAEP scale."]);
    CELLS.forEach(function (k) {
      var c = q.cell(k), gone = c.years.filter(function (y, i) { return !/R\d$/.test(y) && !q.isP(c.t.ST.mn[i]); });
      if (gone.length) out.push([CELL[k].label + " before " + q.baseYear(k), "No comparable " + ST + " result for " + f.list(gone) + ".", "The state did not take part, or was tested only under earlier rules that did not permit accommodations."]);
    });
    items.filter(function (it) { return it.firstFallAssumed; }).forEach(function (it) { out.push(["Start date of " + esc(it.name.toLowerCase()), "Assumed to be fall " + it.firstFall + ".", "The first school year could not be confirmed at a primary source. Dates computed from it are marked assumed."]); });
    el.innerHTML = '<div class="scroll"><table class="data"><caption>What this site does not have, and why. Absent is not the same as fine.</caption><thead><tr><th scope="col">Missing</th><th scope="col">Status</th><th scope="col">Why</th></tr></thead><tbody>' +
      out.map(function (r) { return '<tr><th scope="row">' + r[0] + "</th><td>" + r[1] + "</td><td>" + r[2] + "</td></tr>"; }).join("") + "</tbody></table></div>";
  };
})();
