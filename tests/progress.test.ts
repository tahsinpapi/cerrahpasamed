import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_BODY, buildReference, computeXp, emptyProgress, hasAnyProgress, levelFor, parseSaveRequest, sanitizeProgress, videoXp } from '../lib/study/progress.ts';

const data = {
  exams: [
    { id: 'e1', qs: [{ id: 'q1', k: 0 }, { id: 'q2', k: 2, lv: 1 }, { id: 'q3', k: -1 }] },
    { id: 'e2', qs: [{ id: 'q4', k: 1 }] },
  ],
  bank: [{ id: 'b1', k: 0, lv: 2 }, { id: 'b2', k: 3, lv: 1 }],
  mocks: [{ id: 'm1', qids: ['q1', 'b1', 'q3', 'nope'] }],
  cards: [{ id: 'c1' }, { id: 'c2' }],
};
const ref = buildReference(data);

test('reference: difficulty, exam sizes (unkeyed questions are not scored), cards', () => {
  assert.equal(ref.lv['b1'], 2);
  assert.equal(ref.lv['q1'], 1);
  assert.equal(ref.runs['e1'], 2); // q3 has no answer key
  assert.equal(ref.runs['m1'], 2); // q1 + b1; q3 unkeyed, "nope" unknown
  assert.ok(ref.cards['c2']);
});

test('sanitize keeps valid progress', () => {
  const p = sanitizeProgress(
    {
      sb: { pr: { q1: 0, b1: 3 }, best: { e1: 80 }, wrong: { q2: 1 }, fc: { c1: 1, c2: 0 }, hx: 1 },
      xp: { q: { q1: 1, b1: 1 }, e: { e1: { c: 2, p: 100 } }, f: { c1: 1 }, d: [20000, 19999, 20000], s: 1 },
    },
    ref,
  );
  assert.deepEqual({ ...p.sb.pr }, { q1: 0, b1: 3 });
  assert.deepEqual({ ...p.sb.best }, { e1: 80 });
  assert.deepEqual({ ...p.sb.wrong }, { q2: 1 });
  assert.deepEqual({ ...p.sb.fc }, { c1: 1, c2: 0 });
  assert.equal(p.sb.hx, 1);
  assert.deepEqual(p.xp.d, [19999, 20000], 'days sorted and unique');
  assert.equal(p.xp.s, 1);
  assert.ok(hasAnyProgress(p));
});

test('sanitize drops unknown ids and clamps numbers', () => {
  const p = sanitizeProgress(
    {
      sb: { pr: { q1: 99, ghost: 1, q2: 'x' }, best: { e1: 250, nope: 5 }, wrong: { ghost: 1 }, fc: { zzz: 1, c1: 9 } },
      xp: { q: { ghost: 1 }, e: { e1: { c: 9999, p: -4 }, e2: 'bad' }, f: { zzz: 1 }, d: [-5, 'a', 1e12, 100] },
    },
    ref,
  );
  assert.deepEqual({ ...p.sb.pr }, { q1: 4 });
  assert.deepEqual({ ...p.sb.best }, { e1: 100 });
  assert.deepEqual({ ...p.sb.wrong }, {});
  assert.deepEqual({ ...p.sb.fc }, { c1: 3 });
  assert.deepEqual({ ...p.xp.q }, {});
  assert.deepEqual({ ...p.xp.e }, { e1: { c: 2, p: 0 } }, 'correct answers cannot exceed the exam size');
  assert.deepEqual({ ...p.xp.f }, {});
  assert.deepEqual(p.xp.d, [0, 100, 200000]);
});

test('sanitize survives garbage and prototype tricks', () => {
  for (const junk of [null, undefined, 5, 'x', [], [1, 2], { sb: 7, xp: [] }]) {
    const p = sanitizeProgress(junk, ref);
    assert.equal(hasAnyProgress(p), false);
  }
  const evil = JSON.parse('{"sb":{"pr":{"__proto__":1,"constructor":1,"q1":1}},"xp":{"q":{"__proto__":1,"toString":1}}}');
  const p = sanitizeProgress(evil, ref);
  assert.deepEqual(Object.keys(p.sb.pr), ['q1']);
  assert.deepEqual(Object.keys(p.xp.q), []);
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
  assert.equal(Object.getPrototypeOf(p.sb.pr), null);
});

test('computeXp matches the study page formula', () => {
  // 1 easy (10) + 1 hard (15) + exam: 5*2 + 100 (>=80%) + 2 cards * 3
  const p = sanitizeProgress(
    { xp: { q: { q1: 1, b1: 1 }, e: { e1: { c: 2, p: 100 } }, f: { c1: 1, c2: 1 }, d: [1], s: 1 } },
    ref,
  );
  assert.equal(computeXp(p.xp, ref), 10 + 15 + (10 + 100) + 6);
  const low = sanitizeProgress({ xp: { e: { e1: { c: 1, p: 50 } } } }, ref);
  assert.equal(computeXp(low.xp, ref), 5, 'no bonus below 80%');
  assert.equal(computeXp(emptyProgress().xp, ref), 0);
});

test('levels follow the page thresholds', () => {
  assert.deepEqual(levelFor(0), { level: 1, title: 'Freshman' });
  assert.deepEqual(levelFor(149), { level: 1, title: 'Freshman' });
  assert.deepEqual(levelFor(150), { level: 2, title: 'Intern' });
  assert.deepEqual(levelFor(9000), { level: 10, title: 'Professor' });
  assert.deepEqual(levelFor(10 ** 6), { level: 10, title: 'Professor' });
});

test('save request: valid body gives sanitized progress and the points total', () => {
  const r = parseSaveRequest(JSON.stringify({ base: 3, sb: { pr: { q1: 2, ghost: 1 } }, xp: { q: { b1: 1, ghost: 1 }, f: { c1: 1 } } }), ref);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.base, 3);
  assert.deepEqual(Object.keys(r.progress.sb.pr), ['q1']);
  assert.equal(r.xpTotal, 15 + 3);
});

test('save request: bad bodies are refused with the right status', () => {
  const bad = (text: string) => parseSaveRequest(text, ref);
  assert.deepEqual(bad('not json'), { ok: false, status: 400, error: 'bad json' });
  assert.deepEqual(bad('[]'), { ok: false, status: 400, error: 'bad base' });
  assert.deepEqual(bad('{}'), { ok: false, status: 400, error: 'bad base' });
  for (const base of ['"1"', '-1', '1.5', 'null', '1e999']) {
    assert.equal(bad(`{"base":${base}}`).ok, false, base);
  }
  assert.deepEqual(bad(JSON.stringify({ base: 0, pad: 'x'.repeat(MAX_BODY) })), { ok: false, status: 413, error: 'too large' });
  assert.ok(bad('{"base":0}').ok);
});

test('keeps video watch progress only for real videos, clamped to 0-100', () => {
  const r = buildReference(data);
  const p = sanitizeProgress(
    { sb: { vw: { 'electrical-activity-of-the-heart': 42, 'basics-of-ecg': 250, 'not-a-video': 50, oedema: 0, eicosanoids: 'x' } } },
    r,
  );
  assert.deepEqual({ ...p.sb.vw }, { 'electrical-activity-of-the-heart': 42, 'basics-of-ecg': 100 });
  assert.equal(hasAnyProgress(p), true);
});

test('finished lecture videos add 3 XP per minute to the total', () => {
  const r = buildReference(data);
  const body = JSON.stringify({ base: 0, sb: { vw: { 'basics-of-ecg': 95, eicosanoids: 50, 'not-a-video': 100 } }, xp: {} });
  const res = parseSaveRequest(body, r);
  assert.equal(res.ok, true);
  if (res.ok) assert.equal(res.xpTotal, videoXp({ 'basics-of-ecg': 95 }));
  assert.ok(videoXp({ 'basics-of-ecg': 95 }) > 0);
  assert.equal(videoXp({ 'basics-of-ecg': 75 }), 0);
  assert.ok(videoXp({ 'basics-of-ecg': 76 }) > 0);
});

test('starred questions are kept, unknown ids dropped', () => {
  const p = sanitizeProgress({ sb: { star: { q1: 1, q2: 0, nope: 1, __proto__: 1 } } }, ref);
  assert.deepEqual({ ...p.sb.star }, { q1: 1 });
  assert.equal(hasAnyProgress(p), true);
});
