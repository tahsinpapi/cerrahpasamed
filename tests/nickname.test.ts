import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeNickname, validateNickname } from '../lib/nickname.ts';

test('normalizeNickname tidies spaces and ignores non-strings', () => {
  assert.equal(normalizeNickname('  Şeyma   Öztürk '), 'Şeyma Öztürk');
  assert.equal(normalizeNickname(null), '');
  assert.equal(normalizeNickname(5), '');
  assert.equal(normalizeNickname('İstanbul'), 'İstanbul'.normalize('NFC'));
});

test('good nicknames, including Turkish letters', () => {
  for (const n of ['Bora', 'Şeyma Öztürk', 'dr.house_99', 'Çağrı-K', 'Tıp 2026', 'abc']) {
    assert.equal(validateNickname(n), null, n);
  }
  assert.equal(validateNickname(''), null, 'empty means "no nickname"');
});

test('bad nicknames', () => {
  for (const n of ['ab', 'x'.repeat(25), 'me@example.com', '<b>bold</b>', '.hidden', '--', '12', '😀😀😀', '1 2 3']) {
    assert.notEqual(validateNickname(n), null, n);
  }
  assert.equal(validateNickname('x'.repeat(24)), null);
  assert.equal(validateNickname('123 ab'), null);
});
