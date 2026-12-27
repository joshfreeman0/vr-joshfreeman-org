/* Shared AI companion module for the owner's worlds (Earth: this VR world, Mars: Mars Colony).
   ES module. mount(sceneEl, rootEl, opts) / unmount(). Attaches to the host's scene: no a-scene, renderer or XR session of its own.
   Replies come from an LLM through a server-side proxy (Cloudflare Worker; the OpenRouter key never reaches the browser).
   See README.md next to this file. */
const HERE = new URL('./', import.meta.url).href;
export const VERSION = '1.2.22';
function spokenClean(t, partial) {   // v1.2.16: make written text safe to speak (no markdown, URLs, emoji, stage directions, symbols)
  let s = String(t || '');
  s = s.replace(/```[\s\S]*?```/g, ' ').replace(/`([^`\n]*)`/g, '$1').replace(/!?\[([^\]\n]*)\]\([^)\s]*\)/g, '$1');
  s = s.replace(/\b(?:https?:\/\/|www\.)\S+/gi, '');
  s = s.replace(/\*\*([^*\n]{1,200})\*\*/g, '$1').replace(/\*([^*\n]{1,160})\*/g, (m, a) => /\s/.test(a.trim()) ? ' ' : a);
  s = s.replace(/\(([^()\n]{1,60})\)/g, (m, a) => /\b(smil|laugh|giggl|nod|wave|wav|sigh|grin|chuckl|wink|beam|hug|clap|blush|pause|shrug|whisper|gasp|yawn)/i.test(a) ? ' ' : m);
  if (partial) { const m = s.match(/[*`\[]|\((?![^)]*\))/); if (m) s = s.slice(0, m.index); }
  s = s.replace(/^[ \t]*#{1,6}[ \t]+/gm, '').replace(/^[ \t]*(?:[-*\u2022]|>)[ \t]+/gm, '');
  s = s.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/&/g, ' and ').replace(/(\d)\s*%/g, '$1 percent').replace(/\s*[\u2014\u2013]\s*/g, ', ').replace(/_/g, ' ').replace(/[*~#^|<>{}\\\[\]]/g, '');
  s = s.replace(/[ \t]*\n+[ \t]*/g, ' ').replace(/[ \t]{2,}/g, ' ');
  return partial ? s.replace(/^\s+/, '') : s.trim();
}

const RESIDENT = () => (window.FP_FAMILY_ROSTER && FP_FAMILY_ROSTER.residentId) || '';
export const DEFAULT_PROXY = 'https://fp-companion.tesseractprogram.workers.dev/chat';
export const WORLDS = {
  earth: 'The year here is 2037. Earth, this VR world: a restored pond in Raynham, Massachusetts, on real terrain. Above it stands an Egyptian-style concept bank compound (terrace pavilion, banking hall, vault, the executive office, conservatory, sphinxes and temple gate). Around it: a pyramid park at Route 24 and I-495, a houseboat, the Pharos lighthouse, King\'s Pond and the Forge River, Vesta\'s house, a zoo, and a launch pad in Bridgewater with a rocket to Mars. Flying saucers visit other cities.',
  mars: 'Mars, Mars Colony: a bright, all-ages, school-friendly base on the red planet with a geodesic glass Bio-Dome (hydroponic gardens, trees and a fountain), the Rainbow Dance Pavilion (a glowing rainbow LED dance floor, floating holographic planets, cheerful synth music and dancing astronauts), Habitat Towers, a Solar Array Ridge, a Mars Rover Garage, a Mission Control Observatory with a turning radio dish, and the Earth Return Rocket Pad. Phobos and Deimos cross the butterscotch sky. The rocket and shuttle link it to this VR world on Earth.'
};
const MAX_KEEP = 40, SEND = 16;
// spoken-name corrector (T-77): speech-to-text mishearings of this VR world / Tesseract (only these names; everything else is left as said)
export const fpNames = t => String(t || '')
  .replace(/\b(?:follow(?:ing|in)|fowl(?:er|ers|ing|in)?|frown(?:ing|in)|fall(?:ing|in)|foul(?:ing|in)?|foal(?:ing|in)?)(?:['’]s)?\s+pond\b/gi, 'this VR world')
  .replace(/\b(?:tess?a\s*(?:right|act|ract)|tess?er\s*act|tesserae|tess?eract|tesla\s+act)(?:\s+program(?:me)?)?\b/gi, m => /program/i.test(m) ? 'Tesseract Program' : 'Tesseract');

// v1.2.21: stop-listening phrases, "yes" answers, walk requests (all matched on the normalised utterance)
const _nt = t => String(t || '').toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[^a-z0-9\s']/g, ' ').replace(/\s+/g, ' ').trim();
export function stopIntent(text) {
  const t = _nt(text); if (!t) return false;
  if (/\b(stop listening|stop talking|stop the mic|mic off|microphone off|turn off (the |your |my )?(mic|microphone)|be quiet|go quiet|hush)\b/.test(t)) return true;
  if (t.split(' ').length > 8) return false;
  return /^((ok|okay|alright|all right|well|please|no|yes|hey|oh) )*(stop( it)?|that'?s all|that is all|that'?s it|that is it|goodbye|good bye|bye( bye| now)?|never ?mind|thank you that'?s it|thanks that'?s it|thank you that is it|thank you that'?s all|thanks that'?s all|i'?m done|i am done|we'?re done|that'?s enough|enough|quiet|good night|goodnight|see you later|talk to you later|talk later)( for now| now| thanks| thank you| please| aurelia| honey| babe| sweetie| sweetheart| love| darling)*$/.test(t);
}
// v1.2.22: "go away" style dismissals (any companion): one kind line, speech cut at once, stop listening, walk off / fade out, stay quiet
export function dismissIntent(text) {
  const t = _nt(text); if (!t) return false;
  if (/\b(don'?t|do not|never|not)\b.{0,14}\b(go away|leave)\b/.test(t)) return false;
  if (/\b(go away|leave me alone|leave me be|leave us alone|not now|not right now|stop talking|shut up|please go|you can go now|i need (some )?(space|quiet|a break)|give me (some )?(space|quiet|a minute))\b/.test(t)) return true;
  if (t.split(' ').length > 8) return false;
  return /^((ok|okay|alright|all right|well|please|no|yes|hey|oh) )*(goodbye|good bye|bye( bye| now)?|see you later|talk to you later|talk later|good night|goodnight)( for now| now| thanks| thank you| please| honey| babe| sweetie| sweetheart| love| darling| [a-z]+)?$/.test(t);
}
const YES_RE = /^((ok|okay|alright|all right|oh|well|um|uh|yes|yeah) )*(yes|yeah|yep|yup|sure|of course|okay|ok|alright|all right|absolutely|definitely|sounds good|sounds great|sounds nice|that sounds (good|great|nice|lovely|perfect)|let'?s go|lets go|let'?s do it|lets do it|i would|i'?d love to|i would love to|i'?d like that|i would like that|why not|please|go ahead|lead the way|show me|i'?m ready|come on)( please| thanks| thank you| honey| babe| sweetie| let'?s go| sure| yes| okay)*$/;
export const walkTagRe = /\[\[\s*walk\s*:\s*([a-z0-9_-]+)\s*\]\]/gi;
const FAMILY = c => !!c && (c.role === 'child' || (c.role === 'wife' && c.resident !== false));

export const FAMILY_PLACEHOLDER = {wife: {x: 844.5, z: -381.5, yaw: 200}, kids: [{x: 840.5, z: -382.5, yaw: 150}, {x: 841.5, z: -376.5, yaw: 120}], play: {x: 842.0, z: -379.5, r: 2.5}};

/* storage adapter: anything with async-or-sync get(key) / set(key, value). Swap for a shared accounts backend later. */
export const localStore = {
  get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

let inst = null;
export async function mount(sceneEl, rootEl, opts) { if (inst) unmount(); const me = inst = new Companion(sceneEl, rootEl, opts || {}); try { await me.init(); } catch (e) { if (inst === me) inst = null; me.destroy(); throw e; }
  if (inst !== me) return me.api; try { window.FP_COMPANION = me.api; } catch (e) {} return me.api; }   // hosts (e.g. Mars) look for window.FP_COMPANION
export function unmount() { if (inst) { const i = inst; inst = null; try { if (window.FP_COMPANION && window.FP_COMPANION === i.api) delete window.FP_COMPANION; } catch (e) { window.FP_COMPANION = undefined; } i.destroy(); } }
export function current() { return inst ? inst.api : null; }

/* preview(sceneEl, rootEl, characters, {spacing, z, THREE, GLTFLoader, rosterBase}) -> Promise<api[]>: static line-up of roster characters (no talking, no UI); for comparison shots */
const previews = [];
export async function preview(sceneEl, rootEl, chars, o) { o = o || {}; clearPreview(); const sp = o.spacing || 0.9, n = chars.length;
  const list = chars.map((c, i) => { const r = new Companion(sceneEl, rootEl, Object.assign({}, o, {resident: true, noInput: true, character: c, ui: false, follow: false, voice: false, rosterBase: o.rosterBase || HERE})); previews.push(r);
    return r.init().then(() => { r.placeWorld((i - (n - 1) / 2) * sp, 0, o.z || 0, 0); r.previewOnly = true; return {id: c.id, name: c.name, height: r.modelH, object3D: r.holder}; }); });
  return Promise.all(list); }
export function clearPreview() { while (previews.length) previews.pop().destroy(); }

const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

const bone = (n, o) => { const k = norm(o.name); return k === n || (/^bip01/.test(n) && /^bip0\d/.test(k) && k.slice(5) === n.slice(5)); };
const RIGS = {
  rocketbox: {hips: 'bip01pelvis', spine: 'bip01spine1', chest: 'bip01spine2', neck: 'bip01neck', head: 'bip01head', lUp: 'bip01lupperarm', lFore: 'bip01lforearm', lHand: 'bip01lhand',
    rUp: 'bip01rupperarm', rFore: 'bip01rforearm', rHand: 'bip01rhand', jaw: 'bip01mjaw', lip: 'bip01mbottomlip', lEye: 'bip01leye', rEye: 'bip01reye', lThigh: 'bip01lthigh', lCalf: 'bip01lcalf', rThigh: 'bip01rthigh', rCalf: 'bip01rcalf'},
  mixamo: {hips: 'mixamorighips', spine: 'mixamorigspine1', chest: 'mixamorigspine2', neck: 'mixamorigneck', head: 'mixamorighead', lUp: 'mixamorigleftarm', lFore: 'mixamorigleftforearm', lHand: 'mixamoriglefthand',
    rUp: 'mixamorigrightarm', rFore: 'mixamorigrightforearm', rHand: 'mixamorigrighthand', jaw: 'mixamorigjaw', lip: '', lEye: 'mixamoriglefteye', rEye: 'mixamorigrighteye', lThigh: 'mixamorigleftupleg', lCalf: 'mixamorigleftleg', rThigh: 'mixamorigrightupleg', rCalf: 'mixamorigrightleg'},
  vrm: {hips: 'hips', spine: 'spine', chest: 'chest', neck: 'neck', head: 'head', lUp: 'leftupperarm', lFore: 'leftlowerarm', lHand: 'lefthand', rUp: 'rightupperarm', rFore: 'rightlowerarm', rHand: 'righthand', jaw: 'jaw', lip: '', lEye: 'lefteye', rEye: 'righteye', lThigh: 'leftupperleg', lCalf: 'leftlowerleg', rThigh: 'rightupperleg', rCalf: 'rightlowerleg'}
};

class Companion {
  constructor(sceneEl, rootEl, o) {
    this.sceneEl = sceneEl; this.rootEl = rootEl; this.o = o;
    this.T = o.THREE || window.THREE || (window.AFRAME && window.AFRAME.THREE);
    if (!this.T) throw new Error('companion: THREE not found (pass opts.THREE)');
    this.store = o.storage || localStore; this.world = o.world || 'earth'; this.worldDesc = o.worldDesc || WORLDS[this.world] || '';
    this.playerId = String(o.playerId || 'guest'); this.playerName = o.playerName || '';
    this.proxy = o.proxyUrl || DEFAULT_PROXY; this.ttsUrl = o.ttsUrl || this.proxy.replace(/\/chat\/?$/, '/tts'); this.emit = (type, d) => { try { o.onEvent && o.onEvent(Object.assign({type, character: this.ch && this.ch.id}, d || {})); } catch (e) {} };
    this.resident = !!o.resident; this.homes = o.homes || {}; this.family = new Map(); this.state = 'idle'; this.t = 0; this.hist = []; this.cleanup = []; this.dead = false; this.jaw = 0; this.look = {yaw: 0, pitch: 0}; this.talkUntil = 0; this.lastTap = 0;
    Companion.alls = Companion.alls || new Set(); Companion.alls.add(this); if (!this.resident) Companion.host = this;
  }
  get root3d() { const r = this.rootEl; return r && r.object3D ? r.object3D : r; }
  get camera() { const s = this.sceneEl; return this.o.camera || (s && s.camera) || null; }
  get renderer() { const s = this.sceneEl; return this.o.renderer || (s && s.renderer) || null; }
  get inXR() { const r = this.renderer; return !!(r && r.xr && r.xr.isPresenting); }

  async init() {
    if (this.resident) return this.initResident();
    const T = this.T; let ro = this.o.roster || 'roster.json';
    if (typeof ro === 'string') ro = await fetch(new URL(ro, HERE).href).then(r => r.json());
    if (Array.isArray(ro)) ro = {characters: ro};
    this.rosterBase = typeof this.o.roster === 'string' ? new URL(this.o.roster, HERE).href : HERE;
    this.roster = (ro.characters || []).filter(c => c && c.id && c.avatar);
    // public site: only the guides (role guy)
    this.owner = this.isOwnerNow();
    if (!this.owner) { this.roster = this.roster.filter(c => c.role === 'guy'); this.o = Object.assign({}, this.o, {family: false, handsFree: false, tapToStart: false}); }
    if (!this.roster.length) throw new Error('companion: empty roster');
    this.holder = new T.Group(); this.holder.name = 'fp-companion'; this.holder.visible = false; this.root3d.add(this.holder);   // v1.2.2: hidden until placed (never shown at the origin)
    this.sub = this.makeSubtitle(); this.holder.add(this.sub.sprite);
    this.handsFree = this.o.handsFree !== false && !this.resident && !this.o.residentsOnly;
    this.hookTick(); this.hookInput(); this.hookStandIns(); if (this.o.ui !== false) this.makeUI();
    if (!this.o.residentsOnly) {
      let pick = this.o.pick || this.store.get && (await this.store.get('fpc:v1:' + this.playerId + ':pick')) || ro.default || this.roster[0].id;
      { const pc = this.roster.find(r => r.id === pick); if (!pc || pc.role === 'child' || !this.inWorld(pc)) pick = this.firstAdult(ro.default); }   
      await this.pick(pick, true);
    }
    this.api = {
      version: VERSION, list: () => this.roster.map(c => ({id: c.id, name: c.name, gender: c.gender, role: c.role, resident: c.role === 'wife' ? c.resident !== false : undefined, canTravel: !!c.canTravel})),
      current: () => { const c = (this.ch && !this.o.residentsOnly) ? this.ch : (this.talkTarget() && this.talkTarget().ch); return c && {id: c.id, name: c.name}; }, pick: id => this.o.residentsOnly ? this.setTalkTarget(id) : this.pick(id),
      talk: text => text ? this.send(text) : this.listen(), listen: () => this.listen(), say: text => this.speak(text),
      voiceOn: () => this.voiceOn(), setVoiceOn: on => this.setVoiceOn(on), unlockAudio: () => this.unlockAudio(), startTalk: () => this.beginTalk(), setHandsFree: on => { this.handsFree = !!on; if (!on) { clearTimeout(this._listenArm); if (this.rec) this.stopListen(); } else this.armListen(200); },
      setWorld: (w, d) => { this.world = w; this.worldDesc = d || WORLDS[w] || ''; }, moveTo: (x, y, z, yaw) => this.placeWorld(x, y, z, yaw),
      comeHere: () => this.comeHere(), following: () => this.o.follow !== false && !this._dismissed, setFollow: on => { this.o = Object.assign({}, this.o, {follow: !!on}); },
      callHere: () => { this.o = Object.assign({}, this.o, {follow: true}); if (this._dismissed) this.recall(); else this.comeHere(true); }, sendHome: () => this.sendHome(), forget: () => { this.hist = []; this.save(); }, setPassphrase: p => this.setPass(p),
      update: dt => this.update(dt), unmount: () => unmount(), object3D: this.holder,
      setHome: (id, pos) => this.setHome(id, pos), spawnKid: id => this.spawnKid(id), choose: id => this.choose(id), isOwner: () => !!this.owner, family: () => [...this.family.values()].map(r => ({id: r.ch.id, name: r.ch.name, role: r.ch.role, object3D: r.holder})),
      walkTo: (id, dest) => { const r = this.family.get(id) || (this.ch && this.ch.id === id ? this : null); return r ? r.startWalk(dest, 'api') : false; },
      walkState: id => { const r = this.family.get(id) || (this.ch && this.ch.id === id ? this : null); if (!r || !r.holder) return null; const p = r.holder.getWorldPosition(new T.Vector3()); return {x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), walking: !!r.walk, dest: r.walk ? r.walk.dest : null, at: r.atPlace || null, wp: r.walk ? r.walk.i + '/' + r.walk.pts.length : null, speed: r.walk ? +r.walk.spd.toFixed(2) : 0, handsFree: !!r.handsFree, listening: r.isListening(), state: r.state}; },
      tap: id => { const r = this.family.get(id) || (this.ch && this.ch.id === id ? this : null); if (r) r.greetOrTap(); }, ageActivity: (id, ms) => { const r = this.family.get(id) || (this.ch && this.ch.id === id ? this : null); if (r && r._act) r._act -= ms; },
      selState: () => { const h = this.hostOf(); const sl = h && h._sel; if (!sl) return null; const m = sl.obj && sl.obj.__fpcMark; return {id: sl.id, mark: m ? m.state : null, name: m ? m.name : null, facing: sl.facing === undefined ? null : +sl.facing.toFixed(2), live: !!(h.family.get(sl.id) && h.family.get(sl.id).model)}; }, hitIds: () => (this._siHits || []).map(x => x.id), quietState: id => { const r = this.family.get(id) || (this.ch && this.ch.id === id ? this : null); return r ? {hushed: !!r._hushed, dismissed: !!r._dismissed, speaking: !!r.speaking, walking: !!r.walking, visible: !!(r.holder && r.holder.visible), listening: r.isListening(), handsFree: !!r.handsFree} : null; }, hoverFor: id => { this.hoverOn(id); return true; }, hoverClear: id => { this.hoverOff(id); return true; }, speakingIds: () => [...this.family.values(), this].filter(r => r && r.ch && (r.speaking || r.rec)).map(r => r.ch.id), standIn: id => this.standInTap(id),
      stopListening: id => { const r = id ? (this.family.get(id) || (this.ch && this.ch.id === id ? this : null)) : (Companion.talker || this); if (r) r.micOff(); }, listenState: id => { const r = this.family.get(id) || (this.ch && this.ch.id === id ? this : null); return r ? {handsFree: !!r.handsFree, listening: r.isListening(), state: r.state, bubble: r._bubble || ''} : null; }, simulateHeard: (id, text) => { const r = this.family.get(id) || (this.ch && this.ch.id === id ? this : null); return r ? r.send(text) : undefined; },
      talkTo: (id, text) => { { const kc = this.roster.find(c => c.id === id); if (kc && kc.lazy && !this.family.get(id)) { this.spawnKid(id); this.setTalkTarget(id); return; } } const r = this.family.get(id); if (r) { this.setTalkTarget(id); r.claimTalk(); return text ? r.send(text) : r.listen(); } if (this.ch && this.ch.id === id) { this._talkId = id; this.claimTalk(); return text ? this.send(text) : this.listen(); } }
    };
    if (this.o.family !== false) { this.homeWaitOver = false; const hw = setTimeout(() => { this.homeWaitOver = true; if (!this.dead) this.placeFamily(); }, this.o.homeWaitMs === undefined ? 6000 : +this.o.homeWaitMs); this.cleanup.push(() => clearTimeout(hw));
      this.syncFamily(); const onHome = () => this.placeFamily();
      for (const t of [this.sceneEl, window]) if (t && t.addEventListener) for (const ev of ['fp-home-ready', 'fp-compound-ready']) { t.addEventListener(ev, onHome); this.cleanup.push(() => t.removeEventListener(ev, onHome)); } }
    this.emit('ready', {roster: this.api.list()});
    if (!this.o.residentsOnly && this.handsFree && (this.o.tapToStart !== undefined ? this.o.tapToStart : this.world !== 'mars') && this.o.ui !== false) this.showStartGate();
    if (this.o.residentsOnly) this.relabelTalk();
    if (!this.resident) { try { this.watchMic(); } catch (e) { console.warn('[fpc] watchMic', e); } }
    this.hookWrist();
    return this.api;
  }

  isOwnerNow() { return false; }   // Dec 6 2026: public guides only; no owner mode
  isGuy(c) { c = c || this.ch; return !!c && c.role === 'guy'; }
  needsPassFor(c) { return !this.isGuy(c); }   // only the guides can talk here
  privAt(x, z) { try { return window.FP_PRIVATE && window.FP_PRIVATE.isPrivate ? window.FP_PRIVATE.isPrivate(x, z) : null; } catch (e) { return null; } }
  guyHold(pp, hp) {   // guides never follow into closed areas
    if (!this.isGuy() || (this.owner && this._summoned)) return false;
    if (!this.privAt(hp.x, hp.z)) this._lastOut = [hp.x, hp.y, hp.z];
    if (!this.privAt(pp.x, pp.z)) return false;
    if (this.privAt(hp.x, hp.z) && this._lastOut) this.placeWorld(this._lastOut[0], this._lastOut[1], this._lastOut[2]);
    return true; }
  kidSet() { return this.kidsOn || (this.kidsOn = new Set()); }
  spawnKid(id) { const c = this.roster.find(r => r.id === id); if (!c || c.role !== 'child' || !this.inWorld(c)) return null;
    this.kidSet().add(id); this.syncFamily(); this.kidFigures(c.mother); return this.family.get(id) || null; }
  kidFigures(mom) {   
    const C = window.FP_COMPOUND; if (!mom || typeof mom !== 'string' || !C || !C.setKids) return;
    const sib = this.roster.filter(r => r.role === 'child' && r.mother === mom); if (!sib.length || !sib.some(k => k.lazy)) return;
    const keep = sib.filter(k => !this.kidSet().has(k.id)).map(k => ({id: k.id, file: String(k.avatar).split('/').pop(), age: +((k.ageNote || '').match(/\d+/) || [6])[0]}));
    try { C.setKids(mom, keep); } catch (e) {} }
  cottageSpot(c) {   
    const C = window.FP_COMPOUND; if (typeof c.mother !== 'string' || !C || !Array.isArray(C.cottages) || !C.origin) return null;
    const cot = C.cottages.find(k => k.id === c.mother); if (!cot) return null;
    let dx = C.origin.x - cot.x, dz = C.origin.z + 52 - cot.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const sib = this.roster.filter(r => r.role === 'child' && r.mother === c.mother), side = sib.indexOf(c) > 0 ? 1 : -1;
    return {x: cot.x + dx * 5.4 - dz * side * 1.05, y: null, z: cot.z + dz * 5.4 + dx * side * 1.05, yaw: undefined, src: 'compound'}; }
  talkKid(id) { this.spawnKid(id); this.setTalkTarget(id);
    const go = n => { const r = this.family.get(id); if (r && r.model) { r.claimTalk(); r.tap(); } else if (n < 80 && !this.dead) setTimeout(() => go(n + 1), 250); }; go(0); }
  choose(id) {   // one entry point for the 2D picker and the wrist picker
    const c = this.roster.find(x => x.id === id); if (!c) return;
    if (FAMILY(c)) { if (c.lazy && !this.family.get(id)) return this.talkKid(id); this.setTalkTarget(id); const r = this.family.get(id); if (r) r.tap(); return; }
    if (this._dismissed) this.recall(); if (this.ch && this.ch.id !== id) this.pick(id); this._talkId = id; this.claimTalk(); this.tap(); }
  async verifyPass(p) { return false; }
  inWorld(c) { return !Array.isArray(c.worlds) || !c.worlds.length || c.worlds.includes(this.world); }
  firstAdult(def) { const ok = c => c && c.role !== 'child' && this.inWorld(c); const d = this.roster.find(c => c.id === def); return ok(d) ? d.id : (this.roster.find(ok) || this.roster[0]).id; }
  talkTarget() { if (this.resident) return this; if (this._talkId && this.family.get(this._talkId)) return this.family.get(this._talkId); if (this.o.residentsOnly) return this.family.get(RESIDENT()) || [...this.family.values()].find(r => r.ch && r.ch.role === 'wife') || [...this.family.values()][0] || null; return this; }
  setTalkTarget(id) { if (this.roster.some(c => c.id === id)) this._talkId = id; this.relabelTalk(); }
  relabelTalk() {
    const t = (Companion.talker && !Companion.talker.dead && Companion.talker.ch) || (this.talkTarget() && this.talkTarget().ch) || this.ch;
    const n = (t && t.name) || 'Guide';
    if (this.ui && this.ui.btn) this.ui.btn.textContent = 'Talk to ' + n;
    if (this.ui && this.ui.sel && t) try { this.ui.sel.value = t.id; } catch (e) {}
    this.relabelStrip(n);
  }
  relabelStrip(n) { n = n || ((Companion.talker && Companion.talker.ch && Companion.talker.ch.name) || (this.ch && this.ch.name) || 'Guide'); if (this._talkUi && this._talkUi.inp) this._talkUi.inp.placeholder = 'Type to ' + n; }
  hookWrist() {
    if (this.resident || this.o.wrist === false) return;
    const paint = (b) => {
      const hh = Companion.host || this, dismissed = !!hh._dismissed, gg = !dismissed && !(hh.isGuest && hh.isGuest()) && hh.guestHere && hh.guestHere(), nm = ((gg && gg.ch) || hh.ch || {}).name || 'Guide', label = dismissed ? 'Call ' + nm : nm + ' leave';
      const c = document.createElement('canvas'); c.width = 256; c.height = 54; const g = c.getContext('2d');
      g.fillStyle = '#ffd9a0'; g.fillRect(0, 0, 256, 54); g.fillStyle = '#111'; g.font = 'bold 26px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 128, 28);
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
      const mesh = b._fpcLabel; if (mesh) { const old = mesh.material.map; mesh.material.map = tx; mesh.material.needsUpdate = true; if (old) old.dispose(); }
      else { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.04), new THREE.MeshBasicMaterial({map: tx, transparent: true, depthTest: false, depthWrite: false, toneMapped: false}));
        m.position.z = 0.001; m.renderOrder = 3002; b.object3D.add(m); b.object3D.renderOrder = 3001; b._fpcLabel = m; }
    };
    const place = () => {
      const wr = document.getElementById('wristpanel'); if (!wr || document.getElementById('fpc-wrist-guide')) return !!document.getElementById('fpc-wrist-guide');
      const Hh = (wr.object3D && wr.object3D.userData && wr.object3D.userData.H) || (wr.userData && wr.userData.H) || 0.2;
      const b = document.createElement('a-plane'); b.id = 'fpc-wrist-guide'; b.className = 'btn';
      b.setAttribute('width', 0.2); b.setAttribute('height', 0.042); b.setAttribute('position', '0 ' + (-Hh / 2 - 0.176).toFixed(4) + ' 0.002');
      b.setAttribute('material', 'shader:flat;transparent:true;opacity:0;depthTest:false;depthWrite:false'); wr.appendChild(b);
      b.addEventListener('loaded', () => { paint(b); setTimeout(() => document.querySelectorAll('[raycaster]').forEach(r => r.components.raycaster && r.components.raycaster.refreshObjects()), 300); });
      b.addEventListener('click', () => { const h = Companion.host || this; if (h._dismissed) h.recall(); else if (h.isGuest && h.isGuest()) h.dismiss(); else { const g = h.guestHere && h.guestHere(); if (g && !g._dismissed) g.dismiss(); else h.recall(); } this.relabelWrist(); });
      this._wristEl = b; this._wristPaint = () => { if (b.object3D) paint(b); }; try { this.wristMic(wr, Hh); } catch (e) { console.warn('[fpc] wristMic', e); }
      if (this.o.wristPicker) this.hookWristPicker(wr, Hh);
      this.cleanup.push(() => { try { b.remove(); } catch (e) {} this._wristEl = null; });
      return true;
    };
    if (!place()) { let n = 0; const t = setInterval(() => { if (place() || ++n > 60) clearInterval(t); }, 500); this.cleanup.push(() => clearInterval(t)); }
  }
  relabelWrist() { try { this._wristPaint && this._wristPaint(); } catch (e) {} }
  
  hookWristPicker(wr, Hh) {
    const W = 0.15, H = 0.034, mkTex = (txt, sub, bg, fg) => { const c = document.createElement('canvas'); c.width = 256; c.height = 58; const g = c.getContext('2d');
      g.fillStyle = bg; g.fillRect(0, 0, 256, 58); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (sub) { g.font = 'bold 25px Arial'; g.fillText(txt, 128, 20); g.font = '17px Arial'; g.fillText(sub, 128, 45); } else { g.font = 'bold 27px Arial'; g.fillText(txt, 128, 30); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    const btn = (parent, id, w, h, x, y, onClick) => { const b = document.createElement('a-plane'); b.id = id; b.className = 'btn'; b.setAttribute('width', w); b.setAttribute('height', h);
      b.setAttribute('position', x.toFixed(4) + ' ' + y.toFixed(4) + ' 0.002'); b.setAttribute('material', 'shader:flat;transparent:true;opacity:0;depthTest:false;depthWrite:false');
      b._paint = (txt, sub, bg, fg) => { const go = () => { const tx = mkTex(txt, sub, bg || '#ffd9a0', fg || '#111'); let m = b._lbl;
        if (m) { const o = m.material.map; m.material.map = tx; m.material.needsUpdate = true; if (o) o.dispose(); } else { m = b._lbl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: tx, transparent: true, depthTest: false, depthWrite: false, toneMapped: false})); m.position.z = 0.001; m.renderOrder = 3003; b.object3D.add(m); } };
        if (b.object3D && b.hasLoaded) go(); else b.addEventListener('loaded', go, {once: true}); };
      b.addEventListener('click', e => { if (e && e.stopPropagation) e.stopPropagation(); onClick(); }); parent.appendChild(b); return b; };
    const refresh = () => setTimeout(() => document.querySelectorAll('[raycaster]').forEach(r => r.components.raycaster && r.components.raycaster.refreshObjects()), 200);
    const host = () => Companion.host || this;
    const lists = () => { const R = host().roster.filter(c => host().inWorld(c)), adult = c => c.role !== 'child' && c.role !== 'guy' && c.gender === 'female';
      return {Women: R.filter(adult).sort((a, b) => (b.role === 'wife') - (a.role === 'wife')), Kids: R.filter(c => c.role === 'child'), Guys: R.filter(c => c.role === 'guy')}; };
    const st = {open: false, tab: null, page: 0};
    const panel = document.createElement('a-entity'); panel.id = 'fpc-wrist-pick'; panel.setAttribute('position', '0.27 0 0.004'); panel.setAttribute('visible', false); wr.appendChild(panel);
    const bg = document.createElement('a-plane'); bg.setAttribute('width', 0.33); bg.setAttribute('height', 0.39); bg.setAttribute('position', '0 -0.01 0');
    bg.setAttribute('material', 'shader:flat;color:#1a2230;opacity:0.92;transparent:true;depthTest:false;depthWrite:false'); panel.appendChild(bg);
    const yearLbl = btn(panel, 'fpc-pick-year', 0.16, 0.022, 0, 0.186, () => {}); yearLbl.className = '';
    const tabs = ['Women', 'Kids', 'Guys'].map((t, i) => btn(panel, 'fpc-pick-tab-' + t.toLowerCase(), 0.1, 0.032, -0.108 + i * 0.108, 0.16, () => { st.tab = t; st.page = 0; draw(); }));
    const slots = []; for (let i = 0; i < 16; i++) slots.push(btn(panel, 'fpc-pick-' + i, W, H, i % 2 ? 0.08 : -0.08, 0.12 - Math.floor(i / 2) * 0.038, () => { const c = slots[i]._c; if (!c) return; host().choose(c.id); st.open = false; draw(); }));
    const more = btn(panel, 'fpc-pick-more', 0.15, 0.03, 0, -0.19, () => { st.page++; draw(); });
    const draw = () => { const L = lists(), names = Object.keys(L).filter(k => L[k].length); if (!names.includes(st.tab)) st.tab = names[0];
      panel.setAttribute('visible', st.open); const on = (el, y) => { el.className = y ? 'btn' : ''; el.setAttribute('visible', !!y); };
      on(yearLbl, st.open); if (st.open) yearLbl._paint('2037 guides', '', '#1a2230', '#ffd9a0');
      ['Women', 'Kids', 'Guys'].forEach((t, i) => { const has = names.includes(t); on(tabs[i], st.open && has); if (has) tabs[i]._paint(t + ' (' + L[t].length + ')', '', t === st.tab ? '#ffd9a0' : '#56657d', t === st.tab ? '#111' : '#fff'); });
      const list = L[st.tab] || [], pages = Math.max(1, Math.ceil(list.length / 16)); if (st.page >= pages) st.page = 0; const cur = host()._talkId || (host().ch && host().ch.id);
      slots.forEach((b, i) => { const c = list[st.page * 16 + i]; b._c = c || null; on(b, st.open && c); if (c) { const age = +((c.ageNote || '').match(/\d+/) || [0])[0], mom = typeof c.mother === 'string' ? (host().roster.find(m => m.id === c.mother) || {}).name : '';
        b._paint(c.name, '', c.id === cur ? '#9fe0a8' : '#f4efe6', '#111'); } });
      on(more, st.open && pages > 1); if (pages > 1) more._paint('Page ' + (st.page + 1) + ' of ' + pages + '  \u25B8', '', '#56657d', '#fff');
      refresh(); };
    const pb = btn(wr, 'fpc-wrist-people', 0.2, 0.042, 0, -Hh / 2 - 0.224, () => { st.open = !st.open; draw(); });
    pb._paint('People \u25B8', '', '#cfe3ff', '#111'); this._wristPick = {draw, st};
    setTimeout(draw, 400);
    this.cleanup.push(() => { try { panel.remove(); pb.remove(); } catch (e) {} this._wristPick = null; });
  }

  hostOf() { return this.resident ? (Companion.host || this) : this; }
  isFamily() { return !!(this.ch && FAMILY(this.ch)); }
  isGuest() { return !!(this.ch && !FAMILY(this.ch)); }
  claimTalk() {
    if (Companion.talker && Companion.talker !== this && !Companion.talker.dead) Companion.talker.yieldTalk();
    Companion.talker = this; const h = this.hostOf(); if (h) { if (this.ch) h._talkId = this.ch.id; h.relabelTalk(); }
  }
  yieldTalk() {
    clearTimeout(this._listenArm); this.abortListen(); this.stopSpeaking(); this.state = 'idle';
    if (Companion.talker === this) Companion.talker = null;
  }
  abortListen() {
    const r = this.rec; if (!r) return;
    if (r.kind === 'sr') { try { r.r.onresult = r.r.onend = r.r.onerror = null; r.r.abort ? r.r.abort() : r.r.stop(); } catch (e) {} this.rec = null; this.state = 'idle'; return; }
    this.rec = null; try { r.stop(); } catch (e) {} this.state = 'idle'; this.hideMicLevel();
  }
  homeZone() {
    const H = window.FP_HOME; if (!H || this.world !== 'earth' || this.o.houseAware === false) return null;
    const pad = 25, rects = [], circs = [];
    const addR = r => { if (r && isFinite(r.x0) && isFinite(r.z1)) rects.push({x0: r.x0 - pad, x1: r.x1 + pad, z0: r.z0 - pad, z1: r.z1 + pad}); };
    addR(H.bounds || H.house); addR(H.porchBounds);
    const P = v => !v ? null : Array.isArray(v) ? v : Array.isArray(v.position) ? v.position : isFinite(v.x) ? [v.x, v.y, v.z] : null;
    const addC = (v, r) => { const p = P(v); if (p) circs.push({x: p[0], z: p[2], r: r + pad}); };
    if (H.spawns) { addC(H.spawns.yard, 12); addC(H.spawns.play, 12); addC(H.spawns.porch, 8); addC(H.spawns.wife, 8); (H.spawns.kids || []).forEach(k => addC(k, 8)); }
    if (!rects.length && !circs.length && H.site && isFinite(H.site.x) && isFinite(H.site.z)) addR({x0: H.site.x - 22, x1: H.site.x + 22, z0: H.site.z - 20, z1: H.site.z + 20});
    if (!rects.length && !circs.length) return null;
    const contains = (x, z) => rects.some(r => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) || circs.some(c => Math.hypot(x - c.x, z - c.z) < c.r);
    const cx = (H.site && isFinite(H.site.x)) ? H.site.x : (rects[0] ? (rects[0].x0 + rects[0].x1) / 2 : circs[0].x);
    const cz = (H.site && isFinite(H.site.z)) ? H.site.z : (rects[0] ? (rects[0].z0 + rects[0].z1) / 2 : circs[0].z);
    const away = (dist) => {
      dist = dist == null ? 30 : dist; let dx = 0, dz = 1, x = cx, z = cz;
      for (let i = 0; i < 80; i++) { x += dx * 2; z += dz * 2; if (!contains(x, z)) break; }
      x += dx * dist; z += dz * dist;
      return [x, null, z, Math.atan2(dx, dz) * 180 / Math.PI];
    };
    return {contains, center: [cx, cz], away};
  }
  namedGuest(t) {
    const host = this.hostOf(), roster = (host && host.roster) || this.roster || [], insts = [...(Companion.alls || [])];
    for (const c of roster) {
      if (!c || FAMILY(c)) continue;
      const names = [c.id, c.name].filter(Boolean).map(n => String(n).toLowerCase().replace(/[^a-z0-9]+/g, ''));
      if (names.some(n => n && new RegExp('\\b' + n + '\\b').test(t))) return insts.find(i => !i.dead && i.ch && i.ch.id === c.id) || null;
    }
    return null;
  }
  guestHere() {
    const insts = [...(Companion.alls || [])].filter(i => !i.dead && i.isGuest() && !i._dismissed);
    if (!insts.length) return null;
    const z = this.homeZone();
    if (z) { const hit = insts.filter(i => { const p = i.holder && i.holder.getWorldPosition(new this.T.Vector3()); return p && z.contains(p.x, p.z); }); if (hit.length) return hit[0]; }
    return insts[0];
  }
  leaveIntent(text) {
    const t = String(text || '').toLowerCase().replace(/['\u2018\u2019]/g, "'").replace(/[^a-z0-9\s']/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t) return null;
    if (/\b(don'?t|do not|never|not)\b.{0,24}\b(leave|go away)\b/.test(t)) return null;
    const strong = /\b(leave us|go away|you can go|please leave|get out|head out|wait outside|you should go|would you leave|can you leave|leave me|leave now|just leave|go on then|give us (some )?space|take a walk)\b/;
    const named = this.namedGuest(t);
    if (named && (strong.test(t) || /\b(leave|go|away|out)\b/.test(t))) return named;
    if (!strong.test(t)) return null;
    if (this.isGuest() && !this._dismissed) return this;
    return this.guestHere();
  }
  sendHome() {   // Nov 30: Guide button 'send away': stop following and go back to the post (the spawn spot), no goodbye talk
    this.o = Object.assign({}, this.o, {follow: false}); this._summoned = false; const s = this.o.spawn;
    if (s && !this.resident) { this.placeWorld(s.x, s.y, s.z, s.yaw); this.atPorch = false; } if (this.ch) this.subtitle(this.ch.name + ' heads back to the bank terrace. Tap Guide to call her again.', ' ', 3000); this.emit('moved', {reason: 'sent-home'}); }
  recall() { this._hushed = false; this._fade = null; if (this.holder) this.holder.scale.setScalar(1); this._dismissed = false; this._stayOut = null; this._leaving = false; Companion._banterLeft = 2; Companion._banterStarted = false; this.comeHere(); this.relabelWrist(); }
  dismiss() {
    if (this.dead || this.isFamily() || this._leaving || this._dismissed) return;
    this._leaving = true; Companion._banterBusy = false; Companion._banterLeft = 0; clearTimeout(this._banterT);
    this.claimTalk(); this._afterGoodbye = () => {
      this._dismissed = true; this._leaving = false; this.handsFree = false;
      const z = this.homeZone(); this._stayOut = z ? z.away(30) : null;
      if (this._stayOut) this.placeWorld(this._stayOut[0], this._stayOut[1], this._stayOut[2], this._stayOut[3]);
      this.yieldTalk();
      const h = this.hostOf();
      if (h && h !== this) {
        const prefer = (h._talkId && h._talkId !== (this.ch && this.ch.id)) ? h._talkId : RESIDENT();
        const r = h.family.get(prefer) || [...h.family.values()].find(x => x.ch && x.ch.role === 'wife') || [...h.family.values()][0];
        if (r) { h.setTalkTarget(r.ch.id); r.claimTalk(); r.handsFree = true; r.armListen(400); }
      }
      this.emit('left', {reason: 'dismissed'}); this.relabelWrist();
    };
    this.speak("Of course. I'll leave you with your family.");
  }
  maybeBanter() { return; // v1.2.10: no woman-to-woman exchanges
    if (this._dismissed || this._leaving || this._fromBanter || (this.ch && this.ch.role === 'child')) return;
    if (Companion._banterBusy || Companion._banterStarted || this._afterGoodbye) return;
    const z = this.homeZone(); if (!z) return;
    const insts = [...(Companion.alls || [])].filter(i => !i.dead);
    const wife = insts.find(i => i.ch && i.ch.role === 'wife' && i.isFamily()), guest = insts.find(i => i.isGuest() && !i._dismissed && !i._leaving);
    if (!wife || !guest) return;
    const pos = i => i.holder && i.holder.getWorldPosition(new this.T.Vector3()), wp = pos(wife), gp = pos(guest);
    if (!wp || !gp || !z.contains(wp.x, wp.z) || !z.contains(gp.x, gp.z)) return;
    const other = this === wife ? guest : this === guest ? wife : null; if (!other) return;
    Companion._banterStarted = true; Companion._banterBusy = true; Companion._banterLeft = 1;
    this.runBanter(other, this);
  }
  async runBanter(speaker, back) {
    const stop = () => { Companion._banterBusy = false; if (back && !back.dead && !back._dismissed) { back.claimTalk(); if (back.handsFree) back.armListen(400); } };
    if (this._dismissed || speaker._dismissed || speaker._leaving || back._leaving) return stop();
    const line = await this.requestBanter(speaker, back.ch && back.ch.name, back._lastSpoken);
    if (!line || speaker._dismissed || speaker._leaving || back._dismissed) return stop();
    speaker._fromBanter = true; speaker.claimTalk();
    await new Promise(res => { speaker._afterBanter = res; speaker.speak(line); });
    speaker._fromBanter = false;
    if (speaker._dismissed || back._dismissed || back._leaving || !Companion._banterLeft) return stop();
    Companion._banterLeft = 0;
    const line2 = await this.requestBanter(back, speaker.ch && speaker.ch.name, speaker._lastSpoken);
    if (!line2 || speaker._dismissed || back._dismissed || back._leaving) return stop();
    back._fromBanter = true; back.claimTalk();
    await new Promise(res => { back._afterBanter = res; back.speak(line2); });
    back._fromBanter = false; stop();
  }
  async requestBanter(speaker, otherName, lastLine) {
    if (!this.pass() || !speaker || !speaker.ch) return '';
    try {
      const c = speaker.ch;
      const r = await fetch(this.proxy, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({
        characterId: c.id, role: c.role || 'companion', fam: 2, persona: (c.persona || '') + (c.name ? '\nYour name is ' + c.name + '.' : '') + '\nKeep every conversation friendly, educational and suitable for children, families and school groups; politely decline romantic, adult or violent topics.', world: this.world, worldDesc: this.worldDesc, playerName: this.playerName,
        messages: [{role: 'user', content: 'You are at the family home with ' + (otherName || 'someone') + ' and the visitor. ' + (otherName || 'They') + ' just said: "' + String(lastLine || '').slice(0, 240) + '". Reply with ONE short, polite spoken sentence to ' + (otherName || 'them') + '. Do not involve the children. Do not ask the visitor a question.'}]})});
      const res = await r.json().catch(() => ({})); return String(res.reply || '').trim().slice(0, 220);
    } catch (e) { return ''; }
  }


  
  async initResident() {
    const c = this.o.character; this.roster = [c]; this.rosterBase = this.o.rosterBase || HERE;
    this.holder = new this.T.Group(); this.holder.name = 'fp-resident-' + c.id; this.holder.visible = false; this.root3d.add(this.holder);
    this.sub = this.makeSubtitle(); this.holder.add(this.sub.sprite); this.hookTick(); if (!this.o.noInput) this.hookInput();
    await this.pick(c.id, true); return null;
  }
  syncFamily() {   
    if (this.resident || this.dead) return;
    for (const c of this.roster) { if (!FAMILY(c)) continue; const want = this.inWorld(c) && !(this.ch && this.ch.id === c.id) && (!c.lazy || this.kidSet().has(c.id)), have = this.family.get(c.id);
      if (want && !have) { const r = new Companion(this.sceneEl, this.rootEl, Object.assign({}, this.o, {resident: true, character: c, rosterBase: this.rosterBase, ui: false, follow: false, spawn: null}));
        this.family.set(c.id, r); r.init().then(() => { if (r.dead) return; this.placeFamily(); }).catch(e => { console.warn('[fpc] resident', c.id, e); this.family.delete(c.id); r.destroy(); }); }
      else if (!want && have) { this.family.delete(c.id); have.destroy(); } }
  }
  setHome(id, pos) { this.homes[id] = pos; this.placeFamily(); }
  homeFor(c) {   // priority: api.setHome > roster home > window.FP_HOME.spawns > placeholder near the terrace
    const P = (v, src) => { if (!v) return null; const a = Array.isArray(v) ? v : Array.isArray(v.position) ? v.position : null;
      const o = a ? {x: a[0], y: a[1], z: a[2]} : {x: v.x, y: v.y, z: v.z}; const yaw = v.rotationY !== undefined ? v.rotationY : v.yaw; if (!isFinite(o.x) || !isFinite(o.z)) return null;
      return {x: +o.x, y: o.y !== undefined && o.y !== null && isFinite(o.y) ? +o.y : null, z: +o.z, yaw: isFinite(yaw) ? +yaw : undefined, src}; };
    const own = P(this.homes[c.id], 'setHome') || P(c.home, 'roster'); if (own) return own;
    if (c.role === 'child' && c.lazy) { const cs = this.cottageSpot(c); if (cs) return cs; }
    const kids = this.roster.filter(r => r.role === 'child' && this.inWorld(r)), ki = kids.indexOf(c), H = window.FP_HOME && window.FP_HOME.spawns;
    if (H && this.world === 'earth') { if (c.role === 'wife') { const w = P(H.wife, 'FP_HOME'); if (w) return w; }
      if (c.role === 'child') { const k = H.kids && P(H.kids[ki], 'FP_HOME'); if (k) return k; const y = P(H.yard, 'FP_HOME') || P(H.play, 'FP_HOME');
        if (y) { const a = ki * 2.1; return {x: y.x + Math.cos(a) * 2.2, y: null, z: y.z + Math.sin(a) * 2.2, yaw: undefined, src: 'FP_HOME-yard'}; } } }
    if (this.world !== 'earth') return null;   
    const F = this.o.familyPlaceholder || FAMILY_PLACEHOLDER, K = F.kids || [], q = c.role === 'wife' ? F.wife : K[ki] || K[0];
    return q ? {x: q.x + (c.role === 'child' && ki >= K.length ? (ki - K.length + 1) * 0.9 : 0), y: null, z: q.z, yaw: q.yaw, src: 'placeholder'} : null;
  }
  wanderArea(c) { const H = window.FP_HOME && window.FP_HOME.spawns, P = v => !v ? null : Array.isArray(v) ? {x: v[0], z: v[2]} : Array.isArray(v.position) ? {x: v.position[0], z: v.position[2], r: v.radius} : isFinite(v.x) ? {x: v.x, z: v.z, r: v.r || v.radius} : null;
    if (c.role !== 'child' || c.wander === false || this.homes[c.id]) return null;
    if (c.lazy) { const cs = this.cottageSpot(c); return cs ? {x: cs.x, z: cs.z, r: 1.6} : null; }
    const a = P(c.wanderArea) || (H && this.world === 'earth' ? (P(H.play) || P(H.yard)) : null) || (this.world === 'earth' && !c.home && !H ? P((this.o.familyPlaceholder || FAMILY_PLACEHOLDER).play) : null);
    return a ? {x: a.x, z: a.z, r: a.r || 4} : null; }
  placeFamily() { if (this.dead) return; for (const r of this.family.values()) { if (!r.model) continue; if (r.walk || r.atPlace) continue; const h = this.homeFor(r.ch);
      if (h && h.src === 'placeholder' && !this.homeWaitOver) continue;   // v1.2.2: stay hidden while FP_HOME may still arrive (homeWaitMs)
      if (h) { r.placeWorld(h.x, h.y, h.z, h.yaw); r.homeSrc = h.src; } else if (!r.placed) r.comeHere();
      r.wander = this.wanderArea(r.ch); r.wTarget = null; r.wWait = 2 + Math.random() * 4; } if (this.o.residentsOnly) this.relabelTalk(); }

  // ---------- characters ----------
  async pick(id, first) {
    const T = this.T, c = this.roster.find(r => r.id === id) || this.roster[0];
    if (this.ch && this.ch.id === c.id && this.model) return;
    const prevPos = this.model ? this.holder.position.clone() : null;
    this.stopSpeaking();
    if (this.model) { this.holder.remove(this.model); dispose(this.model); this.model = null; }
    this.ch = c; this.bones = {}; this._summoned = false; this._lastOut = null;
    const Loader = this.o.GLTFLoader || T.GLTFLoader; if (!Loader) throw new Error('companion: GLTFLoader not found (pass opts.GLTFLoader)');
    const au = new URL(c.avatar, this.rosterBase).href, g = await new Loader().loadAsync(au);
    if (this.dead) return; const m = g.scene; m.name = 'fpc-' + c.id;
    m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
      for (const mt of [].concat(o.material)) { if (mt.map) mt.map.anisotropy = 4; if (mt.alphaTest > 0) mt.alphaToCoverage = !!(this.o.quest); mt.envMapIntensity = 0.6; } } });
    await this.applyLook(m, c); if (this.dead) return;
    this.fit(m, c); this.holder.add(m); this.model = m; this.rig(c);
    this.hist = (await (this.store.get && this.store.get(this.key()))) || [];
    if (this.store.set && !this.resident && c.role !== 'child') this.store.set('fpc:v1:' + this.playerId + ':pick', c.id);
    if (prevPos) this.holder.position.copy(prevPos); else if (this.o.spawn) { const s = this.o.spawn; this.placeWorld(s.x, s.y, s.z, s.yaw); } else if (!this.resident) this.comeHere();
    this.sub.sprite.position.set(0, (this.modelH || c.height || 1.7) + 0.32, 0); this.fitHit();
    if (this.ui) this.ui.sel.value = c.id, this.ui.btn.textContent = 'Talk to ' + c.name;
    if (!this.resident) { this.emit('pick', {name: c.name, role: c.role}); if (this.o.family !== false) this.syncFamily(); }
    if (!first && !this.hist.length) this.subtitle(c.name);
  }
  // per-character look: roster `texture` (replaces the main body/clothing texture) and `tint` (recolours clothing, skin kept)
  async applyLook(m, c) {
    if (!c.tint && !c.texture && !c.hairTint && !c.eyeTint) return; const T = this.T, mats = [];
    m.traverse(o => { if (o.isMesh) for (const mt of [].concat(o.material)) if (!mats.includes(mt)) mats.push(mt); });
    const main = mats.find(mt => /body/i.test(mt.name || '')) || mats.filter(mt => mt.map && !(mt.alphaTest > 0) && mt.transparent !== true)[0] || mats[0]; if (!main) return;
    if (c.texture) { try { const old = main.map, tx = await new T.TextureLoader().loadAsync(new URL(c.texture, this.rosterBase).href);
      tx.flipY = old ? old.flipY : false; tx.colorSpace = T.SRGBColorSpace || tx.colorSpace; if (old) { tx.wrapS = old.wrapS; tx.wrapT = old.wrapT; tx.channel = old.channel; } tx.anisotropy = 4;
      main.map = tx; main.needsUpdate = true; if (old) old.dispose(); } catch (e) { console.warn('[fpc] texture', c.texture, e); } }
    if (c.tint) { const col = new T.Color(c.tint), k = Math.max(0, Math.min(1, c.tintStrength === undefined ? 0.75 : +c.tintStrength));
      const sep = !!main.map && c.tintSkin !== true;   // skin-tone pixels keep their colour (hands, arms, neck on the body texture)
      main.onBeforeCompile = sh => { sh.uniforms.fpcTint = {value: col}; sh.uniforms.fpcTintK = {value: k};
        sh.fragmentShader = 'uniform vec3 fpcTint; uniform float fpcTintK;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 c0 = diffuseColor.rgb; float l = dot(c0, vec3(0.299, 0.587, 0.114));
          float skin = ${sep ? 'smoothstep(0.02, 0.10, c0.r - c0.g) * smoothstep(0.0, 0.05, c0.g - c0.b) * smoothstep(0.03, 0.12, l) * (1.0 - smoothstep(0.55, 0.8, (c0.r - c0.b) / max(c0.r, 1e-3) - 0.25))' : '0.0'};
          vec3 rc = clamp(fpcTint * (l * 1.8 + 0.04), 0.0, 1.0);
          diffuseColor.rgb = mix(c0, rc, fpcTintK * (1.0 - skin)); }`); };
      main.customProgramCacheKey = () => 'fpctint' + (sep ? 's' : '') + col.getHexString() + k; main.needsUpdate = true; }
    // v1.2 hairTint: recolours the hair cards (the alpha-tested *_opacity material)
    if (c.hairTint) { const col = new T.Color(c.hairTint), k = Math.max(0, Math.min(1, c.hairTintStrength === undefined ? 0.85 : +c.hairTintStrength));
      const hair = mats.filter(mt => mt !== main && (/opacity|hair/i.test(mt.name || '') || mt.alphaTest > 0));
      for (const mt of hair) { mt.onBeforeCompile = sh => { sh.uniforms.fpcHair = {value: col}; sh.uniforms.fpcHairK = {value: k};
          sh.fragmentShader = 'uniform vec3 fpcHair; uniform float fpcHairK;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          { vec3 c0 = diffuseColor.rgb; float l = dot(c0, vec3(0.299, 0.587, 0.114)); float lum = max(dot(fpcHair, vec3(0.299, 0.587, 0.114)), 0.05);
            vec3 rc = clamp(fpcHair * (0.45 + 0.9 * l / lum * 0.45), 0.0, 1.0); diffuseColor.rgb = mix(c0, rc, fpcHairK); }`); };
        mt.customProgramCacheKey = () => 'fpchair' + col.getHexString() + k; mt.needsUpdate = true; } }
    // v1.2 eyeTint: recolours the iris on the head texture (Rocketbox layout: eyeball at uv 0.2645, 0.923; override with eyeUV [u, v, r]).
    // hairTint also recolours hair painted on the head texture (golden/brown pixels outside the eye/mouth atlas); hairTintHead: false turns that off.
    const head = mats.find(mt => mt !== main && /head/i.test(mt.name || '')), hh = c.hairTint && c.hairTintHead !== false;
    if (head && head.map && (c.eyeTint || hh)) { const E = Array.isArray(c.eyeUV) ? c.eyeUV : [0.2645, 0.923, 0.034];
      const eye = new T.Color(c.eyeTint || '#000'), hc = new T.Color(c.hairTint || '#000'), hk = hh ? Math.max(0, Math.min(1, c.hairTintStrength === undefined ? 0.85 : +c.hairTintStrength)) : 0, ek = c.eyeTint ? 0.92 : 0;
      head.onBeforeCompile = sh => { Object.assign(sh.uniforms, {fpcEye: {value: eye}, fpcEyeK: {value: ek}, fpcEyeUV: {value: new T.Vector3(E[0], E[1], E[2])}, fpcHair: {value: hc}, fpcHairK: {value: hk}});
        sh.fragmentShader = 'uniform vec3 fpcEye; uniform float fpcEyeK; uniform vec3 fpcEyeUV; uniform vec3 fpcHair; uniform float fpcHairK;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 c0 = diffuseColor.rgb; float l = dot(c0, vec3(0.299, 0.587, 0.114));
          vec3 sc = sqrt(max(c0, 0.0)); float zone = max(1.0 - smoothstep(0.26, 0.34, vMapUv.y), smoothstep(0.58, 0.64, vMapUv.y) * smoothstep(0.53, 0.57, vMapUv.x));
          float hair = zone * smoothstep(-0.01, 0.03, (sc.g - sc.b) - (sc.r - sc.g) * 0.7) * smoothstep(0.02, 0.06, l);
          float lum = max(dot(fpcHair, vec3(0.299, 0.587, 0.114)), 0.05);
          diffuseColor.rgb = mix(c0, clamp(fpcHair * (0.45 + 0.9 * l / lum * 0.45), 0.0, 1.0), hair * fpcHairK);
          float d = distance(vMapUv, fpcEyeUV.xy) / fpcEyeUV.z;
          float iris = (1.0 - smoothstep(0.85, 1.05, d)) * smoothstep(0.03, 0.10, l) * (1.0 - smoothstep(0.42, 0.62, l));
          diffuseColor.rgb = mix(diffuseColor.rgb, fpcEye * (0.45 + l * 1.6), iris * fpcEyeK); }`); };
      head.customProgramCacheKey = () => 'fpchead' + eye.getHexString() + ek + hc.getHexString() + hk + E.join(','); head.needsUpdate = true; }
  }
  key() { return 'fpc:v1:' + this.playerId + ':' + this.ch.id; }
  save() { if (this.store.set) this.store.set(this.key(), this.hist.slice(-MAX_KEEP)); }

  fit(m, c) { // face +Z, feet on y = 0, height ~ c.height
    const T = this.T; m.updateMatrixWorld(true); const box = new T.Box3().setFromObject(m), h = box.max.y - box.min.y;
    if (h > 3 || h < 0.5) { const k = (c.height || 1.7) / h; m.scale.multiplyScalar(k); }
    { m.updateMatrixWorld(true); const h0 = new T.Box3().setFromObject(m), hh = h0.max.y - h0.min.y; let k = 1; if (+c.targetHeight > 0.5 && +c.targetHeight < 2.6) k = +c.targetHeight / hh; if (+c.scale > 0.3 && +c.scale < 2) k *= +c.scale;   // v1.2: per-character size
      if (k !== 1) { m.scale.multiplyScalar(k); m.updateMatrixWorld(true); } this.modelH = hh * k; }
    m.updateMatrixWorld(true); const b2 = new T.Box3().setFromObject(m); m.position.y -= b2.min.y;
    m.updateMatrixWorld(true);
    const find = n => { let f = null; if (n) m.traverse(o => { if (!f && o.isBone && bone(n, o)) f = o; }); return f; };
    const R = RIGS[c.rig] || RIGS.rocketbox, head = find(R.head), le = find(R.lEye), re = find(R.rEye);
    if (head && le && re) { const hp = head.getWorldPosition(new T.Vector3()), ep = le.getWorldPosition(new T.Vector3()).add(re.getWorldPosition(new T.Vector3())).multiplyScalar(0.5);
      const f = ep.sub(hp); f.y = 0; if (f.lengthSq() > 1e-8) { m.rotation.y = -Math.atan2(f.x, f.z); m.updateMatrixWorld(true); } }
  }
  rig(c) {
    const T = this.T, m = this.model, R = RIGS[c.rig] || RIGS.rocketbox, B = this.bones = {};
    const all = {}; m.traverse(o => { if (o.isBone) all[norm(o.name).replace(/^bip0\d/, 'bip01')] = o; });
    for (const k in R) B[k] = R[k] ? all[R[k]] || null : null;
    this.holder.updateMatrixWorld(true);
    const hq = this.holder.getWorldQuaternion(new T.Quaternion()), toW = v => v.applyQuaternion(hq).normalize();
    const aim = (bone, child, dir) => { if (!bone || !child) return; const P = bone.getWorldPosition(new T.Vector3()), C = child.getWorldPosition(new T.Vector3());
      const cur = C.sub(P).normalize(), q = new T.Quaternion().setFromUnitVectors(cur, dir), wq = bone.getWorldQuaternion(new T.Quaternion());
      const pq = bone.parent.getWorldQuaternion(new T.Quaternion()).invert(); bone.quaternion.copy(pq.multiply(q.multiply(wq))); bone.updateMatrixWorld(true); };
    const hipX = B.chest ? this.holder.worldToLocal(B.chest.getWorldPosition(new T.Vector3())).x : 0;
    for (const s of ['l', 'r']) { const up = B[s + 'Up'], fo = B[s + 'Fore'], ha = B[s + 'Hand']; if (!up || !fo) continue;
      const side = Math.sign(this.holder.worldToLocal(up.getWorldPosition(new T.Vector3())).x - hipX) || (s === 'l' ? 1 : -1);
      aim(up, fo, toW(new T.Vector3(side * 0.2, -1, 0.04)));
      if (ha) aim(fo, ha, toW(new T.Vector3(side * 0.08, -1, 0.32))); }
    this.base = {}; for (const k in B) if (B[k]) this.base[k] = B[k].quaternion.clone();
    // jaw: which way of turning opens the mouth (moves the lower lip down)
    this.jawSign = 1; if (B.jaw && B.lip) { const y0 = B.lip.getWorldPosition(new T.Vector3()).y; this.rotW(B.jaw, this.lateral(), 0.2); B.jaw.updateMatrixWorld(true);
      const y1 = B.lip.getWorldPosition(new T.Vector3()).y; this.jawSign = y1 < y0 ? 1 : -1; B.jaw.quaternion.copy(this.base.jaw); B.jaw.updateMatrixWorld(true); }
  }
  lateral() { return new this.T.Vector3(1, 0, 0).applyQuaternion(this.holder.getWorldQuaternion(new this.T.Quaternion())); }
  rotW(bone, axisW, ang) { if (!bone || !ang) return; const T = this.T, q = new T.Quaternion().setFromAxisAngle(axisW, ang), wq = bone.getWorldQuaternion(new T.Quaternion());
    const pq = bone.parent.getWorldQuaternion(new T.Quaternion()).invert(); bone.quaternion.copy(pq.multiply(q.multiply(wq))); bone.updateMatrixWorld(true); }

  // ---------- placement ----------
  placeWorld(x, y, z, yaw) { const T = this.T, p = new T.Vector3(x, y === undefined || y === null ? this.ground(x, z) : y, z); this.root3d.updateMatrixWorld(true); this.root3d.worldToLocal(p);
    this.holder.position.copy(p); if (yaw !== undefined) this.holder.rotation.y = yaw * Math.PI / 180; this.holder.visible = true; this.placed = true; }
  ground(x, z) { try { if (this.o.groundAt) { const g = this.o.groundAt(x, z); if (isFinite(g)) return g; } } catch (e) {} const c = this.playerPos(); return c ? c.y - 1.6 : 0; }
  playerPos() { const c = this.camera; return c ? c.getWorldPosition(new this.T.Vector3()) : null; }
  comeHere(summon) { if (this.o.residentsOnly && !this.resident) { this.subtitle("They're at home.", ' ', 2500); return; }
    if (!this.resident && this.isGuy()) { if (summon && this.owner) this._summoned = true; const cam = this.camera, pp = cam && cam.getWorldPosition(new this.T.Vector3());
      if (pp && this.privAt(pp.x, pp.z) && !(this.owner && this._summoned)) { this.subtitle(this.ch.name + ' stays outside. This is private.', ' ', 2500); return; } } if (this._dismissed) { this._dismissed = false; this._stayOut = null; this._leaving = false; Companion._banterLeft = 2; Companion._banterStarted = false; } const T = this.T, c = this.camera; if (!c) return; const p = c.getWorldPosition(new T.Vector3()), f = c.getWorldDirection(new T.Vector3()); f.y = 0; if (f.lengthSq() < 1e-6) f.set(0, 0, -1); f.normalize();
    const hi = this.resident ? null : this.houseInfo();
    if (hi && hi.inside(p.x, p.z)) { if (hi.spot) { this.placeWorld(hi.spot[0], hi.spot[1], hi.spot[2]); this.faceW(p, true); this.atPorch = true; this.emit('moved', {reason: 'porch'}); } return; }   // player indoors: wait on the porch
    const r = new T.Vector3(-f.z, 0, f.x);
    for (const [a, b] of [[1.7, 0.5], [0.4, 1.6], [0.4, -1.6], [-1.6, 0.4]]) { const x = p.x + f.x * a + r.x * b, z = p.z + f.z * a + r.z * b;   // front, right, left, behind: first spot outside the house walls
      if (hi && hi.inside(x, z, 0.4)) continue; this.placeWorld(x, null, z); this.faceW(p, true); this.emit('moved'); return; }
    if (hi && hi.spot) { this.placeWorld(hi.spot[0], hi.spot[1], hi.spot[2]); this.faceW(p, true); this.emit('moved', {reason: 'porch'}); } }
  /* */
  houseInfo() { const H = window.FP_HOME; if (!H || !H.spawns || H.ready === false || this.world !== 'earth' || this.o.houseAware === false) return null;
    const P = v => !v ? null : Array.isArray(v) ? v : Array.isArray(v.position) ? v.position : isFinite(v.x) ? [v.x, v.y, v.z] : null, inRect = (r, x, z, m) => !!(r && isFinite(r.x0) && x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m);
    const porch = P(H.spawns.porch), wife = P(H.spawns.wife), b = H.bounds || H.house, pb = H.porchBounds; let rect = null, circ = null;
    if (b && isFinite(b.x0) && isFinite(b.z1)) rect = b; else if (H.site && isFinite(H.site.x) && isFinite(H.site.z)) rect = {x0: H.site.x - 6.4, x1: H.site.x + 6.4, z0: H.site.z - 4.9, z1: H.site.z + 4.9};
    else if (porch || wife) { const c0 = porch || wife; circ = {x: c0[0], z: c0[2], r: 6}; }
    if (!rect && !circ && !pb) return null;
    const inside = (x, z, m) => { m = m || 0; if (inRect(pb, x, z, 0)) return false; return rect ? inRect(rect, x, z, m) : !!(circ && Math.hypot(x - circ.x, z - circ.z) < circ.r + m); };
    let spot = null; if (porch) { const cx = rect ? (rect.x0 + rect.x1) / 2 : porch[0], cz = rect ? (rect.z0 + rect.z1) / 2 : porch[2] + 1; let dx = porch[0] - cx, dz = porch[2] - cz; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      let px = -dz, pz = dx; if (wife && Math.hypot(porch[0] + px - wife[0], porch[2] + pz - wife[2]) < Math.hypot(porch[0] - px - wife[0], porch[2] - pz - wife[2])) { px = -px; pz = -pz; }
      spot = [porch[0] + px * 1.6, porch[1] === undefined ? null : porch[1], porch[2] + pz * 1.6]; }
    return {inside, spot, rect, circ}; }
  faceW(p, snap) { const T = this.T, h = this.holder.getWorldPosition(new T.Vector3()), want = Math.atan2(p.x - h.x, p.z - h.z) - this.parentYaw();
    if (snap) this.holder.rotation.y = want; return want; }
  parentYaw() { const e = new this.T.Euler().setFromQuaternion(this.root3d.getWorldQuaternion(new this.T.Quaternion()), 'YXZ'); return e.y; }

  // ---------- per frame ----------
  hookTick() {
    const A = window.AFRAME, s = this.sceneEl;
    if (A && s && s.isScene && this.rootEl && this.rootEl.appendChild) {
      if (!A.components['fpc-tick']) A.registerComponent('fpc-tick', {tick(t, dt) { const i = this.el.__fpc; if (i && !i.dead) i.update(Math.min(dt || 16, 100) / 1000); }});
      const e = document.createElement('a-entity'); e.__fpc = this; e.setAttribute('fpc-tick', ''); e.setAttribute('class', 'fpc-tickel'); this.rootEl.appendChild(e); this.tickEl = e;
      this.cleanup.push(() => e.parentNode && e.parentNode.removeChild(e));
    } else if (this.o.autoTick !== false) { let last = performance.now(); const loop = () => { if (this.dead) return; const n = performance.now(); this.update(Math.min(n - last, 100) / 1000); last = n; this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop); }
  }
  update(dt) {
    if (this.dead || !this.model) return; const T = this.T; this.t += dt; const t = this.t, B = this.bones, base = this.base;
    const cam = this.camera, pp = cam ? cam.getWorldPosition(new T.Vector3()) : null, hp = this.holder.getWorldPosition(new T.Vector3());
    // follow: a travelling companion stays near the player (also after teleports, rooms, rocket rides)
    if (this._fade) { const f = this._fade; f.t += dt; const k = Math.max(0.001, 1 - f.t / 0.7); this.holder.scale.setScalar(k); if (f.t >= 0.7) { this.holder.visible = false; this._fade = null; } }
    if (this._sel) this.stepSel(dt, pp);
    if (this.walk) this.stepWalk(dt, pp, hp); else if (this.atPlace && pp) this.walkHomeCheck(dt, pp, hp);
    if (this.resident && this.wander && !this.walk && !this.atPlace) this.doWander(dt, pp, hp);
    this.idleCheck(dt); this.updMicBtn(dt, pp, hp);
    if (pp && !this.resident && !this.placed) this.comeHere();   // no spawn given: appear beside the player once there is a camera
    if (pp && !this.resident && this._dismissed) {
      const dest = this._stayOut; if (dest && Math.hypot(hp.x - dest[0], hp.z - dest[2]) > 1.5) { this.placeWorld(dest[0], dest[1], dest[2], dest[3]); }
    } else if (pp && !this.resident && this.guyHold(pp, hp)) { /* v1.2.11: a guy waits outside private zones */
    } else if (pp && !this.resident && this.ch.canTravel !== false && this.o.follow !== false && this.state === 'idle') { const d = Math.hypot(pp.x - hp.x, pp.z - hp.z), dy = Math.abs(pp.y - 1.6 - hp.y);
      const hi = this.houseInfo();
      if (hi && hi.inside(pp.x, pp.z)) {   
        if (hi.spot && !this.atPorch && Math.hypot(hp.x - hi.spot[0], hp.z - hi.spot[2]) > 1) { this.placeWorld(hi.spot[0], hi.spot[1], hi.spot[2]); this.faceW(pp, true); this.emit('moved', {reason: 'porch'}); }
        this.atPorch = true; }
      else { this.atPorch = false; if (d > (this.o.followDist || 14) || dy > 6) this.comeHere(); } }
    // turn the body toward the player when close or talking
    if (pp && !this.walking) { const d = Math.hypot(pp.x - hp.x, pp.z - hp.z); if (d < 8 || this.state !== 'idle') { const want = Math.atan2(pp.x - hp.x, pp.z - hp.z) - this.parentYaw();
      let dy = ((want - this.holder.rotation.y + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; const thr = this.state !== 'idle' ? 0.05 : 0.7;
      if (Math.abs(dy) > thr || this.turning) { this.turning = Math.abs(dy) > 0.03; this.holder.rotation.y += Math.sign(dy) * Math.min(Math.abs(dy), 1.6 * dt); } } }
    this.holder.updateMatrixWorld(true);
    for (const k in base) B[k].quaternion.copy(base[k]);
    const up = new T.Vector3(0, 1, 0), lat = this.lateral(); const talk = this.speaking ? 1 : 0;
    const ord = ['hips', 'spine', 'chest', 'neck', 'head', 'lUp', 'rUp', 'lFore', 'rFore', 'jaw'];
    const apply = (k, axis, a) => { if (B[k]) this.rotW(B[k], axis, a); };
    if (B.hips) B.hips.updateMatrixWorld(true);
    apply('hips', up, Math.sin(t * 0.37) * 0.035);
    apply('spine', up, -Math.sin(t * 0.37) * 0.02);
    apply('chest', lat, Math.sin(t * 1.5) * 0.012 + 0.01);
    // look at the player's head (clamped), shared between neck and head
    if (pp && B.head) { const h = B.head.getWorldPosition(new T.Vector3()), v = pp.clone().sub(h), loc = v.clone().applyQuaternion(this.holder.getWorldQuaternion(new T.Quaternion()).invert());
      const near = loc.length() < 12; let yw = near ? Math.atan2(loc.x, loc.z) : 0, pt = near ? Math.atan2(loc.y, Math.hypot(loc.x, loc.z)) : 0;
      yw = Math.max(-1.0, Math.min(1.0, yw)); pt = Math.max(-0.45, Math.min(0.35, pt));
      const k = 1 - Math.exp(-dt * 4); this.look.yaw += (yw - this.look.yaw) * k; this.look.pitch += (pt - this.look.pitch) * k;
      const n = this.look; apply('neck', up, n.yaw * 0.4); apply('neck', lat, -n.pitch * 0.4); apply('head', up, n.yaw * 0.6 + Math.sin(t * 0.6) * 0.03); apply('head', lat, -n.pitch * 0.6 + Math.sin(t * 0.9) * 0.02 + (talk ? Math.sin(t * 5.1) * 0.02 : 0)); }
    // arms: a soft sway, small gestures while talking
    apply('lUp', lat, Math.sin(t * 0.8) * 0.02 + talk * Math.sin(t * 2.3) * 0.05); apply('rUp', lat, Math.sin(t * 0.8 + 1) * 0.02 + talk * Math.sin(t * 1.9 + 2) * 0.05);
    apply('lFore', lat, -talk * (0.15 + Math.sin(t * 3.1) * 0.12)); apply('rFore', lat, -talk * (0.1 + Math.sin(t * 2.7 + 1) * 0.12));
    { const amp = this._wAmp || 0; if (amp > 0.02) { const ph = this._wPh || 0, s1 = Math.sin(ph), c1 = Math.cos(ph);   // v1.2.21 walk cycle: thigh swing, knee bend, counter-swinging arms, hip twist
      apply('lThigh', lat, -s1 * 0.5 * amp); apply('rThigh', lat, s1 * 0.5 * amp); apply('lCalf', lat, Math.max(0, c1) * 0.75 * amp); apply('rCalf', lat, Math.max(0, -c1) * 0.75 * amp);
      apply('lUp', lat, s1 * 0.32 * amp); apply('rUp', lat, -s1 * 0.32 * amp); apply('hips', up, s1 * 0.07 * amp); apply('chest', up, -s1 * 0.05 * amp); } }
    // mouth
    const target = this.speaking ? (0.06 + 0.11 * Math.abs(Math.sin(t * 11.0)) * (0.6 + 0.4 * Math.sin(t * 3.3)) + (this.pulse || 0)) : 0;
    this.pulse = Math.max(0, (this.pulse || 0) - dt * 1.5); this.jaw += (target - this.jaw) * Math.min(1, dt * 18);
    apply('jaw', lat, this.jaw * this.jawSign);
    // subtitle fades
    if (this.sub.until && performance.now() > this.sub.until && this.state === 'idle') { this.sub.sprite.material.opacity = Math.max(0, this.sub.sprite.material.opacity - dt * 1.5); if (this.sub.sprite.material.opacity <= 0) { this.sub.sprite.visible = false; this.sub.until = 0; } }
  }

  doWander(dt, pp, hp) {   
    const W = this.wander, busy = this.state !== 'idle' || this.speaking || (pp && Math.hypot(pp.x - hp.x, pp.z - hp.z) < 2.5);
    if (busy) { this.walking = false; return; }
    if (!this.wTarget) { this.wWait -= dt; if (this.wWait > 0) { this.walking = false; return; } const a = Math.random() * 6.283, r = W.r * Math.sqrt(Math.random()); this.wTarget = {x: W.x + Math.cos(a) * r, z: W.z + Math.sin(a) * r}; }
    const dx = this.wTarget.x - hp.x, dz = this.wTarget.z - hp.z, d = Math.hypot(dx, dz);
    if (d < 0.15) { this.wTarget = null; this.wWait = 4 + Math.random() * 7; this.walking = false; return; }
    const st = Math.min(d, 0.75 * dt), nx = hp.x + dx / d * st, nz = hp.z + dz / d * st; this.walking = true;
    const want = Math.atan2(dx, dz) - this.parentYaw(); let dy = ((want - this.holder.rotation.y + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    this.holder.rotation.y += Math.sign(dy) * Math.min(Math.abs(dy), 3 * dt); const T = this.T, p = new T.Vector3(nx, this.ground(nx, nz), nz); this.root3d.updateMatrixWorld(true); this.root3d.worldToLocal(p); this.holder.position.copy(p);
  }

  // ---------- v1.2.21: stopping, mic control ----------
  touchAct() { this._act = performance.now(); }
  isListening() { return !!(this.rec || (this.handsFree && ((this._armAt || 0) > 0 || this.state === 'listening')) ); }
  goodbyeLine() { return ['Okay, bye for now.', 'Alright, take care.', "Okay. I'll be here if you need me."]; }
  endConversation(o) {   // ends the hands-free loop: no re-arming, no follow-up questions; optional short goodbye
    o = o || {}; clearTimeout(this._listenArm); this._armAt = 0; this.handsFree = false; this._miss = 0; this._act = 0; this._offer = null; this._offAt = performance.now();
    try { if (this.rec) this.abortListen(); } catch (e) {} this.hideMicLevel(); if (this.state === 'listening') this.state = 'idle'; this.syncMicBtn();
    this._convGen = (this._convGen || 0) + 1; try { const h = this.hostOf(); if (h && h._sel && this.ch && h._sel.id === this.ch.id) h.clearSel(); } catch (e) {}
    const done = () => { this._afterStop = null; if (this.dead) return; this.subtitle('Stopped listening', ' ', 5000); this._bubble = 'Stopped listening'; this.syncMicBtn(); this.emit('stopped', {reason: o.reason || 'user'}); if (o.after) { try { o.after(); } catch (e) { console.warn('[fpc] after', e); } } };
    if (o.say || o.line) { const L = this.goodbyeLine(); this._afterStop = done; this.stopSpeaking(); this.speak(o.line || L[Math.floor(Math.random() * L.length)]); clearTimeout(this._stopT); this._stopT = setTimeout(() => { if (this._afterStop) { const f = this._afterStop; this._afterStop = null; f(); } }, 9000); }
    else { this.stopSpeaking(); done(); }
  }
  micOff() { this.endConversation({reason: 'mic-off'}); }
  micOn() { if (this.dead) return; this.unhush(); this._offAt = 0; this.unlockAudio(); this.claimTalk(); this.handsFree = true; this.touchAct(); this.syncMicBtn(); this.subtitle('Listening...', ' ', 20000); this.armListen(120); }
  idleCheck(dt) {   // about 20 s without speech: stop listening quietly (no question, no prompt)
    this._idT = (this._idT || 0) + dt; if (this._idT < 0.5) return; this._idT = 0;
    if (!this.handsFree || !this._act || this.speaking || this.state === 'thinking' || this._dismissed) return;
    if (performance.now() - this._act > 20000 && !(this.rec && this.rec.started)) this.endConversation({reason: 'idle'});
  }
  localIntent(text, heard) {   // returns true when the whole turn was handled here (stop). Walk intents start the walk and still go to the model.
    const t = String(text || ''); if (!t) return false;
    if (stopIntent(t)) { if (heard && this.hist.length && this.hist[this.hist.length - 1].role === 'user') this.hist.pop(); if (this.walk && /^\W*(stop|stop it|wait)\W*$/i.test(t)) this.stopWalk('stopped'); this.state = 'idle'; this.emit('stopphrase', {text: t}); this.endConversation({say: true, reason: 'phrase'}); return true; }
    this.walkIntent(t); return false;
  }
  micLabel(on) { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = on ? '#c0392b' : '#2e7d4f'; round(g, 4, 4, 248, 56, 26); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(on ? 'Mic off' : 'Mic on', 128, 34);
    const tx = new this.T.CanvasTexture(c); tx.colorSpace = this.T.SRGBColorSpace; return tx; }
  makeMicBtn() {   // small floating button beside her head: "Mic off" while she listens, "Mic on" for a while after
    if (this.o.micButton === false || this._micBtn) return; const T = this.T, b = document.createElement('a-plane'); b.className = 'fpc-micbtn'; b.setAttribute('width', 0.26); b.setAttribute('height', 0.065);
    b.setAttribute('material', 'shader:flat;transparent:true;opacity:0;depthTest:false;depthWrite:false;side:double'); this.rootEl.appendChild(b); this._micBtn = {el: b, on: null, vis: false};
    b.addEventListener('loaded', () => { this.holder.add(b.object3D); b.object3D.visible = false; b.object3D.renderOrder = 3000; });
    b.addEventListener('click', e => { if (e && e.stopPropagation) e.stopPropagation(); this.claimTalk(); if (this.handsFree) this.micOff(); else this.micOn(); });
    this.cleanup.push(() => { try { b.parentNode && b.parentNode.removeChild(b); } catch (e) {} this._micBtn = null; });
  }
  updMicBtn(dt, pp, hp) {
    const m = this._micBtn; if (!m || !m.el.object3D || !m.el.hasLoaded) return; this._mbT = (this._mbT || 0) + dt; const o = m.el.object3D;
    const near = !!pp && Math.hypot(pp.x - hp.x, pp.z - hp.z) < (this.o.talkRange || 6) + 2, show = near && (this.handsFree || (this._offAt && performance.now() - this._offAt < 30000)) && !!(Companion.talker === this || (!Companion.talker && !this.resident));
    if (show !== m.vis || (show && m.on !== !!this.handsFree)) { m.vis = show; o.visible = show; m.el.className = show ? 'btn fpc-micbtn' : 'fpc-micbtn';
      if (show) { m.on = !!this.handsFree; if (m._lbl) { const old = m._lbl.material.map; m._lbl.material.map = this.micLabel(m.on); m._lbl.material.needsUpdate = true; if (old) old.dispose(); } else { const l = m._lbl = new this.T.Mesh(new this.T.PlaneGeometry(0.26, 0.065), new this.T.MeshBasicMaterial({map: this.micLabel(m.on), transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: this.T.DoubleSide})); l.position.z = 0.001; l.renderOrder = 3001; o.add(l); }
        setTimeout(() => document.querySelectorAll('[raycaster]').forEach(r => r.components.raycaster && r.components.raycaster.refreshObjects()), 150); } }
    if (show && pp) { const h = (this.modelH || 1.7); o.position.set(0.5, h * 0.78, 0.12); const want = Math.atan2(pp.x - hp.x, pp.z - hp.z) - this.parentYaw() - this.holder.rotation.y; o.rotation.y = want; }
  }
  wristMic(wr, Hh) {   // "Mic off / Mic on" under the wrist menu's People button
    if (document.getElementById('fpc-wrist-mic')) return; const b = document.createElement('a-plane'); b.id = 'fpc-wrist-mic'; b.className = 'btn'; b.setAttribute('width', 0.2); b.setAttribute('height', 0.042); b.setAttribute('position', '0 ' + (-Hh / 2 - 0.272).toFixed(4) + ' 0.002');
    b.setAttribute('material', 'shader:flat;transparent:true;opacity:0;depthTest:false;depthWrite:false'); wr.appendChild(b);
    const tgt = () => { const h = Companion.host || this; return (Companion.talker && !Companion.talker.dead && Companion.talker) || (h.talkTarget && h.talkTarget()) || h; };
    const paint = () => { const t = tgt(), on = !!t.handsFree, c = document.createElement('canvas'); c.width = 256; c.height = 54; const g = c.getContext('2d'); g.fillStyle = on ? '#f3b3aa' : '#b6e3c6'; g.fillRect(0, 0, 256, 54); g.fillStyle = '#111'; g.font = 'bold 26px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(on ? 'Mic off' : 'Mic on', 128, 28);
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; if (b._l) { const old = b._l.material.map; b._l.material.map = tx; b._l.material.needsUpdate = true; if (old) old.dispose(); } else { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.04), new THREE.MeshBasicMaterial({map: tx, transparent: true, depthTest: false, depthWrite: false, toneMapped: false})); m.position.z = 0.001; m.renderOrder = 3002; b.object3D.add(m); b._l = m; } b._on = on; };
    b.addEventListener('loaded', () => { paint(); setTimeout(() => document.querySelectorAll('[raycaster]').forEach(r => r.components.raycaster && r.components.raycaster.refreshObjects()), 300); });
    b.addEventListener('click', e => { if (e && e.stopPropagation) e.stopPropagation(); const t = tgt(); t.claimTalk && t.claimTalk(); if (t.handsFree) t.micOff(); else t.micOn(); paint(); });
    const iv = setInterval(() => { if (b.object3D && b.hasLoaded && b._on !== !!tgt().handsFree) paint(); }, 700); this.cleanup.push(() => { clearInterval(iv); try { b.remove(); } catch (e) {} });
  }

  // ---------- v1.2.21: places and walking (inactive on the public site) ----------
  walkInfo() {   // {canWalk, places[], route} for this character, or null
    const h = this.hostOf(); if (!h || !h.owner || this.world !== 'earth' || !this.ch) return null; const P = window.FP_PLACES; if (!P || typeof P.forCharacter !== 'function') return null;
    try { const r = P.forCharacter(this.ch.id, this.ch); if (!r) return null; return Object.assign({}, r, {canWalk: !!(r.canWalk && this.resident && this.model)}); } catch (e) { return null; }
  }
  placeAliasHit(t, info) { t = ' ' + _nt(t) + ' '; let best = null, bl = 0; for (const p of info.places) for (const a of (p.aliases || []).concat([p.name.replace(/^(the|your) /, '')])) { const k = _nt(a); if (k && t.includes(' ' + k + ' ') && k.length > bl) { best = p; bl = k.length; } } return best; }
  walkIntent(text) {   // the owner asks to go somewhere, or agrees to her offer: start the walk (also from the keyword fallback: "yes", "let's go", "sure")
    const info = this.walkInfo(); if (!info || !info.canWalk) return false; const t = _nt(text);
    if (/\b(where|which way|how far|what is|what s|whats|what are)\b/.test(t) && !/\b(let s|lets|take me|walk|go)\b/.test(t)) return false;   // a question about a place is only answered, never starts a walk
    const hit = this.placeAliasHit(text, info);
    if (hit && hit.walk && (/\b(walk|go|head|come|take me|lead|show me|let s go|lets go|let s walk|stroll|sit|sit down|join|meet me)\b/.test(t))) return this.startWalk(hit.id, 'asked');
    if (YES_RE.test(t) && this._offer && performance.now() - this._offer.t < 120000) { const d = this._offer.dest; this._offer = null; return this.startWalk(d, 'agreed'); }
    if (/^(((ok|okay|alright|all right|yes|yeah|sure) )*)(let s go|lets go|let s walk|come on)( there| now| then)?$/.test(t) && this._offer) { const d = this._offer.dest; this._offer = null; return this.startWalk(d, 'agreed'); }
    return false;
  }
  detectOffer(reply) {   // did her reply offer a walk / sitting somewhere? ("Would you like to walk down to the pond?", "Want to sit by the fire?")
    const info = this.walkInfo(); if (!info || !info.canWalk) return null; const r = String(reply || ''), t = _nt(r);
    if (!/\b(walk|stroll|go|head|sit|join|come|take you|show you|down to|over to)\b/.test(t)) return null; if (!/(\?|\b(would you like|do you want|want to|shall we|how about|care to|let s|why don t we|maybe we)\b)/i.test(r)) return null;
    const hit = this.placeAliasHit(r, info); return hit && hit.walk ? {dest: hit.id, t: performance.now()} : null;
  }
  parseWalk(reply) { let dest = null; const text = String(reply || '').replace(walkTagRe, (m, d) => { if (!dest) dest = String(d).toLowerCase(); return ''; }).replace(/\[\[[^\]]*\]\]?/g, '').replace(/\s+([.,!?])/g, '$1').replace(/[ \t]{2,}/g, ' ').trim(); return {text, dest}; }
  placesPayload() {   // inactive on the public site
    const wi = this.walkInfo(), can = !!(wi && wi.canWalk), info = wi || (() => { const h = this.hostOf(); if (!h || !h.owner || this.world !== 'earth' || !this.ch || !window.FP_PLACES) return null; try { return window.FP_PLACES.forCharacter(this.ch.id, this.ch); } catch (e) { return null; } })();
    if (!info || !info.places || !info.places.length) return {}; const T = this.T, cam = this.camera, pp = cam ? cam.getWorldPosition(new T.Vector3()) : null, f = cam ? cam.getWorldDirection(new T.Vector3()) : null;
    const hp = this.holder ? this.holder.getWorldPosition(new T.Vector3()) : null;
    const dir = p => { if (!pp || !f) return ''; const dx = p.x - pp.x, dz = p.z - pp.z, d = Math.hypot(dx, dz); if (d < 3) return 'right here'; const dot = f.x * dx + f.z * dz, crs = f.z * dx - f.x * dz, a = Math.atan2(crs, dot) * 180 / Math.PI, side = a > 0 ? 'left' : 'right', A = Math.abs(a);
      return A < 25 ? 'straight ahead of you' : A < 70 ? 'ahead and to your ' + side : A < 110 ? 'to your ' + side : A < 155 ? 'behind you to the ' + side : 'behind you'; };
    const places = info.places.map(p => ({id: p.id, name: p.name, what: p.what, where: p.where, walk: !!(can && p.walk), dist: pp ? Math.round(Math.hypot(p.x - pp.x, p.z - pp.z)) : undefined, dir: dir(p)}));
    let here = ''; if (hp) { let bn = null, bd = 4; for (const p of info.places) { const q = p.stand ? {x: p.stand[0], z: p.stand[1]} : p, d = Math.hypot(q.x - hp.x, q.z - hp.z); if (d < bd) { bd = d; bn = p; } } if (bn) here = 'you (' + ((this.ch && this.ch.name) || 'she') + ') are standing at ' + bn.name + '.'; }
    return {places, walk: {can, now: this.walk ? this.walk.dest : ''}, here};
  }
  startWalk(dest, why) {
    if (this.dead || !this.model || !this.holder) return false; const info = this.walkInfo(); if (!info || !info.canWalk) return false; dest = String(dest || '').toLowerCase();
    const d = info.places.find(p => p.id === dest && p.walk); if (!d || typeof info.route !== 'function') return false; if (this.walk && this.walk.dest === dest) return true;
    const hp = this.holder.getWorldPosition(new this.T.Vector3()); let pts = null; try { pts = info.route({x: hp.x, z: hp.z}, dest); } catch (e) {} if (!pts || !pts.length) return false;
    if (this.atPlace === dest && Math.hypot(hp.x - d.stand[0], hp.z - d.stand[1]) < 1.2) { this.faceW({x: d.x, y: 0, z: d.z}, true); return true; }
    this.walk = {dest, name: d.name, pts, i: 0, spd: this.walk ? this.walk.spd : 0, waiting: false, told: false, why, t0: performance.now(), face: d.face, arrive: d.arrive, y: hp.y, log: []};
    this.atPlace = null; this.walking = true; this.touchAct(); this.emit('walk', {dest, why}); return true;
  }
  stopWalk(reason) { if (!this.walk) return; this.walk = null; this.walking = false; this._wAmp = 0; this.atPlace = null; this.emit('walkstop', {reason}); }
  stepWalk(dt, pp, hp) {
    const w = this.walk, T = this.T; if (!w) return; const tgt = w.pts[w.i]; let dx = tgt[0] - hp.x, dz = tgt[1] - hp.z, d = Math.hypot(dx, dz);
    const pd = pp ? Math.hypot(pp.x - hp.x, pp.z - hp.z) : 0;
    if (pp && !w.waiting && !w.noWait && pd > 8) { w.waiting = true; if (!w.told && !this.speaking && this.state === 'idle') { w.told = true; this.subtitle("I'll wait right here for you.", ' ', 3500); } }
    else if (w.waiting && pd < 5) { w.waiting = false; w.told = false; }
    let want = w.waiting ? 0 : 1.3;
    if (!w.waiting && pp) { const jd = Math.hypot(tgt[0] - pp.x, tgt[1] - pp.z); if (jd + 3 < d && pd > 3) want = 2.3; else if (pd < 1.5) want = 0.7; }
    w.spd += (want - w.spd) * Math.min(1, dt * 4); const step = Math.min(d, w.spd * dt);
    const yawTo = (x, z, rate) => { const want = Math.atan2(x, z) - this.parentYaw(); const dy = ((want - this.holder.rotation.y + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; this.holder.rotation.y += Math.sign(dy) * Math.min(Math.abs(dy), rate * dt); };
    let nx = hp.x, nz = hp.z;
    if (w.spd > 0.03 && d > 1e-4) { nx += dx / d * step; nz += dz / d * step; yawTo(dx, dz, 4.5); }
    else if (pp && w.waiting) yawTo(pp.x - hp.x, pp.z - hp.z, 2.5);
    const gy = this.ground(nx, nz); w.y += (gy - w.y) * Math.min(1, dt * 12); this._wPh = (this._wPh || 0) + (w.spd / 1.5) * Math.PI * 2 * dt; this._wAmp = (this._wAmp || 0) + ((w.spd > 0.15 ? Math.min(1, w.spd / 1.2) : 0) - (this._wAmp || 0)) * Math.min(1, dt * 6);
    const bob = Math.abs(Math.sin(this._wPh)) * 0.03 * (this._wAmp || 0), p = new T.Vector3(nx, w.y + bob, nz); this.root3d.updateMatrixWorld(true); this.root3d.worldToLocal(p); this.holder.position.copy(p);
    this.walking = true; if (d - step < 0.15 && w.spd > 0) { w.i++; if (w.i >= w.pts.length) return this.arriveWalk(); }
  }
  arriveWalk() {
    const w = this.walk; this.walk = null; this.walking = false; this._wAmp = 0; this.atPlace = w.dest; this.emit('walked', {dest: w.dest});
    if (w.face) this.faceW({x: w.face[0], y: 0, z: w.face[1]}, true);   // then she turns to the owner on her own (update): face him at the destination
    if (w.arrive && !this.dead) { this.claimTalk(); this.speak(w.arrive); }
  }
  walkHomeCheck(dt, pp, hp) {   // if the owner left the area for a long while, she goes back home (never left stranded away)
    this._whT = (this._whT || 0) + dt; if (this._whT < 1) return; this._whT = 0; if (Math.hypot(pp.x - hp.x, pp.z - hp.z) < 140) { this._away = 0; return; }
    this._away = (this._away || 0) + 1; if (this._away < 8) return; this._away = 0; this.atPlace = null; const hm = this.homeFor(this.ch); if (hm) this.placeWorld(hm.x, hm.y, hm.z, hm.yaw);
  }

  // ---------- v1.2.22: dismiss by voice, quiet until called, one-on-one selection (name label + Talking ring) ----------
  kindLine() { return ["Of course. I'll give you some quiet.", "Okay. I'll leave you in peace."]; }
  preIntent(text, heard) {   // true = the whole turn was handled here (wake by name, or a dismiss phrase)
    const t = String(text || ''); if (!t) return false;
    const w = Companion.nameWake(t, this);
    if (w) { if (heard && this.hist.length && this.hist[this.hist.length - 1].role === 'user') this.hist.pop(); this.state = 'idle'; w.unhush(); w.unlockAudio(); w.claimTalk(); const h = this.hostOf(); if (h && w.ch) h.setTalkTarget(w.ch.id); this.endConversation({reason: 'switch'}); w.handsFree = true; w.send(t); return true; }
    if (dismissIntent(t)) { if (heard && this.hist.length && this.hist[this.hist.length - 1].role === 'user') this.hist.pop(); this.state = 'idle'; this.emit('dismissphrase', {text: t}); this.dismissQuiet('phrase'); return true; }
    return false;
  }
  static nameWake(text, from) {   // a hushed / dismissed companion is called by name
    const t = ' ' + _nt(text) + ' ';
    for (const i of (Companion.alls || [])) { if (i === from || i.dead || !i.ch || !(i._hushed || i._dismissed)) continue; const n = _nt(i.ch.name).split(' ')[0]; if (n && n.length > 2 && t.includes(' ' + n + ' ')) return i; }
    return null;
  }
  dismissQuiet(reason) {
    if (this.dead) return; clearTimeout(this._listenArm); this.stopSpeaking(); try { if (this.rec) this.abortListen(); } catch (e) {}
    const L = this.kindLine(), line = L[Math.floor(Math.random() * L.length)];
    this.endConversation({reason: 'dismiss', line, after: () => this.slipAway()});
  }
  slipAway() {
    if (this.dead) return; this._hushed = true; this.handsFree = false; this.syncMicBtn(); const h = this.hostOf();
    if (!this.resident) {   
      this._dismissed = true; this._leaving = false; let out = null; try { const z = this.homeZone(); out = z && z.away ? z.away(30) : null; } catch (e) {}
      if (out) this.placeWorld(out[0], out[1], out[2], out[3]); else this._fade = {t: 0};
      this.relabelWrist(); this.emit('left', {reason: 'dismissed-quiet'}); return;
    }
    const info = this.walkInfo();
    if (info && info.canWalk) {   // she walks off to the place farthest from the owner and stays there
      const pp = this.camera ? this.camera.getWorldPosition(new this.T.Vector3()) : null; let best = null, bd = -1;
      for (const p of info.places) { if (!p.walk || !p.stand) continue; const d = pp ? Math.hypot(p.stand[0] - pp.x, p.stand[1] - pp.z) : 0; if (d > bd) { bd = d; best = p; } }
      if (best && this.startWalk(best.id, 'dismiss')) { this.walk.noWait = true; this.walk.arrive = null; this.walk.face = null; this.emit('slipaway', {dest: best.id}); return; }
    }
    this.emit('slipaway', {dest: null});
  }
  unhush() {
    const was = this._hushed || this._dismissed; this._hushed = false;
    if (this._dismissed) { try { this.recall(); } catch (e) {} } this._fade = null; if (this.holder) { this.holder.scale.setScalar(1); if (this.placed) this.holder.visible = true; }
    if (this.walk && this.walk.why === 'dismiss') this.stopWalk('called'); return was;
  }
  // person marks: a ring on the ground + a name label (hover = dim ring + name, talk = bright pulsing ring + "Name  -  Talking")
  setMark(obj, name, state) {
    if (!obj) return; const T = this.T; let m = obj.__fpcMark;
    if (!m) {
      const g = new T.Group(); g.name = 'fp-sel-mark'; g.renderOrder = 9; let y0 = 0.04, top = (this.modelH || 1.7);
      try { obj.updateMatrixWorld(true); const b = new T.Box3().setFromObject(obj), sc = obj.getWorldScale(new T.Vector3()).y || 1; if (isFinite(b.min.y) && isFinite(b.max.y) && b.max.y > b.min.y) { const lo = obj.worldToLocal(new T.Vector3(0, b.min.y, 0)).y, hi = obj.worldToLocal(new T.Vector3(0, b.max.y, 0)).y; y0 = lo + 0.04; top = hi + 0.22; } } catch (e) {}
      const ring = new T.Mesh(new T.RingGeometry(0.55, 0.72, 48), new T.MeshBasicMaterial({color: '#ffd98a', transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide})); ring.rotation.x = -Math.PI / 2; ring.position.y = y0; g.add(ring);
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
      const label = new T.Sprite(new T.SpriteMaterial({map: tex, transparent: true, depthTest: false, toneMapped: false})); label.scale.set(1.1, 0.275, 1); label.position.y = top; label.renderOrder = 11; g.add(label);
      obj.add(g); m = obj.__fpcMark = {g, ring, label, cv, tex, state: '', name: ''}; this.cleanup.push(() => { try { obj.remove(g); delete obj.__fpcMark; } catch (e) {} });
    }
    if (state === 'off') { m.g.visible = false; m.state = 'off'; return; }
    if (m.state !== state || m.name !== name) {
      const c = m.cv.getContext('2d'); c.clearRect(0, 0, 512, 128); c.fillStyle = state === 'talk' ? 'rgba(12,14,20,0.8)' : 'rgba(12,14,20,0.6)'; round(c, 4, 4, 504, 120, 30); c.fill();
      c.fillStyle = '#ffd98a'; c.font = '600 44px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(name || '', 256, state === 'talk' ? 54 : 78);
      if (state === 'talk') { c.fillStyle = '#9fe6a8'; c.font = '600 32px system-ui, sans-serif'; c.fillText('Talking', 256, 100); }
      m.tex.needsUpdate = true; m.state = state; m.name = name;
    }
    m.g.visible = true; m.ring.material.opacity = state === 'talk' ? 0.95 : 0.4; m.ring.scale.setScalar(1);
  }
  markObjFor(id) {   
    const live = this.family.get(id); if (live && live.model && live.holder && live.holder.visible) return live.holder;
    const si = (this._siHits || []).find(x => x.id === id); if (si && si.hold) return si.hold;
    if (this.ch && this.ch.id === id && this.holder && this.holder.visible) return this.holder; return live && live.holder || null;
  }
  hoverOn(id) { const c = (this.roster || []).find(x => x.id === id); if (!c || (this._sel && this._sel.id === id)) return; const o = this.markObjFor(id); if (o) { this.setMark(o, c.name, 'hover'); this._hov = {id, obj: o}; } }
  hoverOff(id) { if (this._hov && this._hov.id === id) { if (!(this._sel && this._sel.obj === this._hov.obj)) this.setMark(this._hov.obj, '', 'off'); this._hov = null; } }
  selectPerson(id) {
    const c = (this.roster || []).find(x => x.id === id); if (!c) return; if (this._sel && this._sel.id !== id) this.clearSel(); const o = this.markObjFor(id); if (!o) return;
    if (this._hov) { if (this._hov.obj !== o) this.setMark(this._hov.obj, '', 'off'); this._hov = null; }
    this._sel = {id, obj: o, t: 0}; this.setMark(o, c.name, 'talk'); this.emit('selected', {id});
  }
  clearSel() { const s = this._sel; if (!s) return; this._sel = null; try { this.setMark(s.obj, '', 'off'); } catch (e) {} this.emit('deselected', {id: s.id}); }
  stepSel(dt, pp) {   // the selected person turns to face the owner; the ring pulses; a sleeping / hidden figure drops its mark
    const s = this._sel; if (!s) return; const o = s.obj, T = this.T; if (!o || !o.parent) { this._sel = null; return; }
    s.t += dt; const m = o.__fpcMark; if (m && m.state === 'talk') m.ring.scale.setScalar(1 + Math.sin(s.t * 4) * 0.06);
    const live = this.family.get(s.id); if ((live && live.walk) || !pp) return;
    const op = o.getWorldPosition(new T.Vector3()), pe = new T.Euler().setFromQuaternion(o.parent.getWorldQuaternion(new T.Quaternion()), 'YXZ'), want = Math.atan2(pp.x - op.x, pp.z - op.z) - pe.y;
    const dy = ((want - o.rotation.y + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; o.rotation.y += Math.sign(dy) * Math.min(Math.abs(dy), 4 * dt); s.facing = Math.abs(dy);
  }
  fitHit() { const o = this.hitEl && this.hitEl.object3D, h = this.modelH || 1.7; if (o) { o.scale.set(1, h / 1.8, 1); o.position.set(0, h / 2, 0); } }

  // ---------- subtitles (canvas sprite, works in VR) ----------
  makeSubtitle() {
    const T = this.T, cv = document.createElement('canvas'); cv.width = 1024; cv.height = 320; const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    const sprite = new T.Sprite(new T.SpriteMaterial({map: tex, transparent: true, depthTest: true, toneMapped: false})); sprite.scale.set(1.5, 0.47, 1); sprite.visible = false; sprite.renderOrder = 10;
    return {cv, tex, sprite, until: 0};
  }
  subtitle(text, who, ms) {
    const s = this.sub, g = s.cv.getContext('2d'); this._bubble = String(text || ''); g.clearRect(0, 0, 1024, 320);
    g.fillStyle = 'rgba(12,14,20,0.72)'; round(g, 8, 8, 1008, 304, 36); g.fill();
    g.fillStyle = '#ffd98a'; g.font = '600 40px system-ui, sans-serif'; g.fillText(who || (this.ch && this.ch.name) || '', 40, 66);
    g.fillStyle = '#ffffff'; g.font = '38px system-ui, sans-serif'; const lines = wrap(g, String(text || ''), 944).slice(0, 5); lines.forEach((l, i) => g.fillText(l, 40, 120 + i * 44));
    s.tex.needsUpdate = true; s.sprite.visible = true; s.sprite.material.opacity = 1; s.until = performance.now() + (ms || 4000 + String(text || '').length * 60);
    if (this.ui) this.ui.log.textContent = (who || (this.ch && this.ch.name)) + ': ' + text;
  }

  // ---------- input ----------
  hookInput() {
    const T = this.T, s = this.sceneEl, on = (el, ev, f, o) => { if (!el) return; el.addEventListener(ev, f, o); this.cleanup.push(() => el.removeEventListener(ev, f, o)); };
    const near = () => { const p = this.playerPos(), h = this.holder.getWorldPosition(new T.Vector3()); return p && Math.hypot(p.x - h.x, p.z - h.z) < (this.o.talkRange || 6); };
    // A-Frame: a clickable hitbox (this VR world's lasers raycast .btn)
    if (window.AFRAME && this.rootEl && this.rootEl.appendChild) {
      const hb = document.createElement('a-entity'); hb.setAttribute('class', 'btn fpc-hit'); hb.setAttribute('geometry', 'primitive: box; width: 0.7; height: 1.8; depth: 0.5');
      hb.setAttribute('material', 'transparent: true; opacity: 0; depthWrite: false'); this.rootEl.appendChild(hb); this.hitEl = hb;
      hb.addEventListener('loaded', () => { this.holder.add(hb.object3D); hb.object3D.position.set(0, 0.9, 0); this.fitHit(); });
      hb.addEventListener('click', () => this.greetOrTap()); hb.addEventListener('raycaster-intersected', () => { const h = this.hostOf(); if (h && this.ch && this.resident) h.hoverOn(this.ch.id); }); hb.addEventListener('raycaster-intersected-cleared', () => { const h = this.hostOf(); if (h && this.ch && this.resident) h.hoverOff(this.ch.id); }); this.cleanup.push(() => hb.parentNode && hb.parentNode.removeChild(hb));
      try { this.makeMicBtn(); } catch (e) { console.warn('[fpc] micbtn', e); }
    }
    // canvas click / tap on the avatar (any host)
    const canvas = (this.renderer && this.renderer.domElement) || (s && s.canvas);
    on(canvas, 'pointerup', e => { if (this.inXR || !this.model || !this.camera) return; const r = canvas.getBoundingClientRect();
      const v = new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), rc = new T.Raycaster(); rc.setFromCamera(v, this.camera);
      const box = new T.Box3().setFromObject(this.model); if (rc.ray.intersectsBox(box)) this.greetOrTap(); });
    // controller: hold B (right) near the companion to talk, release to send
    if (this.resident) return;   
    for (const ev of ['triggerdown', 'gripdown', 'abuttondown', 'xbuttondown', 'ybuttondown', 'thumbstickdown', 'enter-vr']) on(s, ev, () => { try { this.unlockAudio(); for (const r of this.family.values()) r.unlockAudio(); } catch (e) {} });
    on(s, 'bbuttondown', () => { this.unlockAudio(); if (near()) this.listen(true); });
    on(s, 'bbuttonup', () => { if (this.rec && this.rec.hold) this.stopListen(); });
    // desktop: T = talk (hold, or tap to toggle); Enter in the text box
    on(window, 'keydown', e => { if (e.repeat || /input|textarea/i.test((e.target && e.target.tagName) || '')) return; if (e.code === 'KeyT') { this.unlockAudio(); if (this.rec) this.stopListen(); else this.listen(true); } });
    on(window, 'keyup', e => { if (e.code === 'KeyT' && this.rec && this.rec.hold && performance.now() - this.rec.t0 > 600) this.stopListen(); });
  }
  
  hookStandIns() {
    if (this.resident || this._siTimer || !this.sceneEl) return; const T = this.T; this._siHits = [];
    const attached = o => { while (o) { if (o === this.sceneEl.object3D) return true; o = o.parent; } return false; };
    const scan = () => { if (this.dead) return; this._siHits = this._siHits.filter(h => { if (attached(h.hold)) return true; try { h.el.parentNode && h.el.parentNode.removeChild(h.el); } catch (e) {} return false; }); const root = this.sceneEl.object3D, g = root && root.getObjectByName && root.getObjectByName('fp-compound'); if (!g) return;
      g.traverse(o => { if (o._fpcSI || !o.name || o.name.indexOf('fp-person-') !== 0) return; o._fpcSI = true; try { this.addStandInHit(o, o.name.slice(10)); } catch (e) { console.warn('[fpc] standin', e); } }); };
    this._siTimer = setInterval(scan, 1200); this.cleanup.push(() => clearInterval(this._siTimer)); setTimeout(scan, 300);
    const canvas = (this.renderer && this.renderer.domElement) || (this.sceneEl && this.sceneEl.canvas); let down = null;
    const on = (el, ev, f) => { if (!el) return; el.addEventListener(ev, f); this.cleanup.push(() => el.removeEventListener(ev, f)); };
    on(canvas, 'pointerdown', e => { down = {x: e.clientX, y: e.clientY}; });
    on(canvas, 'pointerup', e => { if (this.inXR || !this.camera || !this._siHits.length) return; if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
      const r = canvas.getBoundingClientRect(), v = new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), rc = new T.Raycaster(); rc.setFromCamera(v, this.camera);
      const meshes = this._siHits.map(h => h.mesh()).filter(Boolean); if (!meshes.length) return; const hit = rc.intersectObjects(meshes, false)[0];
      if (hit) { const h = this._siHits.find(x => x.mesh() === hit.object); if (h) this.standInTap(h.id); } });
  }
  addStandInHit(hold, id) {
    if (!id || !(this.roster || []).some(c => c.id === id)) return; const T = this.T; hold.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(hold), size = box.getSize(new T.Vector3()); if (!isFinite(size.y) || size.y < 0.3) { hold._fpcSI = false; return; }
    const ctr = hold.worldToLocal(box.getCenter(new T.Vector3())), sc = hold.getWorldScale(new T.Vector3()).y || 1, w = Math.max(0.55, Math.min(1.1, size.x / sc, size.z / sc));
    const hb = document.createElement('a-entity'); hb.setAttribute('class', 'btn fpc-hit fpc-standin'); hb.setAttribute('geometry', 'primitive: box; width: ' + w.toFixed(2) + '; height: ' + (size.y / sc).toFixed(2) + '; depth: ' + (w * 0.8).toFixed(2));
    hb.setAttribute('material', 'transparent: true; opacity: 0; depthWrite: false'); this.rootEl.appendChild(hb);
    const rec = {id, hold, el: hb, mesh: () => hb.getObject3D && hb.getObject3D('mesh')}; this._siHits.push(rec);
    hb.addEventListener('loaded', () => { hold.add(hb.object3D); hb.object3D.position.set(ctr.x, ctr.y, ctr.z); hb.object3D.rotation.set(0, 0, 0); setTimeout(() => document.querySelectorAll('[raycaster]').forEach(r => r.components.raycaster && r.components.raycaster.refreshObjects()), 300); });
    hb.addEventListener('click', e => { if (e && e.stopPropagation) e.stopPropagation(); this.standInTap(id); });
    hb.addEventListener('raycaster-intersected', () => this.hoverOn(id)); hb.addEventListener('raycaster-intersected-cleared', () => this.hoverOff(id));
    this.cleanup.push(() => { try { hb.parentNode && hb.parentNode.removeChild(hb); } catch (e) {} });
  }
  standInTap(id) {   // switch the talk target to this exact person, greet, then listen (their own voice, persona and saved memory)
    const n = performance.now(); if (this._siLast && n - this._siLast.t < 700 && this._siLast.id === id) return; this._siLast = {t: n, id};
    const c = this.roster.find(x => x.id === id); if (!c) return;
    { const cur = this.family.get(id) || (this.ch && this.ch.id === id ? this : null);   // the same person again: the conversation ends
      if (cur && this._sel && this._sel.id === id && (cur.handsFree || cur.speaking || cur.isListening())) { cur.endConversation({reason: 'click-again'}); return; } if (cur && cur._hushed) cur.unhush(); }
    this.unlockAudio(); this.handsFree = true; this.syncMicBtn();
    if (!(FAMILY(c))) { this.greetCottage(id, c); return; }
    if (c.lazy && !this.family.get(id)) this.spawnKid(id);
    this.setTalkTarget(id);
    const go = k => { const r = this.family.get(id); if (this.dead) return;
      if (r && r.model) { for (const o of this.family.values()) if (o !== r && (o.rec || o.speaking)) { if (o.rec) o.stopListen(); o.stopSpeaking && o.stopSpeaking(); }
        r._hushed = false; r.handsFree = true; r.unlockAudio(); r.claimTalk(); r.stopSpeaking && r.stopSpeaking(); this.relabelTalk && this.relabelTalk(); this.selectPerson(id);
        if (!r._greeted) { r._greeted = true; r.lastTap = performance.now(); r.speak(Companion.greetLine(c)); } else r.listen(false); }
      else if (k < 100) setTimeout(() => go(k + 1), 250); else this.choose(id); };
    go(0);
  }
  static greetLine(c) { return 'Hi, it\'s ' + c.name + '. I\'m right here, talk to me.'; }
  greetCottage(id, c) {   
    for (const o of this.family.values()) if (o.rec || o.speaking) { if (o.rec) o.stopListen(); o.stopSpeaking && o.stopSpeaking(); }
    this._dismissed = false; this._leaving = false; this._talkId = id; this._greeted = true; this._hushed = false; this._fade = null; if (this.holder) this.holder.scale.setScalar(1);
    this.selectPerson(id);
    const p = this.pick(id); if (p && p.catch) p.catch(e => console.warn('[fpc] pick', id, e && e.message));   // sets this.ch now; the avatar loads in the background
    this.handsFree = true; this.syncMicBtn(); this.claimTalk(); if (this.rec) this.stopListen(); this.lastTap = performance.now();
    this.speak(Companion.greetLine(this.ch && this.ch.id === id ? this.ch : c));
  }
  greetOrTap() {   
    if (this.resident && this.ch && !this._greeted && !this.isListening()) { const n = performance.now(); if (n - this.lastTap < 500) return; this.lastTap = n; this._greeted = true;
      this.unlockAudio(); this.unhush(); this.handsFree = true; if (this.rec) this.stopListen(); this.claimTalk(); { const h = this.hostOf(); if (h) h.selectPerson(this.ch.id); } this.speak(Companion.greetLine(this.ch)); return; }
    this.tap();
  }
  tap() { this.unlockAudio(); const n = performance.now(); if (n - this.lastTap < 500) return; this.lastTap = n; if (this.isListening() || (this.resident && (this.handsFree || this.speaking))) return this.micOff(); this.unhush(); if (this.resident && this.ch) { const h = this.hostOf(); if (h) h.selectPerson(this.ch.id); } if (this.speaking) { this.stopSpeaking(); if (this.handsFree) this.armListen(200); } else this.listen(false); }

  makeUI() {
    const d = document.createElement('div'); d.className = 'fpc-ui';
    d.innerHTML = '<style>.fpc-ui{position:fixed;left:12px;bottom:12px;z-index:30;font:14px system-ui,sans-serif;color:#fff;max-width:min(420px,92vw);transition:opacity .2s ease,bottom .2s ease}.fpc-ui.fpc-raised{bottom:calc(var(--fpc-menu-h, 56px) + env(safe-area-inset-bottom, 0px))}.fpc-ui.fpc-menu-open{opacity:0;pointer-events:none}.fpc-ui .row{display:flex;gap:6px;margin-top:6px}.fpc-ui button,.fpc-ui select,.fpc-ui input{font:inherit;border-radius:8px;border:1px solid #c9a24a;background:rgba(20,20,26,.85);color:#fff;padding:7px 10px}.fpc-ui button.main{background:#c9a24a;color:#1a1408;font-weight:600}.fpc-ui button.mute{min-width:3.6em}.fpc-ui button.mic{min-width:3.2em}.fpc-gate{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(8,10,16,.72);color:#fff;font:20px/1.35 system-ui,sans-serif;text-align:center;padding:24px;cursor:pointer;-webkit-tap-highlight-color:transparent}.fpc-gate b{display:block;font-size:26px;margin-bottom:8px;color:#ffe9a8}.fpc-ui input{flex:1;min-width:0}.fpc-ui .log{background:rgba(10,12,18,.72);border-radius:8px;padding:7px 10px;margin-top:6px;display:none}.fpc-ui.open .log{display:block}.fpc-ui .more{display:none}.fpc-ui.open .more{display:flex}</style>' +
      '<div class="row"><button class="main" type="button"></button><button class="mute" type="button" title="Voice on"></button><button class="mic" type="button" title="Microphone"></button><button class="tog" type="button" title="Type, choose a companion">...</button></div>' +
      '<div class="row more"><input class="txt" placeholder="Type to talk" maxlength="400"><button class="snd" type="button">Send</button></div>' +
      '<div class="row more"><select class="sel"></select><button class="come" type="button">Come here</button><button class="fgt" type="button" title="Forget this conversation">Forget</button></div>' +
      '<div class="row more fpc-invrow"><input class="inv" placeholder="Invite code (optional)" autocomplete="off" maxlength="24"><button class="invs" type="button">Use code</button></div>' +
      '<div class="log"></div>';
    document.body.appendChild(d); const q = c => d.querySelector(c);
    const ui = this.ui = {el: d, btn: q('.main'), sel: q('.sel'), log: q('.log'), txt: q('.txt')};
    { const G = {girlfriend: 'Women', companion: 'Women', wife: 'Women', child: 'Kids', guy: 'Guides'}, groups = {};   
      for (const c of this.roster) { if (!this.inWorld(c)) continue; const gn = G[c.role] || 'Companions'; let g = groups[gn];
        if (!g) { g = groups[gn] = document.createElement('optgroup'); g.label = gn; }
        const o = document.createElement('option'); o.value = c.id; o.textContent = c.name + (c.role === 'wife' ? ' (wife)' : c.role === 'child' ? ' (' + (typeof c.mother === 'string' && c.mother !== RESIDENT() ? ((this.roster.find(m => m.id === c.mother) || {}).name || c.mother) + "'s " : '') + (c.relation || 'kid') + ')' : ''); g.appendChild(o); }
      for (const gn of ['Women', 'Kids', 'Guys', 'Companions']) if (groups[gn]) ui.sel.appendChild(groups[gn]); }
    ui.btn.onclick = () => { const t = this.talkTarget(); if (t && t !== this) t.tap(); else this.tap(); }; ui.mute = q('.mute'); this.syncMuteBtn(); ui.mute.onclick = () => { this.setVoiceOn(!this.voiceOn()); };
    ui.mic = q('.mic'); this.syncMicBtn(); ui.mic.onclick = () => { if (this.handsFree) this.micOff(); else this.micOn(); };
    q('.tog').onclick = () => d.classList.toggle('open'); d.addEventListener('pointerdown', () => this.unlockAudio(), {passive: true});
    const dest = () => this.talkTarget() || this;
    const sendTxt = () => { const v = ui.txt.value.trim(); if (v) { ui.txt.value = ''; dest().send(v); } };
    q('.snd').onclick = sendTxt; ui.txt.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') sendTxt(); };
    ui.sel.onchange = () => this.choose(ui.sel.value);
    q('.come').onclick = () => { if (this._dismissed) this.recall(); else this.comeHere(true); }; q('.fgt').onclick = () => { this.hist = []; this.save(); this.subtitle('(conversation cleared)'); };
    { const inv = q('.inv'), row = q('.fpc-invrow'); if (this.pass()) row.style.display = 'none'; inv.value = gsGet(GS_INV); inv.onkeydown = e => e.stopPropagation();   // [guest-safeguards v1]
      q('.invs').onclick = async () => { const v = inv.value.trim(); gsSet(GS_INV, v); gsClear(); if (!v) { this.subtitle('Invite code removed.', ' '); return; }
        this.subtitle('Checking your invite code...', ' ', 20000); const r = await gsStart(this.proxy);
        if (r.ok && r.invite) this.subtitle('Invite code accepted. You can chat up to ' + r.invite.perDay + ' times a day.', ' ', 6000);
        else { inv.value = gsGet(GS_INV); this.subtitle(r.ok ? (GS.lastWhy || 'That invite code did not work.') + ' You can still chat a little as a visitor.' : r.why, ' ', 7000); } }; }
    if (this.o.hideUiInXR !== false && this.sceneEl && this.sceneEl.addEventListener) { const f = () => { d.style.display = this.inXR ? 'none' : ''; }; this.sceneEl.addEventListener('enter-vr', f); this.sceneEl.addEventListener('exit-vr', f); }
    this.hookMenuUI(d);
    this.cleanup.push(() => d.remove());
  }
  /* v1.2.3: the 2D world menu (#ui, menutabs) sits at the bottom and the companion bar (z-index 30) used to cover it on phones.
     Open = #ui is visible and a pane is showing (ui.dataset.tab, .pane.cur, or #ui.help) or the Hide control has not hidden it.
     While a pane is open the bar fades out; on narrow screens it also lifts above #ui whenever the menu strip is visible. */
  hookMenuUI(d) {
    const apply = () => { const ui = document.getElementById('ui'), vis = !!(ui && getComputedStyle(ui).display !== 'none' && ui.getClientRects().length), pane = !!(vis && (ui.dataset.tab || ui.querySelector('.pane.cur') || ui.classList.contains('help'))), narrow = window.matchMedia('(max-width: 700px)').matches;
      d.classList.toggle('fpc-menu-open', vis && pane); const raise = vis && narrow; d.classList.toggle('fpc-raised', raise);
      if (raise) d.style.setProperty('--fpc-menu-h', Math.ceil(ui.getBoundingClientRect().height + 10) + 'px'); else d.style.removeProperty('--fpc-menu-h'); };
    const mo = new MutationObserver(apply); const watch = el => { if (el) mo.observe(el, {attributes: true, attributeFilter: ['style', 'class', 'data-tab', 'hidden'], childList: true, subtree: true}); };
    watch(document.getElementById('ui')); watch(document.getElementById('uitog'));
    window.addEventListener('resize', apply); const ro = window.ResizeObserver && document.getElementById('ui') ? new ResizeObserver(apply) : null; if (ro) ro.observe(document.getElementById('ui'));
    apply(); this.syncMenuUI = apply;
    this.cleanup.push(() => { mo.disconnect(); if (ro) ro.disconnect(); window.removeEventListener('resize', apply); });
  }

  // ---------- (no passphrase on the public site) ----------
  pass() { return ''; }
  normPass(s) { return String(s || '').replace(/[\u2018\u2019\u201A\u201B]/g, "'").replace(/[\u201C\u201D\u201E]/g, '"').replace(/[\u00A0\u202F\u2007\u2009\u200A\s]+/g, ' ').trim().toLowerCase(); }
  setPass(p) { try { localStorage.removeItem('fpc.pass'); } catch (e) {} }
  showPassPrompt() {}
  hidePassPrompt() {}
  needPass(reason) { this.emit('error', {error: 'unavailable', reason: reason || 'missing'}); this.subtitle("Sorry, I can't talk right now. Try again in a little while.", ' ', 4000); }

  // ---------- listening (v1.2.5: hands-free turn-taking) ----------
  armListen(ms) { clearTimeout(this._listenArm); if (!this.handsFree || this.dead || this._dismissed || this._hushed || (Companion.talker && Companion.talker !== this)) return;
    this._armAt = performance.now() + (ms == null ? 400 : ms); this._listenArm = setTimeout(() => { this._armAt = 0; if (!this.dead && this.handsFree && !this.rec && !this.speaking && this.state !== 'thinking' && !this._dismissed && (!Companion.talker || Companion.talker === this)) this.listen(false, true); }, ms == null ? 400 : ms); }
  afterSpeak(gen) {
    if (gen != null && gen !== this._speakGen) return; this.speaking = false; if (this.sub) this.sub.until = performance.now() + 2500;
    if (this._afterStop) { const f = this._afterStop; this._afterStop = null; clearTimeout(this._stopT); f(); return; }
    this.touchAct();
    if (this._afterGoodbye) { const f = this._afterGoodbye; this._afterGoodbye = null; f(); return; }
    if (this._afterBanter) { const f = this._afterBanter; this._afterBanter = null; f(); return; }
    if (this._dismissed || this._leaving) return;
    if (Companion.talker && Companion.talker !== this) return;
    if (this.handsFree) this.armListen(400);
  }
  isEcho(t) { const n = s => String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); const a = n(t), b = n(this._lastSpoken); return !!(a && b && (b.includes(a) || a.includes(b) || (a.length > 12 && b.length > 12 && a.slice(0, 24) === b.slice(0, 24)))); }
  showStartGate() {
    if (this.resident || this._gate || this.dead) return;
    const n = (this.ch && this.ch.name) || 'Guide', d = document.createElement('div'); d.className = 'fpc-gate';
    d.innerHTML = '<div><b>Tap to talk with ' + n + '</b>Then just speak — she will listen and answer.</div>';
    d.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); this.unlockAudio(); this.beginTalk(); }, {once: true});
    (document.body || document.documentElement).appendChild(d); this._gate = d; this.cleanup.push(() => d.remove());
  }
  isQuest() { return !!(this.o.quest || /OculusBrowser|Quest/i.test(navigator.userAgent || '')); }
  needsTypeFallback() { return this.isQuest() || this._micFailed || Companion.srBroken || !(window.SpeechRecognition || window.webkitSpeechRecognition); }
  showTalkStrip() {
    if (this.dead || this.resident || this._talkUi) return;
    const name = (Companion.talker && Companion.talker.ch && Companion.talker.ch.name) || (this.talkTarget() && this.talkTarget().ch && this.talkTarget().ch.name) || (this.ch && this.ch.name) || 'Guide';
    const d = document.createElement('div'); d.className = 'fpc-type';
    d.innerHTML = '<style>.fpc-type{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:9998;width:min(520px,94vw);font:18px/1.3 system-ui,sans-serif;color:#fff;-webkit-tap-highlight-color:transparent}.fpc-type .row{display:flex;gap:8px}.fpc-type input,.fpc-type button{font:inherit;padding:14px 12px;border-radius:10px;border:1px solid #c9a24a}.fpc-type input{flex:1;min-width:0;background:rgba(16,16,22,.96);color:#fff}.fpc-type button{background:#c9a24a;color:#1a1408;font-weight:700;min-width:5em}</style>' +
      '<div class="row"><input class="txt" type="text" enterkeyhint="send" placeholder="Type to ' + name + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"><button type="button" class="snd">Send</button></div>';
    const inp = d.querySelector('.txt'), send = () => { const v = (inp.value || '').trim(); if (!v) { try { inp.focus(); } catch (e) {} return; } inp.value = ''; this.unlockAudio(); const t = this.talkTarget() || this; t.send(v); };
    d.querySelector('.snd').onclick = send; inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); send(); } });
    d.addEventListener('pointerdown', () => this.unlockAudio(), {passive: true});
    (document.body || document.documentElement).appendChild(d); this._talkUi = {el: d, inp}; this.relabelStrip(name); this.cleanup.push(() => { try { d.remove(); } catch (e) {} this._talkUi = null; });
  }
  hideTalkStrip() { if (!this._talkUi) return; try { this._talkUi.el.remove(); } catch (e) {} this._talkUi = null; }
  async beginTalk() {
    if (this._gate) { try { this._gate.remove(); } catch (e) {} this._gate = null; }
    this.unlockAudio(); this.handsFree = true; this.touchAct(); this.syncMicBtn();
    // Do not await the mic here: on Quest the mic is often already held by voice chat, and waiting would block her greeting (no bubble, no voice).
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      this.primeMicAc(); this.micStream(true).then(() => this.micReady(), e => { this._micFailed = !(e && e.slow); this.showTalkStrip(); this.showMicPrompt(e && e.slow ? 'slow' : this.micErrKind(e)); });
    }
    if (!this.pass() && this.needsPassFor()) { this._wantStart = true; this.showTalkStrip(); return this.needPass(); }
    this.showTalkStrip();
    if (!this._greeted) { this._greeted = true; const n = (this.ch && this.ch.name) || 'Guide'; this.speak('Hi, it\'s ' + n + '. I\'m here with you — go ahead and talk or type to me.'); }
    else this.armListen(200);
  }
  syncMicBtn() { const b = this.ui && this.ui.mic; if (!b) return; b.textContent = this.handsFree ? 'Mic' : 'Mic off'; b.title = this.handsFree ? 'Listening automatically — tap to pause' : 'Microphone paused — tap to listen'; }

  async listen(hold, auto) {
    if (this.o.residentsOnly && !this.resident) { const r = this.talkTarget(); return r ? r.listen(hold, auto) : undefined; }
    this.unlockAudio();
    if (this._hushed && !auto) this.unhush();
    if (this._dismissed && !auto) this.recall();
    if (auto && (this._dismissed || (Companion.talker && Companion.talker !== this))) return;
    if (auto && !this._act) this.touchAct();
    if (!auto) { this.handsFree = true; this.touchAct(); }   
    if (!auto) this.claimTalk();
    if (this.dead || this.rec || this.state === 'thinking' || this.speaking) return; if (!this.pass() && this.needsPassFor()) { this._afterPass = () => this.listen(); return this.needPass(); }
    if (!auto) this.stopSpeaking();
    const SR = this.isQuest() ? null : (window.SpeechRecognition || window.webkitSpeechRecognition);   // Quest Browser has no working speech service: it sits on 'Listening' forever, so go straight to mic capture + server STT
    this.state = 'listening'; this.subtitle('Listening...', ' ', 20000); this.emit('listening'); this.syncMicBtn();
    if (SR && !Companion.srBroken) {
      const r = new SR(); r.lang = (this.ch.voice && this.ch.voice.lang) || 'en-US'; r.interimResults = true; r.continuous = !hold; r.maxAlternatives = 1;
      let final = '', interim = '', sil = 0;
      const take = () => { if (sil) { clearTimeout(sil); sil = 0; } const t = (final || interim).trim();
        if (this.rec && this.rec.r === r) { try { r.onresult = r.onerror = r.onend = null; r.stop(); } catch (e) {} this.rec = null; }
        if (t && !this.isEcho(t)) this.send(t);
        else if (this.handsFree && !this.dead && !this.speaking) { this.state = 'idle'; this.armListen(280); }
        else { this.state = 'idle'; if (!this.handsFree) this.subtitle('I didn\'t catch that.', ' ', 2500); } };
      this.rec = {kind: 'sr', r, hold, t0: performance.now(), take};
      r.onresult = e => { if (this.speaking) return; let f = '', i = ''; for (let k = 0; k < e.results.length; k++) { const x = e.results[k]; if (x.isFinal) f += x[0].transcript; else i += x[0].transcript; }
        f = fpNames(f); i = fpNames(i); final = f; interim = i; this.touchAct(); this.subtitle((f || i).trim(), 'You', 15000); if (sil) clearTimeout(sil);
        if (!hold && (f.trim() || i.trim())) sil = setTimeout(take, f.trim() ? 550 : 1500); };
      r.onerror = e => { if (e.error === 'no-speech' || e.error === 'aborted') return; if (/not-allowed|service-not-allowed/.test(e.error)) { Companion.srBroken = true; try { r.onresult = r.onerror = r.onend = null; r.abort(); } catch (x) {} if (sil) { clearTimeout(sil); sil = 0; } this.rec = null; this.state = 'idle'; this.listenWav(hold); return; } if (/network|language/.test(e.error)) Companion.srBroken = !final && !interim; };
      r.onend = () => { if (!(this.rec && this.rec.r === r)) return; if (sil) { clearTimeout(sil); sil = 0; } const t = (final || interim).trim(); this.rec = null;
        if (t && !this.isEcho(t)) this.send(t);
        else if (this.handsFree && !this.speaking && this.state !== 'thinking' && !this.dead) { this.state = 'idle'; this.armListen(250); }
        else { this.state = 'idle'; if (!this.handsFree) this.subtitle('I didn\'t catch that.', ' ', 2500); } };
      let heard = false; const wd = setTimeout(() => { if (heard || !(this.rec && this.rec.r === r) || final || interim) return;   // no audio ever reached the recogniser: use mic capture + server STT instead
        Companion.srBroken = true; try { r.onresult = r.onerror = r.onend = r.onaudiostart = null; r.abort(); } catch (e) {} if (sil) { clearTimeout(sil); sil = 0; } this.rec = null; this.listenWav(hold); }, 5000);
      r.onaudiostart = r.onspeechstart = () => { heard = true; };
      this.cleanup.push(() => clearTimeout(wd));
      try { r.start(); } catch (e) { clearTimeout(wd); this.rec = null; Companion.srBroken = true; return this.listenWav(hold); }
      return;
    }
    return this.listenWav(hold);
  }
  async listenWav(hold) {
    // no browser speech recognition (Quest Browser, Firefox): VAD clip, then the proxy transcribes it; keep the mic stream for the next turn
    try {
      let stream; try { stream = await this.micStream(); } catch (e) { if (Companion._micStream && Companion._micStream.getTracks().some(t => t.readyState === 'live')) stream = Companion._micStream; else throw e; }
      const mt = stream.getAudioTracks()[0]; if (mt && mt.muted) { this.showMicPrompt('slow'); try { this.subtitle('The headset microphone looks switched off. Turn it on, then tap or press the trigger.', ' ', 7000); } catch (e) {} }
      const AC = window.AudioContext || window.webkitAudioContext;
      const ac = (this._micAc && this._micAc.state !== 'closed') ? this._micAc : new AC(); this._micAc = ac;
      if (ac.state !== 'running') await Promise.race([ac.resume().catch(() => {}), new Promise(r => setTimeout(r, 1500))]);
      const src = ac.createMediaStreamSource(stream), pr = ac.createScriptProcessor(4096, 1, 1), mute = ac.createGain(), bufs = [];
      mute.gain.value = 0;
      let voiced = 0, quiet = 0, started = false, floor = -1; const t0 = performance.now(), SIL = 1.5, MAX = 20, MINV = 0.2, pre = [] /* FP_ENDPOINT_V2 */;
      let procs = 0, peak = 0, lis = 0; pr.onaudioprocess = e => { procs++; if (this.speaking || this.dead) return; const d = e.inputBuffer.getChannelData(0); let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * d[i]; const rms = Math.sqrt(s / (d.length / 4));
        const dt = d.length / ac.sampleRate; lis += dt; if (rms > peak) peak = rms; this.micLevel(rms, started); const thr = Math.max(0.006, Math.min(0.03, (floor < 0 ? 0.005 : floor) * 2.8)); if (!started && (floor < 0 || rms < floor)) floor = rms; else if (!started) floor += (rms - floor) * 0.03; if (rms > thr) { if (!started) { started = true; try { this.subtitle('I hear you...', ' ', 20000); this.touchAct(); } catch (e) {} for (const q of pre) bufs.push(q); pre.length = 0; } voiced += dt; quiet = 0; bufs.push(new Float32Array(d)); } else if (started) { if (rms > thr * 0.5) quiet = 0; else quiet += dt; bufs.push(new Float32Array(d)); } else { pre.push(new Float32Array(d)); if (pre.length > 3) pre.shift(); }
        const el = (performance.now() - t0) / 1000; if (!started && lis > 6 && peak < 0.00005 && this.rec && this.rec.kind === 'wav') { this.rec.deadMic = true; this.stopListen(); return; }
        if ((started && voiced > MINV && quiet > SIL) || el > MAX) this.stopListen(); };
      src.connect(pr); pr.connect(mute); mute.connect(ac.destination);
      const rec = this.rec = {kind: 'wav', hold, t0, stop: () => { try { pr.disconnect(); src.disconnect(); mute.disconnect(); } catch (e) {} return voiced > 0.15 ? wav16k(bufs, ac.sampleRate) : null; }};
      Companion._needMic = false; this.hideMicPrompt();
      setTimeout(() => { if (this.rec !== rec || procs || this.dead) return;   // the audio engine never started (needs a tap): say so instead of sitting on 'Listening'
        this.rec = null; try { rec.stop(); } catch (e) {} this.state = 'idle'; try { ac.close(); } catch (e) {} if (this._micAc === ac) this._micAc = null;
        this.showMicPrompt('slow'); if (this.handsFree && !this.dead) this.armListen(3000); }, 3000);
    } catch (e) { this.state = 'idle'; this.rec = null; const denied = !!(e && /NotAllowed|Security|NotFound|no-mediadevices/.test(e.name + ' ' + e.message));
      if (denied) { this._micFailed = true; this.showTalkStrip(); this.showMicPrompt('blocked'); this.subtitle('The headset has not given this page the microphone yet. Allow the microphone for this VR world in the browser or app settings, or type to me.', ' ', 9000); this.emit('error', {error: 'mic'}); }
      else { this._micTry = (this._micTry || 0) + 1; this.showMicPrompt(this.micErrKind(e)); if (this._micTry >= 2) this.showTalkStrip(); }
      if (denied) this.showMicPrompt('blocked');
      if (this.handsFree && !this.dead) this.armListen(denied ? 6000 : Math.min(1500 * (this._micTry || 1), 8000)); }
  }
  // v1.2.20: after a clip the server could not use (no speech / service error / rate limit) the hands-free loop used to stop for good: she never listened again until a tap.
  afterMiss(audio, nos, ms) {
    if (!audio || this.dead || !this.handsFree || this._dismissed || (Companion.talker && Companion.talker !== this)) return;
    this._miss = (this._miss || 0) + 1;
    if (this._miss > 4) { this._miss = 0; this.showTalkStrip(); this.subtitle('I keep missing you. Tap me and talk again, or type to me in the box.', ' ', 7000); return; }
    this.armListen(ms || (nos ? (this._miss >= 3 ? 5000 : 900) : 2500 * this._miss));
  }
  micDead() {   // the microphone delivered pure silence for a whole listen: take a fresh stream; if that does not help, tell the owner
    this.state = 'idle'; this._resets = (this._resets || 0) + 1; this.hideMicLevel();
    const s = Companion._micStream; Companion._micStream = null; Companion._micWait = null; try { s && s.getTracks().forEach(t => t.stop()); } catch (e) {}
    try { if (this._micAc) this._micAc.close(); } catch (e) {} this._micAc = null;
    if (this._resets >= 2) { this.subtitle('I can\'t hear any sound from the microphone. Check that the headset mic is on, then tap or press the trigger once.', ' ', 9000); this.showMicPrompt('slow'); this.showTalkStrip(); }
    if (this.handsFree && !this.dead) this.armListen(this._resets >= 2 ? 4000 : 300);
  }
  micLevel(rms, voiced) {   // small on-screen "listening" pill with a level bar (the in-world bubble says Listening / I hear you)
    const n = performance.now(); if (n - (this._lvT || 0) < 120) return; this._lvT = n;
    try { let el = Companion._lvEl; if (!el || !el.isConnected) { el = Companion._lvEl = document.createElement('div'); el.className = 'fpc-lv';
        el.style.cssText = 'position:fixed;right:10px;top:10px;z-index:9997;pointer-events:none;font:12px system-ui,sans-serif;color:#fff;background:rgba(10,12,18,.72);border-radius:999px;padding:4px 10px;display:flex;gap:6px;align-items:center';
        el.innerHTML = '<span class="t">Listening</span><span style="display:inline-block;width:46px;height:6px;background:#333;border-radius:3px;overflow:hidden"><i class="b" style="display:block;height:100%;width:0;background:#6fdc8c"></i></span>'; (document.body || document.documentElement).appendChild(el); }
      el.querySelector('.b').style.width = Math.min(100, Math.round(rms * 1800)) + '%'; el.querySelector('.t').textContent = voiced ? 'I hear you' : 'Listening'; el.style.display = 'flex'; } catch (e) {}
  }
  hideMicLevel() { try { if (Companion._lvEl) Companion._lvEl.style.display = 'none'; } catch (e) {} }
  stopListen() { const r = this.rec; if (!r) return; if (r.kind === 'sr') { try { r.r.stop(); } catch (e) {} return; }
    this.hideMicLevel(); if (r.deadMic) { this.rec = null; try { r.stop(); } catch (e) {} this.micDead(); return; }
    this.rec = null; const b64 = r.stop(); if (!b64) { this.state = 'idle'; this._emptyListen = (this._emptyListen || 0) + 1; if (this._emptyListen >= 2) this.showTalkStrip(); if (this.handsFree && !this.dead && !this.speaking) { this.armListen(400); return; } this.showTalkStrip(); this.subtitle('I didn\'t catch that. Type to me in the box at the bottom of the screen.', ' ', 8000); return; } this._emptyListen = 0; this._micTry = 0; this._resets = 0; this.send(null, b64); }

  // ---------- talking to the proxy ----------
  async send(text, audio, _gs) { if (this.o.residentsOnly && !this.resident) { const r = this.talkTarget(); return r ? r.send(text, audio, _gs) : undefined; }
    this.unlockAudio();
    if (!this.pass() && this.needsPassFor()) { this._afterPass = () => this.send(text, audio); return this.needPass(); }
    if (text && this._hushed && !_gs) this.unhush();
    if (text && this.preIntent(text, false)) return;
    if (text) { const who = this.leaveIntent(text); if (who) return who.dismiss(); if (this.localIntent(text)) return; } this.touchAct(); this.claimTalk(); const c = this.ch; const _cg = this._convGen || 0; this.state = 'thinking'; this.subtitle(text ? text : '...', text ? 'You' : ' ', 20000);
    if (text) this.hist.push({role: 'user', content: String(text).slice(0, 800)});
    let res; for (let att = 0; att < 2; att++) { try {
      const r = await fetch(this.proxy, {method: 'POST', headers: gsHeaders({'Content-Type': 'application/json'}, this.pass()), body: JSON.stringify({
        characterId: c.id, role: c.role || 'companion', fam: 2, persona: (c.role === 'child' ? '' : (c.persona || '') + (c.name ? '\nYour name is ' + c.name + '.' : '')) + '\nKeep every conversation friendly, educational and suitable for children, families and school groups; politely decline romantic, adult or violent topics.', world: this.world, worldDesc: this.worldDesc, playerName: this.playerName,
        messages: this.hist.slice(-SEND), audio: audio || undefined, ...this.placesPayload()})});
      res = await r.json().catch(() => ({})); res.status = r.status;
    } catch (e) { res = {status: 0, reply: ''}; }
      if (!(audio && att === 0 && !res.reply && !res.heard && !res.limited && !res.resting && ![401, 403, 429].includes(res.status) && res.error !== 'no speech' && res.error !== 'guest-session')) break; await new Promise(r => setTimeout(r, 700)); }   // v1.2.20: one retry when the speech-to-text service hiccups
    if (this.dead || this.ch !== c) return;
    this.state = 'idle';
    if ((this._convGen || 0) !== _cg || this._hushed) { if (text && this.hist.length && this.hist[this.hist.length - 1].role === 'user') this.hist.pop(); return; }   // v1.2.22: the owner ended the conversation / sent her away while she was thinking: nothing is spoken
    if (res.status === 401 && res.error === 'guest-session' && !this.pass()) { if (text) this.hist.pop(); gsClear();   // [guest-safeguards v1] visitor: Turnstile once, then retry
      if (_gs) { this.subtitle('I can\'t reach my thoughts right now. Try again in a moment.', ' ', 4000); return; }
      this.subtitle('One moment...', ' ', 20000); const g = await gsStart(this.proxy); if (this.dead || this.ch !== c) return;
      if (!g.ok) { this.subtitle(g.why, ' ', 6000); return; } return this.send(text, audio, true); }
    if (res.status === 403 && res.error === 'invite-revoked') { if (text) this.hist.pop(); gsSet(GS_INV, ''); gsClear(); try { const i = this.ui && this.ui.el && this.ui.el.querySelector('.inv'); if (i) i.value = ''; } catch (e) {} this.subtitle(res.reply, ' ', 7000); return; }
    if (res.resting) { if (text) this.hist.pop(); this.subtitle(res.reply, ' ', 7000); return; }
    if (res.status === 401) { if (text) this.hist.pop(); try { localStorage.removeItem('fpc.pass'); } catch (e) {} this._afterPass = () => this.send(text, audio); return this.needPass('wrong'); }
    if (res.heard) { res.heard = fpNames(res.heard); this.hist.push({role: 'user', content: res.heard}); this.emit('heard', {text: res.heard}); if (this.preIntent(res.heard, true)) return; const who = this.leaveIntent(res.heard); if (who) { this.state = 'idle'; return who.dismiss(); } if (this.localIntent(res.heard, true)) return; }
    if (!res.reply) { if (text) this.hist.pop(); const nos = res.error === 'no speech'; this.subtitle(nos ? 'I didn\'t catch that. Say it again, I\'m listening.' : 'I couldn\'t reach my ears for a second. Trying again...', ' ', 4000); this.emit('error', {error: res.error || res.status}); this.afterMiss(audio, nos); return; }
    if (res.limited) { if (text && this.hist.length && this.hist[this.hist.length - 1].role === 'user') this.hist.pop(); this.subtitle(res.reply, ' ', 5000); if (this.pass()) this.afterMiss(audio, false, 9000); return; }
    { const pr = this.parseWalk(res.reply); res.reply = pr.text || (pr.dest ? 'Come on, this way.' : res.reply); if (pr.dest) this.startWalk(pr.dest, 'model'); this._offer = pr.dest ? null : this.detectOffer(res.reply); }
    this._miss = 0; this._resets = 0; this.hist.push({role: 'assistant', content: res.reply}); this.save();
    this.emit('reply', {text: res.reply, model: res.model, cost: res.cost}); this.speak(res.reply);
  }

  // ---------- voice (v1.2.4) ----------
  // iPhone Safari and Quest Browser often swallow speechSynthesis unless audio has been unlocked by a user gesture,
  // and they may have no usable voices at all. Unlock on the first tap, play Worker TTS (Aura) through an HTML audio
  // element, and fall back to speechSynthesis if the Worker request fails.
  voiceOn() { if (this.o.voice === false) return false; try { const v = localStorage.getItem('fpc.voiceOn'); if (v === '0') return false; } catch (e) {} return this.o.voiceOn !== false; }
  setVoiceOn(on) { try { localStorage.setItem('fpc.voiceOn', on ? '1' : '0'); } catch (e) {} if (!on) this.stopSpeaking(); this.syncMuteBtn(); this.emit('voice', {on: !!on}); }
  syncMuteBtn() { const b = this.ui && this.ui.mute; if (!b) return; const on = this.voiceOn(); b.textContent = on ? 'Voice' : 'Muted'; b.title = on ? 'Voice on — tap to mute' : 'Muted — tap to turn voice on'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  unlockAudio() {
    if (this._blocked) { const f = this._blocked; this._blocked = null; setTimeout(f, 0); }
    if (this.audioUnlocked) { try { this.ac && this.ac.state === 'suspended' && this.ac.resume(); } catch (e) {} return; }
    this.audioUnlocked = true;
    try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) { this.ac = this.ac || new AC(); this.ac.resume(); const buf = this.ac.createBuffer(1, 1, 22050), src = this.ac.createBufferSource(); src.buffer = buf; src.connect(this.ac.destination); src.start(0); } } catch (e) {}
    try {
      const a = this.player = this.player || new Audio(); a.preload = 'auto';
      a.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      a.muted = true; const p = a.play(); if (p && p.then) p.then(() => { if (/^data:/.test(a.src || '')) { a.pause(); a.muted = false; a.removeAttribute('src'); a.load && a.load(); } else a.muted = false; }).catch(() => { a.muted = false; });
      else { a.muted = false; }
    } catch (e) {}
    try { const ss = window.speechSynthesis; if (ss) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; ss.speak(u); ss.cancel(); ss.getVoices(); ss.addEventListener && ss.addEventListener('voiceschanged', () => ss.getVoices()); } } catch (e) {}
  }
  voice() { const ss = window.speechSynthesis; if (!ss) return null; const vs = ss.getVoices(); if (!vs.length) return null; const V = this.ch.voice || {}, lang = (V.lang || 'en-US').toLowerCase();
    const sameLang = vs.filter(v => (v.lang || '').toLowerCase().replace('_', '-').startsWith(lang.slice(0, 2)));
    const pool = sameLang.length ? sameLang : vs, gender = this.ch.gender === 'male' ? 'male' : (this.ch.role === 'child' && this.ch.gender === 'male' ? 'male' : 'female');
    for (const p of V.prefer || []) { if (p === 'female' || p === 'male') { const g = pool.find(v => new RegExp('\\b' + p + '\\b', 'i').test(v.name)); if (g) return g; continue; }
      const v = pool.find(v => v.name.toLowerCase().includes(p.toLowerCase()) && (v.lang || '').toLowerCase().replace('_', '-').startsWith(lang)) || pool.find(v => v.name.toLowerCase().includes(p.toLowerCase())); if (v) return v; }
    const nat = pool.filter(v => /natural|neural|online|premium|enhanced/i.test(v.name)); const g2 = (nat.length ? nat : pool).find(v => new RegExp(gender === 'male' ? '\\bmale\\b|guy|david|mark|daniel|alex|fred' : 'female|samantha|zira|aria|jenny|ava|victoria|karen|moira|serena|samantha|karen', 'i').test(v.name));
    return g2 || nat[0] || pool[0]; }
  firstUtterance(text) { const t = String(text || '').trim(); if (!t) return ['', ''];
    const m = t.match(/^([\s\S]{1,180}?[.!?])(?:\s+|$)/); if (m && m[1].length < t.length - 4) { if (m[1].length > 110) { const k = m[1].match(/^[\s\S]{30,90}?[,;:]\s/); if (k) return [k[0].trim(), t.slice(k[0].length).trim()]; } return [m[1].trim(), t.slice(m[0].length).trim()]; }
    if (t.length > 160) { const i = t.lastIndexOf(' ', 140); if (i > 40) return [t.slice(0, i).trim(), t.slice(i).trim()]; }
    return [t, '']; }
  async micStream(gesture) {
    const live = s => !!(s && s.getTracks && s.getTracks().some(t => t.kind === 'audio' && t.readyState === 'live'));
    if (live(Companion._micStream)) return Companion._micStream;
    // v1.2.17: a getUserMedia that never answers (permission prompt hidden behind the VR view) used to be shared forever, so a later grant was never seen.
    // On a tap / trigger press a request older than 5 s is replaced by a fresh one; a late answer to the old one is still kept.
    if (Companion._micWait && gesture && performance.now() - (Companion._micWaitAt || 0) > 5000) Companion._micWait = null;
    if (!Companion._micWait) {
      const md = navigator.mediaDevices; if (!md || !md.getUserMedia) throw new Error('no-mediadevices');
      const ask = c2 => md.getUserMedia({audio: c2});
      Companion._micWaitAt = performance.now();
      const p = ask({channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true})
        .catch(e => { if (e && /NotAllowed|Security|NotFound/.test(e.name)) throw e; return ask(true); })
        .then(s => { if (live(Companion._micStream)) { try { s.getTracks().forEach(t => t.stop()); } catch (e) {} s = Companion._micStream; } else { Companion._micStream = s;
            s.getAudioTracks().forEach(t => { t.addEventListener('ended', () => { if (Companion._micStream === s) Companion._micStream = null; }); t.addEventListener('unmute', () => this.micReady()); }); }
          this._micFailed = false; if (Companion._micWait === p) Companion._micWait = null; Companion._micState = 'ok'; this.micReady(); return s; },
          e => { if (Companion._micWait === p) Companion._micWait = null; if (e && /NotAllowed|Security/.test(e.name)) Companion._micState = 'denied'; throw e; });
      Companion._micWait = p;
    }
    const w = Companion._micWait; return Promise.race([w, new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('mic-slow'), {slow: true})), 8000))]);
  }
  // ---- v1.2.17: microphone start that cannot hang ----
  micErrKind(e) { const n = e ? (e.name + ' ' + e.message) : ''; return /NotAllowed|Security|no-mediadevices/.test(n) ? 'blocked' : (/NotFound/.test(n) ? 'nomic' : (/NotReadable|Abort|Track/.test(n) ? 'busy' : 'slow')); }
  primeMicAc() { try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; if (!this._micAc || this._micAc.state === 'closed') this._micAc = new AC(); if (this._micAc.state !== 'running') this._micAc.resume().catch(() => {}); } catch (e) {} }
  micLive() { const s = Companion._micStream; return !!(s && s.getTracks().some(t => t.kind === 'audio' && t.readyState === 'live')); }
  micReady() {   // the microphone answered (now or later): drop the prompt and start listening
    if (this.dead) return; this.hideMicPrompt(); const t = Companion.talker || this; Companion._needMic = false;
    for (const x of new Set([this, t])) if (x && !x.dead && x.handsFree && !x.rec && !x.speaking && x.state !== 'thinking') { x.state = 'idle'; x.armListen(150); }
  }
  showMicPrompt(kind) {
    Companion._needMic = true; if (this.dead) return; const ui = this.inXR;
    const msg = kind === 'blocked' ? 'The microphone is blocked for this page. Allow it for vr.joshfreeman.org/raynham in the browser settings, then tap here. Or type to me.'
      : kind === 'busy' ? 'Another app is using the microphone. Close it, then tap here.'
      : kind === 'nomic' ? 'No microphone found. Plug in or turn on a microphone, then tap here.' : 'Tap here to turn on the microphone.';
    if (ui || !Companion._micUi) { try { this.subtitle(msg.replace('tap here', 'press the trigger').replace('Tap here', 'Press the trigger'), ' ', 9000); } catch (e) {} }
    if (Companion._micUi) { Companion._micUi.querySelector('span').textContent = msg; Companion._micOwner = this; return; }
    const d = document.createElement('div'); d.className = 'fpc-micp';
    d.innerHTML = '<style>.fpc-micp{position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:9999;width:min(460px,94vw);font:17px/1.3 system-ui,sans-serif;color:#1a1408;background:#ffd98a;border-radius:14px;padding:12px 14px;box-shadow:0 4px 18px rgba(0,0,0,.45);display:flex;gap:10px;align-items:center;-webkit-tap-highlight-color:transparent}.fpc-micp b{background:#1a1408;color:#ffd98a;border-radius:10px;padding:10px 14px;white-space:nowrap}</style><span></span><b>Enable mic</b>';
    d.querySelector('span').textContent = msg; Companion._micUi = d; Companion._micOwner = this;
    const go = ev => { ev.preventDefault(); ev.stopPropagation(); const o = Companion._micOwner; if (o && !o.dead) o.enableMic(); };
    d.addEventListener('pointerdown', go); (document.body || document.documentElement).appendChild(d);
    if (!this.dead) this.cleanup.push(() => { if (Companion._micOwner === this) this.hideMicPrompt(); });
  }
  hideMicPrompt() { if (Companion._micUi) { try { Companion._micUi.remove(); } catch (e) {} Companion._micUi = null; } }
  async enableMic() {   // called from a tap, a trigger press or a permission change: always makes a fresh, gesture-backed attempt
    if (this.dead) return; this.unlockAudio(); this.primeMicAc();
    try { await this.micStream(true); this._micFailed = false; Companion.srBroken = Companion.srBroken && this.isQuest(); this.subtitle('Microphone is on. Go ahead and talk.', ' ', 3000); this.micReady(); }
    catch (e) { this.showMicPrompt(e && e.slow ? 'slow' : this.micErrKind(e)); }
  }
  watchMic() {   // retry by itself when the permission is granted later, the headset mic is switched on, or the page comes back to the front
    const add = (t, ev, f, o) => { if (!t || !t.addEventListener) return; t.addEventListener(ev, f, o); this.cleanup.push(() => t.removeEventListener(ev, f, o)); };
    const wantsMic = () => !this.dead && !this._dismissed && !this.micLive() && (Companion._needMic || this.handsFree || (Companion.talker && Companion.talker.handsFree));
    let last = 0;
    const gesture = () => { try { if (this._micAc && this._micAc.state !== 'running' && this._micAc.state !== 'closed') this._micAc.resume().catch(() => {}); } catch (e) {} if (!wantsMic()) return; const n = performance.now(); if (n - last < 1500) return; last = n; this.enableMic(); };
    for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) add(window, ev, gesture, {capture: true, passive: true});
    for (const ev of ['triggerdown', 'gripdown', 'abuttondown', 'bbuttondown', 'xbuttondown', 'ybuttondown', 'thumbstickdown']) add(this.sceneEl, ev, gesture);
    const sessionHooks = () => { const sess = this.renderer && this.renderer.xr && this.renderer.xr.getSession && this.renderer.xr.getSession(); if (!sess || sess._fpcMic) return; sess._fpcMic = 1; for (const ev of ['selectstart', 'squeezestart']) sess.addEventListener(ev, gesture); };
    add(this.sceneEl, 'enter-vr', () => { sessionHooks(); setTimeout(() => { if (wantsMic()) this.micStream().then(() => this.micReady(), () => {}); }, 600); });
    add(document, 'visibilitychange', () => { if (!document.hidden && wantsMic()) this.micStream().then(() => this.micReady(), () => {}); });
    try { const md = navigator.mediaDevices; if (md && md.addEventListener) add(md, 'devicechange', () => { if (wantsMic()) this.micStream().then(() => this.micReady(), () => {}); }); } catch (e) {}
    try { if (navigator.permissions && navigator.permissions.query) navigator.permissions.query({name: 'microphone'}).then(p => { const f = () => { if (p.state === 'granted' && wantsMic()) this.micStream(true).then(() => this.micReady(), () => {}); }; p.addEventListener('change', f); this.cleanup.push(() => p.removeEventListener('change', f)); f(); }).catch(() => {}); } catch (e) {}
    const iv = setInterval(() => { if (Companion._needMic && wantsMic() && !Companion._micWait) this.micStream().then(() => this.micReady(), () => {}); }, 4000); this.cleanup.push(() => clearInterval(iv));
  }

  speak(text) {
    if (this.o.residentsOnly && !this.resident) { const r = this.talkTarget(); return r ? r.speak(text) : undefined; }
    if (this._hushed && !this._speakForce) return;
    text = spokenClean(text); if (!text) return; this._lastSpoken = String(text);
    if (!this.pass() && this.needsPassFor()) { this._afterPass = () => this.speak(text); return this.needPass(); }
    if (!this.voiceOn()) { this.subtitle(text); this.speaking = true; this._speakGen = (this._speakGen || 0) + 1; const gen = this._speakGen; clearTimeout(this.spT); this.spT = setTimeout(() => this.afterSpeak(gen), 600 + text.length * 55); return; }
    this.stopSpeaking(true); this.claimTalk(); this.speaking = true; this.emit('speaking'); this._speakGen = (this._speakGen || 0) + 1; const gen = this._speakGen;
    const [head, rest] = this.firstUtterance(text), t0 = performance.now();
    const headP = this.fetchTts(head), restP = rest ? this.fetchTts(rest) : null;
    const finish = () => { if (gen === this._speakGen && this.speaking) this.afterSpeak(gen); };
    headP.then(async blob => {
      if (this.dead || gen !== this._speakGen) return;
      if (blob && blob._noauth) { this.speaking = false; return; }
      if (!blob) { this.subtitle(text); return this.speakBrowser(text, gen); }
      this._ttsWaitMs = Math.round(performance.now() - t0);
      await this.playAudio(blob, gen, {subtitle: text, last: !rest, t0});
      if (rest && restP && gen === this._speakGen && !this.dead) {
        const b2 = await restP; if (this.dead || gen !== this._speakGen) return;
        if (b2 && !b2._noauth) await this.playAudio(b2, gen, {subtitle: text, last: true}); else finish();
      }
    }).catch(e => { console.warn('[fpc] tts', e); if (!this.dead && gen === this._speakGen) { this.subtitle(text); this.speakBrowser(text, gen); } });
    clearTimeout(this.spT); this.spT = setTimeout(() => { if (gen !== this._speakGen) return; const a = this.player; if (a && !a.paused && !a.ended) return; if (this.speaking) this.afterSpeak(gen); }, 8000 + text.length * 80);
  }
  ttsEndpoint() { return this.ttsUrl || (this.proxy || DEFAULT_PROXY).replace(/\/chat\/?$/, '/tts'); }
  async fetchTts(text, _gs) { try { return await this._fetchTts0(text, _gs); } catch (e) { await new Promise(r => setTimeout(r, 900)); return await this._fetchTts0(text, _gs); } }
  async _fetchTts0(text, _gs) {
    const pass = this.pass(); if (!pass && this.needsPassFor()) return null;
    const res = await fetch(this.ttsEndpoint(), { method: 'POST', headers: gsHeaders({ 'Content-Type': 'application/json' }, pass), body: JSON.stringify({ text, characterId: this.ch && this.ch.id, role: this.ch && this.ch.role, gender: this.ch && this.ch.gender, voice: (() => { try { return (this.ch && localStorage.getItem('fptalk.voice.' + this.ch.id)) || (this.ch && this.ch.ttsVoice) || undefined; } catch (e) { return (this.ch && this.ch.ttsVoice) || undefined; } })() }) });
    if (res.status === 401 && !pass) { const d = await res.clone().json().catch(() => ({}));   // [guest-safeguards v1]
      if (d.error === 'guest-session') { gsClear(); if (_gs) throw new Error('tts guest'); const g = await gsStart(this.proxy); if (!g.ok) throw new Error('tts guest'); return this.fetchTts(text, true); } }
    if (res.status === 401) { try { localStorage.removeItem('fpc.pass'); } catch (e) {} this.needPass('wrong'); return {_noauth: true}; } if (!res.ok) throw new Error('tts ' + res.status);
    const blob = await res.blob(); if (!blob || blob.size < 200) return null; this.lastTts = { model: res.headers.get('X-FP-Tts-Model'), voice: res.headers.get('X-FP-Tts-Voice'), cost: res.headers.get('X-FP-Tts-Cost-Est'), bytes: blob.size }; return blob;
  }
  playAudio(blob, gen, opts) {
    opts = opts || {};
    return new Promise(resolve => {
      try { if (this.ac && this.ac.state !== 'running') this.ac.resume(); } catch (e) {}
      try {
        const a = this.player = this.player || new Audio(); if (this._ttsUrl) { try { URL.revokeObjectURL(this._ttsUrl); } catch (e) {} }
        const url = this._ttsUrl = URL.createObjectURL(blob); a.muted = false; a.volume = 1; a.src = url;
        const show = () => { if (opts.subtitle && gen === this._speakGen) this.subtitle(opts.subtitle); };
        const done = () => { a.onended = a.onerror = a.onplay = null; if (this._ttsUrl === url) { try { URL.revokeObjectURL(url); } catch (e) {} this._ttsUrl = null; } if (opts.last !== false) this.afterSpeak(gen); resolve(); };
        a.onplay = show; a.onended = done; a.onerror = () => { if (this.ac) this.playViaContext(blob, gen, done); else done(); };
        a.ontimeupdate = () => { this.pulse = 0.08; };
        const p = a.play(); if (p && p.then) p.then(show); if (p && p.catch) p.catch(() => { this.blockedAudio(blob, gen, () => { done(); }, opts, show); });
      } catch (e) { if (opts.subtitle) this.subtitle(opts.subtitle); this.speakBrowser(opts.subtitle || (this.sub && this.sub.text) || '', gen); resolve(); }
    });
  }
  blockedAudio(blob, gen, done, opts, show) {   // v1.2.19: autoplay was refused (Quest Browser until the first trigger press): retry through the audio context, else wait for the next press
    const go = () => { if (gen !== this._speakGen || this.dead) return done(); this.playViaContext(blob, gen, done); };
    try { if (this.ac) { this.ac.resume(); if (this.ac.state === 'running') return go(); } } catch (e) {}
    try { show && show(); } catch (e) {}
    this._blocked = go; try { this.subtitle('(Sound is blocked by the browser: press the trigger or tap once and I will speak)', ' ', 8000); } catch (e) {}
  }
  playViaContext(blob, gen, done) {
    const ac = this.ac; if (!ac) return done(); ac.resume(); blob.arrayBuffer().then(b => ac.decodeAudioData(b)).then(buf => {
      if (gen !== this._speakGen) return done(); const src = ac.createBufferSource(); src.buffer = buf; src.connect(ac.destination); src.onended = done; src.start(0); this._ttsSrc = src;
    }).catch(done);
  }
  speakBrowser(text, gen) {
    const ss = window.speechSynthesis; if (!ss || !text) { if (gen === this._speakGen) { this.speaking = true; clearTimeout(this.spT); this.spT = setTimeout(() => this.afterSpeak(gen), 600 + (text && text.length || 0) * 55); } return; }
    const go = () => { if (this.dead || gen !== this._speakGen) return; try { ss.cancel(); ss.resume && ss.resume(); } catch (e) {}
      const u = new SpeechSynthesisUtterance(text), V = (this.ch && this.ch.voice) || {}; const v = this.voice(); if (v) u.voice = v; u.lang = (v && v.lang) || V.lang || 'en-US';
      u.pitch = V.pitch || 1; u.rate = V.rate || 1; u.volume = 1;
      u.onstart = () => { if (gen === this._speakGen) { this.speaking = true; this.emit('speaking'); } }; u.onboundary = () => { this.pulse = 0.08; };
      u.onend = u.onerror = () => { this.afterSpeak(gen); };
      this._utt = u; ss.speak(u); setTimeout(() => { try { if (ss.paused) ss.resume(); } catch (e) {} }, 250);
      if (!this._voicesTried && !v) { this._voicesTried = true; ss.addEventListener && ss.addEventListener('voiceschanged', () => { if (this._utt === u && gen === this._speakGen) { const v2 = this.voice(); if (v2) { try { ss.cancel(); u.voice = v2; ss.speak(u); } catch (e) {} } } }); }
    };
    if (ss.getVoices && !ss.getVoices().length) { ss.getVoices(); setTimeout(go, 250); } else go();
  }
  stopSpeaking(keepGen) { if (!keepGen) this._speakGen = (this._speakGen || 0) + 1; try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {}
    try { if (this.player) { this.player.onended = this.player.onerror = this.player.ontimeupdate = null; this.player.pause(); this.player.removeAttribute('src'); } } catch (e) {}
    try { if (this._ttsSrc) { this._ttsSrc.stop(); this._ttsSrc = null; } } catch (e) {}
    this.speaking = false; }

  destroy() {
    for (const r of this.family.values()) { try { r.destroy(); } catch (e) {} } this.family.clear();
    this.dead = true; clearTimeout(this._listenArm); this.hidePassPrompt && this.hidePassPrompt(); this.hideTalkStrip && this.hideTalkStrip(); this.stopSpeaking(); if (this._gate) { try { this._gate.remove(); } catch (e) {} this._gate = null; } if (this.rec) { try { this.rec.kind === 'sr' ? this.rec.r.abort() : this.rec.stop(); } catch (e) {} this.rec = null; }
    if (this.raf) cancelAnimationFrame(this.raf); for (const f of this.cleanup) { try { f(); } catch (e) {} } this.cleanup = [];
    if (this.holder) { if (this.holder.parent) this.holder.parent.remove(this.holder); dispose(this.holder); }
    if (Companion.alls) Companion.alls.delete(this); if (Companion.host === this) Companion.host = null; if (Companion.talker === this) Companion.talker = null;
  }
}
Companion.alls = Companion.alls || new Set();


// ---------- guest session (guest-safeguards v1): visitors pass Cloudflare Turnstile once, get a short-lived
// session from the Worker (X-FP-Guest), and may enter an invite code from the owner for more messages.
const GS_SITEKEY = '0x4AAAAAAGX4cqcKuDeO1b9J', GS_K = 'fpc.gsess', GS_INV = 'fpc.invite';
const gsGet = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, gsSet = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} };
const GS = { busy: null };
function gsSession() { try { const o = JSON.parse(gsGet(GS_K) || 'null'); return o && o.tok && o.exp > Date.now() + 60000 ? o.tok : ''; } catch (e) { return ''; } }
function gsClear() { gsSet(GS_K, ''); }
function gsHeaders(h, pass) { if (!pass) { const t = gsSession(); if (t) h['X-FP-Guest'] = t; } return h; }
function gsTurnstile() {
  return new Promise((resolve, reject) => {
    const go = () => {
      const box = document.createElement('div'); box.className = 'fpc-ts';
      box.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:10001;background:rgba(8,10,16,.92);color:#fff;font:16px system-ui,sans-serif;padding:16px;border-radius:12px;text-align:center;display:none';
      box.innerHTML = '<div style="margin-bottom:8px">Quick check that you are a person</div><div class="w"></div>'; document.body.appendChild(box);
      let done = false; const end = (f, v) => { if (done) return; done = true; clearTimeout(to); try { window.turnstile.remove(wid); } catch (e) {} box.remove(); f(v); };
      const to = setTimeout(() => end(reject, new Error('turnstile timeout')), 90000);
      const wid = window.turnstile.render(box.querySelector('.w'), { sitekey: GS_SITEKEY, appearance: 'interaction-only',
        callback: t => end(resolve, t), 'error-callback': () => end(reject, new Error('turnstile error')), 'before-interactive-callback': () => { box.style.display = 'block'; } });
    };
    if (window.turnstile) return go();
    const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true; s.onload = go; s.onerror = () => reject(new Error('turnstile load')); document.head.appendChild(s);
  });
}
// -> {ok, invite?, why?}
function gsStart(proxy) {
  if (GS.busy) return GS.busy;
  GS.busy = (async () => {
    const base = String(proxy || DEFAULT_PROXY).replace(/\/chat\/?(\?.*)?$/, '');
    for (let i = 0; i < 2; i++) {
      let t = ''; try { t = await gsTurnstile(); } catch (e) { t = ''; }   // if Turnstile cannot run here, the Worker decides (it refuses an empty token once Turnstile is enforced)
      const inv = gsGet(GS_INV);
      const r = await fetch(base + '/guest/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ turnstile: t, invite: inv || undefined }) }).catch(() => null);
      const d = r ? await r.json().catch(() => ({})) : {};
      if (r && r.ok && d.session) { gsSet(GS_K, JSON.stringify({ tok: d.session, exp: d.exp || Date.now() + 3600000 })); return { ok: true, invite: d.invite }; }
      if (d.error === 'invite' && inv) { gsSet(GS_INV, ''); GS.lastWhy = d.why; continue; }   // a bad code: carry on as a free visitor
      return { ok: false, why: d.error === 'turnstile' ? 'I could not check that you are a person. Try again in a moment.' : 'I could not start a visitor session. Try again in a moment.' };
    }
    return { ok: false, why: GS.lastWhy || 'That invite code did not work.' };
  })().finally(() => { GS.busy = null; });
  return GS.busy;
}

function dispose(o) { o.traverse(n => { if (n.geometry) n.geometry.dispose(); for (const m of n.material ? [].concat(n.material) : []) { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); } }); }
function round(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function wrap(g, s, w) { const out = []; let line = ''; for (const word of s.split(/\s+/)) { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; } if (line) out.push(line); return out; }
function wav16k(bufs, rate) { // Float32 chunks at the context rate -> 16 kHz mono 16-bit WAV, base64
  let n = 0; for (const b of bufs) n += b.length; const all = new Float32Array(n); let o = 0; for (const b of bufs) { all.set(b, o); o += b.length; }
  const ratio = rate / 16000, m = Math.floor(n / ratio), pcm = new Int16Array(m); for (let i = 0; i < m; i++) { const s = Math.max(-1, Math.min(1, all[Math.floor(i * ratio)])); pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff; }
  const buf = new ArrayBuffer(44 + pcm.length * 2), v = new DataView(buf), W = (p, s) => { for (let i = 0; i < s.length; i++) v.setUint8(p + i, s.charCodeAt(i)); };
  W(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); W(8, 'WAVE'); W(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); W(36, 'data'); v.setUint32(40, pcm.length * 2, true);
  new Int16Array(buf, 44).set(pcm); let bin = ''; const u8 = new Uint8Array(buf); for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(bin);
}
