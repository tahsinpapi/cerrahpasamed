/* Keeps the study page's progress in the signed-in account.
 *
 * The study page itself saves to localStorage. This script runs BEFORE the page starts and:
 *   1. asks the server for this account's saved progress and puts it into localStorage,
 *   2. wipes the local progress if a different account used this browser before,
 *   3. starts the study page,
 *   4. afterwards watches the two localStorage keys and sends changes to the server.
 *
 * Two devices: every save carries the revision it was based on. If the server has a newer
 * revision (another device saved first) the save is refused and the page asks to be reloaded,
 * so one device can never silently overwrite the other's progress.
 */
(function () {
  'use strict';
  // Each edition of the study page keeps its own keys (study.html sets the prefix before this script).
  var PREFIX = (typeof window.STUDY_KEY_PREFIX === 'string' && /^[a-z0-9]+$/.test(window.STUDY_KEY_PREFIX)) ? window.STUDY_KEY_PREFIX : 'cv2002';
  var SB = PREFIX + '-sb.v1';
  var XP = PREFIX + '-xp.v1';
  var SYNC = PREFIX + '-sync.v1';
  var DELAY = 1500;
  var OFFLINE = 'Offline: progress is kept on this device only';

  var ls = null;
  try { ls = window.localStorage; ls.getItem(SYNC); } catch (e) { ls = null; }

  var state = { uid: null, rev: 0, dirty: 0, st: 0 };
  var seq = 0;          // counts changes made by the study page
  var blocked = false;  // true after a clash with another device
  var pushing = false;
  var fails = 0;
  var timer = null;
  var rawSet = null;
  var offline = false;  // true when the server could not be reached at start
  var dropped = false;  // true when unsent changes had to give way to a newer save from another device

  function $(id) { return document.getElementById(id); }
  function status(text, cls) {
    var el = $('acct-sync');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'acct-sync' + (cls ? ' ' + cls : '');
  }
  function setUser(res) {
    var el = $('acct-user');
    if (el) el.textContent = res.nickname || res.email || '';
  }
  function parse(key) {
    try { var s = ls.getItem(key); return s ? JSON.parse(s) : null; } catch (e) { return null; }
  }
  // Same content, whatever the key order.
  function canon(v) {
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (v && typeof v === 'object') {
      return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
    }
    return JSON.stringify(v);
  }
  function sameAsLocal(p) { return canon(parse(SB)) === canon(p.sb) && canon(parse(XP)) === canon(p.xp); }
  function hasLocal() { return ls.getItem(SB) !== null || ls.getItem(XP) !== null; }
  function readSync() {
    var s = parse(SYNC) || {};
    return { uid: typeof s.uid === 'string' ? s.uid : null, rev: Number(s.rev) || 0, dirty: s.dirty ? 1 : 0, st: s.st ? 1 : 0 };
  }
  function writeSync() {
    try { (rawSet || ls.setItem).call(ls, SYNC, JSON.stringify(state)); } catch (e) {}
  }
  function wipeLocal() { try { ls.removeItem(SB); ls.removeItem(XP); } catch (e) {} }
  function put(key, value) { try { (rawSet || ls.setItem).call(ls, key, JSON.stringify(value)); } catch (e) {} }

  function api(method, body) {
    var opts = { method: method, credentials: 'same-origin', cache: 'no-store', headers: {} };
    if (body) {
      opts.headers['content-type'] = 'application/json';
      opts.body = JSON.stringify(body);
      if (opts.body.length < 60000) opts.keepalive = true;
    }
    return fetch('/api/progress', opts).then(function (r) {
      var type = r.headers.get('content-type') || '';
      if (type.indexOf('json') < 0) throw new Error('not json (signed out?)');
      return r.json().then(function (j) { return { status: r.status, body: j }; });
    });
  }

  function loadRuntime() {
    var s = document.createElement('script');
    s.src = '/study-runtime/support.js';
    document.head.appendChild(s);
  }

  /* ---------- saving ---------- */
  function schedule() {
    if (blocked) return;
    clearTimeout(timer);
    timer = setTimeout(push, DELAY);
  }
  function mark() {
    seq++;
    state.dirty = 1;
    writeSync();
    if (!blocked) status('Saving…');
    schedule();
  }
  function push() {
    clearTimeout(timer);
    if (blocked || pushing || !state.dirty) return;
    pushing = true;
    var sentSeq = seq;
    api('PUT', { base: state.rev, sb: parse(SB), xp: parse(XP) }).then(function (res) {
      pushing = false;
      if (res.status === 200 && res.body && res.body.ok) {
        fails = 0;
        state.rev = res.body.rev;
        state.dirty = seq === sentSeq ? 0 : 1;
        writeSync();
        status(state.dirty ? 'Saving…' : 'Saved');
        if (state.dirty) schedule();
      } else if (res.status === 409) {
        blocked = true;
        showClash();
      } else {
        throw new Error('save refused: ' + res.status);
      }
    }).catch(function () {
      pushing = false;
      fails++;
      status('Not saved. Retrying…', 'warn');
      if (fails < 6) timer = setTimeout(push, Math.min(30000, 2000 * fails * fails));
      else status('Not saved. Check your connection or log in again.', 'warn');
    });
  }
  function showClash() {
    var el = $('acct-sync');
    if (!el) return;
    el.className = 'acct-sync warn';
    el.textContent = 'This account was updated on another device. ';
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'Reload';
    b.onclick = function () { location.reload(); };
    el.appendChild(b);
  }

  /* ---------- start ---------- */
  function watch() {
    if (!ls) return;
    var proto = Object.getPrototypeOf(ls);
    rawSet = proto.setItem;
    var rawRemove = proto.removeItem;
    proto.setItem = function (k, v) {
      rawSet.call(this, k, v);
      if (this === ls && (k === SB || k === XP)) mark();
    };
    proto.removeItem = function (k) {
      rawRemove.call(this, k);
      if (this === ls && (k === SB || k === XP)) mark();
    };
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') push();
    });
    window.addEventListener('pagehide', push);
    if (state.dirty) {
      if (offline) { status(OFFLINE, 'warn'); schedule(); }
      else push();
    }
    else if (offline) status(OFFLINE, 'warn');
    else if (dropped) status('Loaded the latest saved progress. Changes made offline on this device were not kept.', 'warn');
    else status('Saved');
  }

  function reconcile(res) {
    var serverRev = Number(res.rev) || 0;
    if (state.uid && state.uid !== res.uid) {   // somebody else used this browser: never show their progress
      wipeLocal();
      state = { uid: res.uid, rev: 0, dirty: 0, st: 1 };
    } else if (!state.uid) {
      state = { uid: res.uid, rev: 0, dirty: state.dirty, st: state.st };
    }
    if (serverRev > state.rev && res.progress) {   // saved elsewhere, or first sign-in on this browser
      // Unsent changes lose to a newer save. (If the server already holds exactly these changes, because a
      // save was sent as the page closed, nothing is lost.)
      if (state.dirty && hasLocal() && !sameAsLocal(res.progress)) dropped = true;
      var rescued = state.st ? null : rescueStars(parse(SB), res.progress.sb);
      put(SB, rescued || res.progress.sb);
      put(XP, res.progress.xp);
      state.rev = serverRev;
      state.dirty = rescued ? 1 : 0;
    } else if (hasLocal() && (state.dirty || serverRev < state.rev || serverRev === 0)) {
      state.rev = serverRev;   // the server has less than this browser: send ours on top of it
      state.dirty = 1;
    }
    // Same rescue when this browser is already up to date: its stars never reached the server, so send them.
    if (!state.st && !state.dirty && res.progress && serverRev === state.rev && rescueStars(parse(SB), res.progress.sb)) state.dirty = 1;
    state.st = 1;
    writeSync();
  }

  // Until November 2026 the server did not keep starred questions, so a newer save from another
  // device came back without them. The first time each browser loads this version, stars it still
  // has locally are added back (once only, so un-starring on another device is respected later).
  function rescueStars(local, server) {
    var ls0 = local && local.star, out = null;
    if (!ls0 || typeof ls0 !== 'object' || !server) return null;
    var have = (server.star && typeof server.star === 'object') ? server.star : {};
    Object.keys(ls0).forEach(function (id) {
      if (ls0[id] && !have[id]) {
        if (!out) { out = {}; Object.keys(server).forEach(function (k) { out[k] = server[k]; }); out.star = {}; Object.keys(have).forEach(function (k) { out.star[k] = have[k]; }); }
        out.star[id] = 1;
      }
    });
    return out;
  }

  function boot() {
    if (!ls) { loadRuntime(); return; }
    state = readSync();
    api('GET').then(function (res) {
      if (res.status !== 200 || !res.body || !res.body.uid) throw new Error('no session');
      setUser(res.body);
      reconcile(res.body);
    }).catch(function () {
      offline = true;
      status(OFFLINE, 'warn');
    }).then(function () {
      loadRuntime();
      watch();
    });
  }

  boot();
})();
