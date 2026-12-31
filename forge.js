// Lernpfad: parst path.txt, führt OCaml im Worker aus und prüft Antworten.
const PRELUDE = `
let check n b = print_endline ((if b then "PASS " else "FAIL ") ^ n);;
let rec iter f n s = if n < 1 then s else iter f (n - 1) (f s);;
let rec first p n = if p n then n else first p (n + 1);;
let foldl = List.fold_left;;
let foldr = List.fold_right;;
let map = List.map;;
let rev = List.rev;;
let length = List.length;;
let append = List.append;;
let concat = List.concat;;
let filter = List.filter;;
let exists = List.exists;;
let for_all = List.for_all;;
let hd = List.hd;;
let tl = List.tl;;
let explode s = String.fold_right (fun c l -> c :: l) s [];;
let implode l = String.of_seq (List.to_seq l);;
type tree = T of tree list;;
let rec tfold f (T ts) = f (List.map (tfold f) ts);;
type 'a ltree = L of 'a * 'a ltree list;;
`;

function parsePath(text) {
  const chapters = [];
  let ch = null, st = null, sec = null;
  for (const line of text.split("\n")) {
    if (line.startsWith("# ")) { ch = { name: line.slice(2), steps: [] }; chapters.push(ch); st = null; }
    else if (line.startsWith("== ")) {
      const [id, title] = line.slice(3).split("|").map(s => s.trim());
      st = { id, title, s: { learn: [] } }; ch.steps.push(st); sec = "learn";
    } else if (line.startsWith("-- ")) { sec = line.slice(3).trim(); st.s[sec] = []; }
    else if (st) st.s[sec].push(line);
  }
  chapters.forEach(c => c.steps.forEach(p => {
    for (const k in p.s) p[k] = p.s[k].join("\n").trim();
    p.kind = "test" in p.s ? "code" : "accept" in p.s ? "accept" : "trace" in p.s ? "trace" : "type" in p.s ? "type" : "self";
  }));
  return chapters;
}

let runNo = 0;
function buildProgram(code, tests) {
  const t = tests.split("\n").filter(l => l.startsWith("check")).map(l => "let () = " + l).join("\n");
  return `module A${++runNo} = struct\n${code}\n;;\n${t}\nend;;`;
}
function judge(ok, out, tests) {
  const wanted = tests.split("\n").filter(l => l.startsWith("check")).length;
  const passed = (out.match(/^PASS /gm) || []).length;
  return ok && !/^FAIL /m.test(out) && passed === wanted;
}

const clean = s => s.toLowerCase().replace(/→/g, "->").replace(/\s+/g, "");
function normType(s) {
  const seen = [];
  return clean(s).replace(/×/g, "*").replace(/α/g, "'a").replace(/β/g, "'b").replace(/γ/g, "'c")
    .replace(/'[a-z]\w*/g, v => { if (!seen.includes(v)) seen.push(v); return "#" + seen.indexOf(v); });
}
const normTrace = s => s.trim().split(/[\n=→]+/).map(clean).filter(x => x).join("=");
function answerOk(p, value) {
  const norm = p.kind === "type" ? normType : p.kind === "trace" ? normTrace : clean;
  // Bei Typen ist die letzte Zeile gültig, bei den anderen jede Zeile eine erlaubte Antwort.
  const list = p[p.kind].split("\n");
  const allowed = p.kind === "type" ? list.slice(-1) : list;
  return allowed.some(a => norm(a) === norm(value));
}

if (typeof module !== "undefined") module.exports = { PRELUDE, parsePath, buildProgram, judge, answerOk };
else (function () {
  let chapters = null, loadError = "", worker = null, ready = null, msgNo = 0, cur = null, sawSol = false, busy = false;
  const h = s => String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  const $ = id => document.getElementById(id);
  const done = () => (S.done = S.done || {});
  const skipped = () => (S.skip = S.skip || {});
  const draftKey = id => K + "-draft-" + id;

  const css = document.createElement("style");
  css.textContent = `.ed{width:100%;min-height:220px;font:14px/1.5 ui-monospace,Menlo,monospace;background:var(--line);color:var(--ink);border:3px solid var(--ring);padding:10px;tab-size:2}
  pre{background:var(--line);padding:10px;white-space:pre-wrap;overflow-x:auto;font:14px/1.5 ui-monospace,Menlo,monospace}
  .step{display:block;width:100%;margin:6px 0}summary{cursor:pointer;padding:6px 0}`;
  document.head.appendChild(css);

  function send(code, ms) {
    return new Promise(resolve => {
      const id = ++msgNo, w = worker;
      const t = setTimeout(() => { w.terminate(); worker = ready = null; resolve({ ok: false, out: "Zeitlimit: dein Code terminiert nicht (oder ist viel zu langsam)." }); }, ms);
      w.onmessage = e => { if (e.data.id !== id) return; clearTimeout(t); resolve(e.data); };
      w.onerror = () => { clearTimeout(t); worker = ready = null; resolve({ ok: false, out: "Interpreter konnte nicht laden. Liegen toplevel.js und worker.js neben index.html? Lokal brauchst du einen Webserver." }); };
      w.postMessage({ id, code });
    });
  }
  function boot() {
    if (!ready) {
      try { worker = new Worker("worker.js"); } catch (e) { return Promise.resolve({ ok: false, out: "Worker blockiert. Starte die Seite über GitHub Pages oder python3 -m http.server." }); }
      ready = send(PRELUDE, 60000);
    }
    return ready;
  }

  const open = (ch, i) => i === 0 || done()[ch.steps[i - 1].id] || skipped()[ch.steps[i - 1].id] || done()[ch.steps[i].id];

  function pathCard() {
    if (!chapters) return `<div class="card"><b>Lernpfad</b><br><small>${h(loadError || "lädt...")}</small></div>`;
    const all = chapters.flatMap(c => c.steps), n = all.filter(p => done()[p.id]).length;
    const nextStep = all.find(p => !done()[p.id] && !skipped()[p.id]) || all.find(p => !done()[p.id]);
    return `<div class="card"><h3>Lernpfad: erklären, dann selbst lösen</h3><small>${n} von ${all.length} Schritten gelöst</small>
      <div class="bar"><i style="width:${n / all.length * 100}%"></i></div>
      ${nextStep ? `<button class="step" onclick="Forge.go('${nextStep.id}')">▶ Weiter: ${h(nextStep.title)}</button>` : "<b>Alles gelöst.</b>"}
      ${chapters.map(c => `<details><summary>${h(c.name)} (${c.steps.filter(p => done()[p.id]).length}/${c.steps.length})</summary>${c.steps.map((p, i) =>
        `<button class="step" ${open(c, i) ? "" : "disabled"} onclick="Forge.go('${p.id}')">${done()[p.id] ? "✅" : skipped()[p.id] ? "⏭️" : open(c, i) ? "⚔️" : "🔒"} ${h(p.title)}</button>`).join("")}</details>`).join("")}
    </div><h3>Arena: Wiederholen mit Karten, Quiz und Bossen</h3>`;
  }

  const baseHome = home;
  home = function () {
    R = null; L = null; cur = null; stopTimer();
    baseHome();
    const h1 = app.querySelector("h1");
    if (h1) h1.insertAdjacentHTML("afterend", pathCard().replace("<h3>Arena", (chapters ? examCard() : "") + "<h3>Arena"));
  };

  function go(id) {
    R = null; L = null; sawSol = false; busy = false; stopTimer();
    cur = chapters.flatMap(c => c.steps).find(p => p.id === id);
    const p = cur, code = p.kind === "code";
    let draft = null;
    try { draft = localStorage.getItem(draftKey(id)); } catch (e) {}
    const start = code ? p.start.replace(/^-- .*$/gm, "") : "";
    app.innerHTML = `<div class="row"><button onclick="home()">← Übersicht</button></div>
      <div class="card"><h3>📖 ${h(p.title)}</h3><div class="q">${esc(p.learn)}</div></div>
      <div class="card"><b>⚔️ Deine Aufgabe</b><pre>${h((p.task || "").replace(/`/g, ""))}</pre>
        <textarea id="ed" class="ed" spellcheck="false" autocapitalize="off" autocorrect="off" placeholder="${p.kind === "trace" ? "Ein Aufruf pro Zeile" : p.kind === "self" ? "Erst selbst lösen (hier oder auf Papier), dann vergleichen" : "Deine Antwort"}">${h(draft !== null ? draft : start)}</textarea>
        <div class="row">
          ${p.kind === "self" ? `<button onclick="Forge.solution()">Lösung vergleichen</button>` : `<button onclick="Forge.run()">▶ Prüfen (Cmd/Strg+Enter)</button>`}
          ${p.hint ? `<button onclick="Forge.hint()">💡 Tipp</button>` : ""}
          ${p.kind !== "self" ? `<button onclick="Forge.solution()">Lösung zeigen</button>` : ""}
          <button onclick="Forge.skip()">Überspringen</button></div>
        <div id="hintbox"></div><div id="result"></div><div id="solbox"></div></div>`;
    const ed = $("ed");
    ed.addEventListener("input", () => { try { localStorage.setItem(draftKey(id), ed.value); } catch (e) {} });
    ed.addEventListener("keydown", e => {
      if (e.key === "Tab") { e.preventDefault(); ed.setRangeText("  ", ed.selectionStart, ed.selectionEnd, "end"); }
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); run(); }
    });
    if (code) boot();
    window.scrollTo(0, 0);
  }

  function nextOf(p) {
    const all = chapters.flatMap(c => c.steps);
    return all[all.indexOf(p) + 1];
  }
  function win(p) {
    let x = 0;
    if (!done()[p.id]) { x = (p.kind === "code" ? 40 : 20) / (sawSol && p.kind !== "self" ? 2 : 1); S.xp += x; done()[p.id] = true; delete skipped()[p.id]; save(); pop(x); }
    const n = nextOf(p);
    $("result").innerHTML = `<div class="why"><b>Gelöst${x ? ", +" + x + " XP" : ""}.</b></div>
      ${p.why ? `<pre>${h(p.why)}</pre>` : ""}
      <div class="row">${n ? `<button onclick="Forge.go('${n.id}')">Nächster Schritt: ${h(n.title)}</button>` : `<button onclick="home()">Fertig</button>`}</div>`;
  }
  const fail = (title, detail) => { $("result").innerHTML = `<div class="why"><b>${h(title)}</b></div>${detail ? `<pre>${h(detail)}</pre>` : ""}`; };

  async function run() {
    const p = cur;
    if (!p || busy || p.kind === "self") return;
    const value = $("ed").value;
    if (p.kind !== "code") return answerOk(p, value) ? win(p) : fail("Noch nicht. Prüf Schritt für Schritt, der Tipp oder die Erklärung oben helfen.");
    const bare = value.replace(/\(\*[\s\S]*?\*\)/g, "");
    if ("norec" in p.s && /\brec\b/.test(bare)) return fail("Hier ist rec verboten.");
    busy = true;
    fail(ready ? "Läuft..." : "Interpreter lädt (beim ersten Mal ein paar Sekunden)...");
    const boot1 = await boot();
    const r = boot1.ok ? await send(buildProgram(value, p.test), 10000) : boot1;
    busy = false;
    if (cur !== p) return;
    if (judge(r.ok, r.out, p.test)) return win(p);
    const fails = r.out.match(/^FAIL .*$/gm);
    if (r.ok && fails) return fail("Kompiliert, aber diese Tests schlagen fehl:", fails.map(f => f.slice(5) + ":  " + p.test.split("\n").find(l => l.startsWith('check "' + f.slice(5) + '"'))?.replace(/^check "[^"]*" /, "")).join("\n"));
    fail("Fehler:", r.out.replace(/line (\d+)/gi, (m, n) => "Zeile " + (n - 1)).replace(/^PASS .*\n/gm, ""));
  }

  function skip() { const p = cur; if (!done()[p.id]) { skipped()[p.id] = true; save(); } const n = nextOf(p); n ? go(n.id) : home(); }
  function hint() { $("hintbox").innerHTML = `<div class="why">${h(cur.hint)}</div>`; }
  function solution() {
    const p = cur;
    sawSol = true;
    const sol = p.kind === "code" ? p.sol : p.kind === "self" ? p.self : p[p.kind].split("\n").slice(-1)[0];
    $("solbox").innerHTML = `<b>Lösung</b><pre>${h(sol)}</pre>${p.why ? `<b>Schritt für Schritt</b><pre>${h(p.why)}</pre>` : ""}` +
      (p.kind === "self" ? `<div class="row"><button onclick="Forge.selfOk()">Hatte ich richtig</button><button onclick="Forge.go('${p.id}')">Nochmal versuchen</button></div>` :
        `<small>Jetzt zumachen und selbst neu tippen, sonst bringt es nichts.</small>`);
  }
  // Probeklausuren: [Schritt-ID, Punkte]
  const EXAMS = {
    mock: { name: "Mock-Midterm", q: [["g9",3],["h2",2.5],["h3",2.5],["g5a",1.5],["g5",1.5],["g4",3],["s3",2],["s4",5],["s5",2],["s6",6],["l10",5],["l11",6],["l12",6],["l8",6],["l9",6],["k3",7.5],["k4",5.5],["k5",4],["b1b",6],["b2",9]] },
    alt2023: { name: "Midterm 2023", q: [["b6",10],["p1",5],["h3b",5],["h0",6],["h6",6],["h7",6],["h4",4],["l6",11],["l6b",6],["l7",4],["l7b",4],["b4",12],["b7",4],["b5",4],["b7b",3]] }
  };
  const EKEY = K + "-exam";
  let E = null, timer = null;
  const step = id => chapters.flatMap(c => c.steps).find(p => p.id === id);
  const saveE = () => { try { E ? localStorage.setItem(EKEY, JSON.stringify(E)) : localStorage.removeItem(EKEY); } catch (e) {} };
  const loadE = () => { try { return JSON.parse(localStorage.getItem(EKEY)); } catch (e) { return null; } };

  function examCard() {
    const running = loadE();
    return `<div class="card"><h3>⏱️ Probeklausur, 90 Minuten</h3><small>Ohne Erklärung, Tipps und Lösungen. Bewertet wird erst bei Abgabe.</small><div class="row">
      ${running ? `<button onclick="Forge.resume()">Laufende Klausur fortsetzen</button><button onclick="Forge.quit()">Verwerfen</button>`
        : Object.entries(EXAMS).map(([k, x]) => `<button onclick="Forge.exam('${k}')">${h(x.name)}</button>`).join("")}</div></div>`;
  }
  function exam(key) { E = { key, i: 0, end: Date.now() + 90 * 60000, a: {} }; saveE(); showQ(); }
  function resume() { E = loadE(); if (E) showQ(); }
  function quit() { if (confirm("Klausur wirklich verwerfen?")) { E = null; saveE(); home(); } }
  function stopTimer() { clearInterval(timer); timer = null; }

  function showQ() {
    R = null; L = null; cur = null; stopTimer();
    const x = EXAMS[E.key], [id, pts] = x.q[E.i], p = step(id);
    const start = p.kind === "code" ? p.start.replace(/^-- .*$/gm, "") : "";
    app.innerHTML = `<div class="hud"><span>${h(x.name)}</span><span id="clock" class="timer"></span></div>
      <div class="row">${x.q.map((q, i) => `<button ${i === E.i ? 'class="ok"' : ""} onclick="Forge.goto(${i})">${i + 1}${E.a[q[0]] !== undefined ? "•" : ""}</button>`).join("")}</div>
      <div class="card"><b>Aufgabe ${E.i + 1}, ${pts} Punkte</b><pre>${h(p.task.replace(/`/g, ""))}</pre>
        <textarea id="ed" class="ed" spellcheck="false" autocapitalize="off" autocorrect="off">${h(E.a[id] !== undefined ? E.a[id] : start)}</textarea></div>
      <div class="row">${E.i + 1 < x.q.length ? `<button onclick="Forge.goto(${E.i + 1})">Weiter</button>` : ""}<button onclick="Forge.submit()">Abgeben</button><button onclick="home()">Pause (Uhr läuft weiter)</button></div>`;
    const ed = $("ed");
    ed.addEventListener("input", () => { E.a[id] = ed.value; saveE(); });
    ed.addEventListener("keydown", e => { if (e.key === "Tab") { e.preventDefault(); ed.setRangeText("  ", ed.selectionStart, ed.selectionEnd, "end"); E.a[id] = ed.value; saveE(); } });
    const tick = () => {
      const left = Math.max(0, E.end - Date.now()), c = $("clock");
      if (c) c.textContent = Math.floor(left / 60000) + ":" + String(Math.floor(left / 1000) % 60).padStart(2, "0");
      if (!left) submit(true);
    };
    timer = setInterval(tick, 1000); tick();
  }
  function gotoQ(i) { E.i = i; saveE(); showQ(); }

  async function submit(force) {
    if (!E || (!force && !confirm("Abgeben?"))) return;
    stopTimer();
    const x = EXAMS[E.key], done_ = E, rows = [];
    app.innerHTML = `<div class="card">Korrigiere...</div>`;
    E = null;
    for (const [id, pts] of x.q) {
      const p = step(id), a = done_.a[id] || "";
      let got = 0, note = "";
      if (p.kind === "code" && a.trim()) {
        if ("norec" in p.s && /\brec\b/.test(a.replace(/\(\*[\s\S]*?\*\)/g, ""))) note = "rec war verboten";
        else {
          const b = await boot(), r = b.ok ? await send(buildProgram(a, p.test), 10000) : b;
          const n = p.test.split("\n").filter(l => l.startsWith("check")).length;
          const ok = (r.out.match(/^PASS /gm) || []).length;
          got = r.ok ? Math.round(pts * ok / n * 2) / 2 : 0;
          note = r.ok ? ok + " von " + n + " Tests" : r.out.slice(0, 600);
        }
      } else if (p.kind === "accept") {
        // Teilpunkte: jede Stelle der Komma-Liste zählt einzeln
        const mine = a.split(",").map(clean);
        const best = Math.max(...p.accept.split("\n").map(line => { const want = line.split(",").map(clean); return want.filter((w, i) => w === mine[i]).length / want.length; }));
        got = Math.round(pts * best * 2) / 2;
      } else if (p.kind !== "code" && p.kind !== "self") got = a.trim() && answerOk(p, a) ? pts : 0;
      else if (p.kind === "self") note = "selbst bewerten";
      rows.push({ p, pts, a, got, note });
    }
    saveE();
    const max = x.q.reduce((s, q) => s + q[1], 0);
    app.innerHTML = `<h1>Korrektur</h1><div class="card"><b id="total"></b><br><small>Punkte kannst du anpassen. Sei bei den selbst bewerteten streng.</small></div>` +
      rows.map((r, i) => `<div class="card"><b>${i + 1}. ${h(r.p.title)}</b> <input type="number" class="pts fillbox" style="width:90px" min="0" max="${r.pts}" step="0.5" value="${r.got}"> von ${r.pts}
        ${r.note ? `<pre>${h(r.note)}</pre>` : ""}<details><summary>Deine Antwort und Lösung</summary><pre>${h(r.a || "(leer)")}</pre>
        <pre>${h(r.p.kind === "code" ? r.p.sol : r.p.kind === "self" ? r.p.self : r.p[r.p.kind].split("\n").pop())}</pre><pre>${h(r.p.why || "")}</pre></details></div>`).join("") +
      `<div class="row"><button onclick="home()">Zur Übersicht</button></div>`;
    const fields = [...document.querySelectorAll(".pts")];
    const sum = () => { const s = fields.reduce((t, f, i) => t + Math.min(rows[i].pts, Math.max(0, +f.value || 0)), 0); $("total").textContent = s + " von " + max + " Punkten (" + Math.round(s / max * 100) + "%)"; };
    fields.forEach(f => f.addEventListener("input", sum)); sum();
    window.scrollTo(0, 0);
  }

  window.Forge = { go, run, skip, hint, solution, selfOk: () => win(cur), exam, resume, quit, goto: gotoQ, submit };

  fetch("path.txt").then(r => { if (!r.ok) throw 0; return r.text(); })
    .then(t => { chapters = parsePath(t); })
    .catch(() => { loadError = "path.txt konnte nicht geladen werden. Über GitHub Pages oder einen lokalen Webserver öffnen."; })
    .finally(() => home());
  home();
})();
