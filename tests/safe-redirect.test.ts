import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeNext } from '../lib/safe-redirect.ts';

test('keeps ordinary same-site paths (with query and hash)', () => {
  assert.equal(safeNext('/study'), '/study');
  assert.equal(safeNext('/account/settings?tab=2'), '/account/settings?tab=2');
  assert.equal(safeNext('/a/b#section'), '/a/b#section');
  assert.equal(safeNext('/a b'), '/a%20b');
});

test('falls back for missing or non-string values', () => {
  assert.equal(safeNext(undefined), '/study');
  assert.equal(safeNext(null), '/study');
  assert.equal(safeNext(''), '/study');
  assert.equal(safeNext(['/x']), '/study');
  assert.equal(safeNext('/x', '/home'), '/x');
  assert.equal(safeNext('nope', '/home'), '/home');
});

test('blocks open-redirect attempts', () => {
  const attacks = [
    'https://evil.com',
    'http://evil.com/x',
    '//evil.com',
    '///evil.com',
    '/\\evil.com',
    '\\\\evil.com',
    '/\t/evil.com',
    '/\n/evil.com',
    'javascript:alert(1)',
    'evil.com',
    '/%5Cevil.com/../..',
  ];
  for (const a of attacks) {
    const out = safeNext(a);
    assert.ok(out.startsWith('/') && !out.startsWith('//') && !out.includes('evil.com') || out === '/study', `${JSON.stringify(a)} -> ${out}`);
  }
  for (const a of ['https://evil.com', '//evil.com', '/\\evil.com', 'javascript:alert(1)', '/\t/evil.com']) {
    assert.equal(safeNext(a), '/study', a);
  }
});

test('never sends people back to the auth pages', () => {
  for (const p of ['/login', '/login?next=/x', '/signup', '/signup/', '/login/extra']) {
    assert.equal(safeNext(p), '/study', p);
  }
  assert.equal(safeNext('/loginhelp'), '/loginhelp');
});

test('rejects absurdly long values', () => {
  assert.equal(safeNext('/' + 'a'.repeat(3000)), '/study');
});
