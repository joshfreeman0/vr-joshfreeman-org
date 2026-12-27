/* Tesseract SI training engine (Dec 5 2026). The "model" layer for Tesseract SI Crew Training in Raynham.
   Deterministic, step-aware SI coach: no LLM, no network except loading the module JSON files from /raynham/vr/tsi/.
   - A module = one JSON file in /raynham/vr/tsi/ (listed in /raynham/vr/tsi/modules.json): controls, readouts, ordered steps, faults (with optional
     cascade + "after" step), lesson card, par time. Add a drill by adding a JSON file and listing it; tsi-center.js picks its station by "station".
   - Modes: junior (kids: simpler steps, friendly words, auto hints), standard (hint after a wrong press), crew (cascading faults,
     no auto hints, "Ask SI" decision support counted as a trust-in-automation measure).
   - One fault is injected at a random step per run (crew mode: plus its cascade). Detection time = alarm -> first correct fault action.
   - Objective score: errors, missed steps, time vs par, fault detection time, SI assists. Each run is logged in localStorage
     ('tsi.runs.v1') and can be exported as CSV (download in the browser). Nothing is sent anywhere.
   - Class mode: a roster of first names or crew numbers (no accounts) and a session scoreboard ('tsi.class.v1').
   API: window.TSI = {load(), modules, start(id), press(ctl), skip(), ask(), abort(), rate(kind, v), setMode(m), mode, state, on(fn),
   log: {all, best, csv, download, clear}, cls: {...}, speak(text), mute}. */
(function () {
  'use strict';
  if (window.TSI && window.TSI.engine) return;
  const BASE = '/raynham/vr/tsi/', RUNS = 'tsi.runs.v1', CLS = 'tsi.class.v1', PREF = 'tsi.prefs.v1';
  const ls = {get: (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }};
  const now = () => (window.performance ? performance.now() : Date.now()) / 1000;
  const listeners = [];
  const prefs = Object.assign({mode: 'standard', mute: false}, ls.get(PREF, {}));
  const T = window.TSI = {engine: 2, modules: {}, order: [], state: {phase: 'idle'}, get mode() { return prefs.mode; }, get mute() { return prefs.mute; }};
  const emit = () => { listeners.forEach(f => { try { f(T.state); } catch (e) { console.warn('tsi listener', e); } }); };
  T.on = f => { listeners.push(f); };

  /* ---------- modules ---------- */
  let loading = null;
  T.load = () => loading || (loading = fetch(BASE + 'modules.json?v=1').then(r => r.json()).then(idx => Promise.all(idx.modules.map(f =>
    fetch(BASE + f + '?v=' + (idx.version || 1)).then(r => r.json()).then(m => { T.modules[m.id] = m; return m.id; }).catch(e => { console.warn('tsi module', f, e); return null; }))))
    .then(ids => { T.order = ids.filter(Boolean); emit(); return T.modules; }));
  T.byStation = st => T.order.map(id => T.modules[id]).find(m => m.station === st);
  const ctlLabel = (m, id, jr) => { const c = (m.controls || []).find(c => c.id === id); return c ? (jr && c.jr ? c.jr : c.label) : id; };
  T.ctlLabel = ctlLabel;

  /* ---------- voice: browser speech, female or neutral voice only (the owner: no male guide) ---------- */
  const FEM = /female|woman|samantha|victoria|karen|zira|susan|serena|moira|tessa|fiona|allison|ava|aria|jenny|libby|sonia|natasha|hazel|catherine|nicky|kathy|joanna|salli|kimberly|google us english|google uk english female/i;
  const MALE = /\bmale\b|david|mark|daniel|alex\b|fred|guy|george|ryan|thomas|james|oliver|aaron|arthur|rishi|gordon|lee\b|eddy|reed|rocko|grandpa/i;
  let voice = null;
  function pickVoice() { try { const vs = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)); if (!vs.length) return;
    voice = vs.find(v => FEM.test(v.name) && !/\bmale\b/i.test(v.name.replace(/female/i, ''))) || vs.find(v => !MALE.test(v.name)) || null; } catch (e) {} }
  try { pickVoice(); speechSynthesis.addEventListener('voiceschanged', pickVoice); } catch (e) {}
  T.speak = text => { if (prefs.mute || !text || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(text).replace(/\bpsi\b/g, 'P S I').replace(/\bO2\b/g, 'O 2').replace(/\bCO2\b/g, 'C O 2'));
    if (!voice) pickVoice(); if (voice) u.voice = voice; u.pitch = 1.12; u.rate = prefs.mode === 'junior' ? 0.95 : 1.02; speechSynthesis.speak(u); } catch (e) {} };
  T.setMute = v => { prefs.mute = !!v; ls.set(PREF, prefs); if (prefs.mute) try { speechSynthesis.cancel(); } catch (e) {} emit(); };
  T.setMode = m => { if (!/^(junior|standard|crew)$/.test(m) || T.state.phase === 'run') return; prefs.mode = m; ls.set(PREF, prefs); emit(); };
  T.cycleMode = () => T.setMode({junior: 'standard', standard: 'crew', crew: 'junior'}[prefs.mode]);
  T.MODE_LABEL = {junior: 'Junior Crew', standard: 'Standard', crew: 'Crew (cascading faults)'};

  /* ---------- run ---------- */
  const rnd = n => Math.floor(Math.random() * n);
  function plan(m, mode) {
    const jr = mode === 'junior';
    const steps = m.steps.filter(s => !(jr && s.jr === false)).map(s => ({ctl: s.ctl, say: jr ? (s.junior || s.say) : s.say, kind: 'step'}));
    const faults = m.faults || []; const f = faults[rnd(faults.length)];
    let at = 1 + rnd(Math.max(1, steps.length - 2));   // never before the first step or after the last
    if (f && f.after) { const i = steps.findIndex(s => s.ctl === f.after); if (i >= 0) at = Math.min(steps.length - 1, i + 1); }
    return {steps, fault: f, at};
  }
  function faultSteps(f, mode) { const jr = mode === 'junior'; return f.steps.filter(s => !(jr && s.jr === false)).map(s => ({ctl: s.ctl, say: jr ? (s.junior || s.say) : s.say, kind: 'fault', fid: f.id})); }

  T.start = id => {
    const m = T.modules[id]; if (!m || T.state.phase === 'run') return false;
    const mode = prefs.mode, p = plan(m, mode), jr = mode === 'junior';
    const rd = {}; (m.readouts || []).forEach(r => { rd[r.id] = r.nominal; });
    const trainee = T.cls.on() ? T.cls.current() : '';
    T.state = {phase: 'run', id, m, mode, jr, trainee, queue: p.steps.slice(), done: [], injectAt: p.at, fault: p.fault, faultsRun: [], active: null,
      errors: 0, missed: [], hints: 0, asks: 0, wrongStreak: 0, t0: now(), readouts: rd, alarm: '', msg: '', hint: null, flash: null, last: null};
    const s = T.state;
    const intro = (jr ? (m.juniorScenario || m.scenario) : m.scenario) + ' ' + s.queue[0].say;
    s.msg = s.queue[0].say; T.speak(intro); emit(); return true;
  };
  const cur = () => T.state.queue[0];
  function inject(f, cascade) {
    const s = T.state; const fs = faultSteps(f, s.mode);
    Object.assign(s.readouts, f.effect || {});
    s.active = {id: f.id, title: f.title, t0: now(), detect: null, rec: null, cascade: !!cascade, cause: f.cause, next: f.cascade, note: f.cascadeNote || ''};
    s.faultsRun.push(s.active); s.queue = fs.concat(s.queue);
    s.alarm = (cascade && f.cascadeNote ? f.cascadeNote + ' ' : '') + (s.jr ? (f.jrAlarm || f.alarm) : f.alarm);
    const lead = s.jr ? 'Don\'t worry, we can fix it together. ' : (s.mode === 'crew' ? 'Mission Control is unavailable. You have the call. ' : '');
    s.msg = s.alarm; T.speak(s.alarm + '. ' + lead + fs[0].say);
  }
  function advance() {
    const s = T.state; const done = s.queue.shift(); s.done.push(done); s.wrongStreak = 0; s.hint = null;
    if (done.kind === 'fault' && s.active && s.active.detect == null) s.active.detect = now() - s.active.t0;
    if (s.active && !s.queue.some(q => q.fid === s.active.id)) {   // fault recovered
      s.active.rec = now() - s.active.t0; const f = (s.m.faults || []).find(x => x.id === s.active.id);
      (s.m.readouts || []).forEach(r => { if (f && f.effect && r.id in f.effect) s.readouts[r.id] = r.nominal; });
      const nxt = s.mode === 'crew' && s.active.next && !s.faultsRun.some(x => x.id === s.active.next) ? (s.m.faults || []).find(x => x.id === s.active.next) : null;
      s.alarm = ''; s.active = null;
      if (nxt) { inject(nxt, true); return; }
      if (s.queue.length) { s.msg = (s.jr ? 'You fixed it! Great job. ' : 'Fault recovered. Resume the checklist. ') + s.queue[0].say; T.speak(s.msg); return; }
    }
    const stepsDone = s.done.filter(d => d.kind === 'step').length;
    if (s.fault && !s.faultsRun.length && stepsDone >= s.injectAt) { inject(s.fault, false); return; }
    if (!s.queue.length) return finish();
    s.msg = s.queue[0].say; T.speak((s.jr ? ['Nice!', 'Great!', 'Good job!'][rnd(3)] : 'Check.') + ' ' + s.queue[0].say);
  }
  T.press = ctl => {
    const s = T.state; if (s.phase !== 'run') return; const c = cur(); if (!c) return; s.last = ctl;
    if (ctl === c.ctl) { s.flash = {ctl, ok: true, t: now()}; advance(); emit(); return true; }
    s.errors++; s.wrongStreak++; s.flash = {ctl, ok: false, t: now()};
    const want = ctlLabel(s.m, c.ctl, s.jr), got = ctlLabel(s.m, ctl, s.jr);
    const showHint = s.mode === 'junior' || (s.mode === 'standard' && s.wrongStreak >= 1) || (s.mode === 'crew' && s.wrongStreak >= 3);
    if (showHint) { s.hint = c.ctl; }
    s.msg = s.jr ? 'Oops, that\'s ' + got + '. Try the glowing one: ' + want + '.' : 'Negative, that was ' + got + '. ' + (showHint ? 'You need ' + want + ', highlighted. ' : '') + c.say;
    T.speak(s.msg); emit(); return false;
  };
  T.skip = () => { const s = T.state; if (s.phase !== 'run' || !cur()) return; s.missed.push(ctlLabel(s.m, cur().ctl, false)); s.msg = 'Step skipped and logged as missed.'; advance(); emit(); };
  T.ask = () => { const s = T.state; if (s.phase !== 'run') return; s.asks++; const c = cur();
    const tip = s.active && s.active.cause && !s.jr ? 'SI assessment: ' + s.active.cause : 'Next action: ' + ctlLabel(s.m, c.ctl, s.jr) + '. ' + c.say;
    s.hint = c.ctl; s.msg = tip; T.speak(tip); emit(); };
  T.abort = () => { if (T.state.phase !== 'run') return; T.state = {phase: 'idle', msg: 'Run aborted. Nothing was logged.'}; try { speechSynthesis.cancel(); } catch (e) {} emit(); };
  T.toIdle = () => { T.state = {phase: 'idle'}; emit(); };

  function finish() {
    const s = T.state; const dur = now() - s.t0; const par = s.m.par * (s.jr ? 1.6 : 1);
    const fr = s.faultsRun; const det = fr.length && fr[0].detect != null ? fr[0].detect : null;
    let score = 100 - s.errors * (s.jr ? 2 : 4) - s.missed.length * 8 - Math.min(20, Math.max(0, Math.floor((dur - par) / 5))) - (s.mode === 'crew' ? s.asks * 2 : 0) - (det != null && det > 30 && !s.jr ? 5 : 0);
    score = Math.max(0, Math.min(100, Math.round(score)));
    const grade = s.jr ? (score >= 90 ? '3 stars: Super Crew!' : score >= 70 ? '2 stars: Great Crew!' : '1 star: Keep practicing!') :
      (score >= 90 ? 'GO: flight ready' : score >= 75 ? 'GO with remediation' : 'NO-GO: repeat drill');
    const rec = {ts: new Date().toISOString(), session: T.cls.on() ? T.cls.sessionId() : '', trainee: s.trainee || '', module: s.m.id, title: s.m.title, mode: s.mode,
      duration_s: +dur.toFixed(1), par_s: Math.round(par), steps_total: s.done.length, steps_done: s.done.length - s.missed.length, errors: s.errors,
      missed: s.missed.length, missed_steps: s.missed.join('; '), si_assists: s.asks, faults: fr.map(f => f.id).join('+'),
      fault_detect_s: det == null ? '' : +det.toFixed(1), fault_recover_s: fr.length && fr[fr.length - 1].rec != null ? +fr[fr.length - 1].rec.toFixed(1) : '',
      cascade: fr.some(f => f.cascade) ? 1 : 0, score, grade, workload: '', trust: ''};
    const prevBest = T.log.best(s.m.id, s.mode);
    T.log.add(rec); if (rec.trainee) T.cls.record(rec.trainee, score, s.m.id);
    T.state = {phase: 'debrief', id: s.m.id, m: s.m, mode: s.mode, jr: s.jr, rec, prevBest, newBest: !prevBest || score > prevBest.score, faultsRun: fr};
    const say = s.jr ? 'Mission complete! You scored ' + score + ' points. ' + grade : 'Drill complete. Score ' + score + '. ' + grade + '. Time ' + Math.round(dur) + ' seconds, ' + s.errors + ' errors, ' + s.missed.length + ' missed steps.';
    T.speak(say); emit();
  }
  T.rate = (kind, v) => { const s = T.state; if (s.phase !== 'debrief' || !/^(workload|trust)$/.test(kind)) return; s.rec[kind] = v; T.log.update(s.rec); emit(); };

  /* ---------- local performance log (localStorage only) ---------- */
  const COLS = ['ts', 'session', 'trainee', 'module', 'title', 'mode', 'duration_s', 'par_s', 'steps_total', 'steps_done', 'errors', 'missed', 'missed_steps', 'si_assists',
    'faults', 'fault_detect_s', 'fault_recover_s', 'cascade', 'score', 'grade', 'workload', 'trust'];
  T.log = {
    all: () => ls.get(RUNS, []),
    add: r => { const a = ls.get(RUNS, []); a.push(r); while (a.length > 500) a.shift(); ls.set(RUNS, a); },
    update: r => { const a = ls.get(RUNS, []); const i = a.findIndex(x => x.ts === r.ts && x.module === r.module); if (i >= 0) { a[i] = r; ls.set(RUNS, a); } },
    best: (id, mode) => ls.get(RUNS, []).filter(r => r.module === id && r.mode === mode).sort((a, b) => b.score - a.score || a.duration_s - b.duration_s)[0] || null,
    csv: () => { const q = v => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      return [COLS.join(',')].concat(ls.get(RUNS, []).map(r => COLS.map(c => q(r[c])).join(','))).join('\n') + '\n'; },
    download: () => { try { const b = new Blob([T.log.csv()], {type: 'text/csv'}); const a = document.createElement('a'); a.href = URL.createObjectURL(b);
      a.download = 'tesseract-si-results-' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); return true; } catch (e) { return false; } },
    clear: () => ls.set(RUNS, []), COLS};

  /* ---------- class mode: roster of first names / crew numbers, no accounts ---------- */
  T.cls = {
    get: () => ls.get(CLS, {on: false, roster: [], idx: 0, id: '', scores: {}}),
    on: () => !!T.cls.get().on,
    sessionId: () => T.cls.get().id,
    set: (on, roster) => { const c = T.cls.get(); c.on = !!on; if (roster) { c.roster = roster.map(s => String(s).trim().slice(0, 24)).filter(Boolean); c.idx = 0; c.scores = {}; c.id = 'S' + Date.now().toString(36); }
      if (c.on && !c.roster.length) { c.roster = ['Crew 1', 'Crew 2', 'Crew 3', 'Crew 4']; c.idx = 0; c.scores = {}; c.id = 'S' + Date.now().toString(36); } ls.set(CLS, c); emit(); },
    current: () => { const c = T.cls.get(); return c.roster[c.idx % Math.max(1, c.roster.length)] || ''; },
    next: () => { const c = T.cls.get(); if (!c.roster.length) return; c.idx = (c.idx + 1) % c.roster.length; ls.set(CLS, c); if (T.state.phase === 'debrief') T.state = {phase: 'idle'}; emit(); },
    record: (name, score, mod) => { const c = T.cls.get(); const k = name; const e = c.scores[k] || {best: 0, runs: 0}; e.runs++; e.best = Math.max(e.best, score); e.last = mod; c.scores[k] = e; ls.set(CLS, c); },
    board: () => { const c = T.cls.get(); return c.roster.map(n => ({name: n, best: (c.scores[n] || {}).best || 0, runs: (c.scores[n] || {}).runs || 0})).sort((a, b) => b.best - a.best); }};
})();
