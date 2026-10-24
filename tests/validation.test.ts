import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeEmail,
  validateEmail,
  validatePassword,
  validateConfirm,
  validateSignup,
  validateLogin,
  passwordRules,
} from '../lib/validation.ts';

test('normalizeEmail trims and lowercases, and rejects non-strings', () => {
  assert.equal(normalizeEmail('  Ahmet@Example.COM '), 'ahmet@example.com');
  assert.equal(normalizeEmail(null), '');
  assert.equal(normalizeEmail(42), '');
});

test('validateEmail accepts normal addresses', () => {
  for (const ok of ['a@b.co', 'first.last@uni.edu.tr', 'x+tag@gmail.com', "o'neil@example.org", 'USER@EXAMPLE.COM', ' me@site.io ']) {
    assert.equal(validateEmail(ok), null, ok);
  }
});

test('validateEmail rejects bad addresses', () => {
  const bad = ['', '   ', 'plain', '@no-local.com', 'no-domain@', 'a@b', 'a@b.', 'a@.com', 'a b@c.com', 'a@b..com', 'a..b@c.com', 'a@-b.com', 'a@b-.com', 'a@@b.com', 'a@b.c om'];
  for (const email of bad) assert.notEqual(validateEmail(email), null, JSON.stringify(email));
  assert.notEqual(validateEmail(`${'a'.repeat(65)}@b.com`), null, 'local part over 64');
  assert.notEqual(validateEmail(`a@${'b'.repeat(250)}.com`), null, 'over 254 total');
  assert.notEqual(validateEmail(undefined), null);
});

test('validatePassword enforces length, a letter and a number', () => {
  assert.equal(validatePassword('abcd1234'), null);
  assert.equal(validatePassword('Şifre2026!'), null);
  assert.match(validatePassword('') ?? '', /Enter a password/);
  assert.match(validatePassword('abc1') ?? '', /at least 8/);
  assert.match(validatePassword('12345678') ?? '', /letter/);
  assert.match(validatePassword('abcdefgh') ?? '', /number/);
  assert.match(validatePassword(undefined) ?? '', /Enter a password/);
});

test('validatePassword enforces the 72-byte limit', () => {
  assert.equal(validatePassword('a1' + 'x'.repeat(70)), null); // exactly 72 bytes
  assert.match(validatePassword('a1' + 'x'.repeat(71)) ?? '', /too long/);
  assert.match(validatePassword('a1' + '😀'.repeat(18)) ?? '', /too long/); // 74 bytes, only 20 characters
});

test('passwordRules mirror validatePassword', () => {
  const ids = (p: string) => passwordRules.filter((r) => !r.test(p)).map((r) => r.id);
  assert.deepEqual(ids('abcd1234'), []);
  assert.deepEqual(ids('abc'), ['length', 'number']);
  assert.deepEqual(ids('12345678'), ['letter']);
});

test('validateConfirm', () => {
  assert.equal(validateConfirm('abcd1234', 'abcd1234'), null);
  assert.match(validateConfirm('abcd1234', 'abcd12345') ?? '', /do not match/);
  assert.match(validateConfirm('abcd1234', '') ?? '', /Re-enter/);
  assert.match(validateConfirm('abcd1234', null) ?? '', /Re-enter/);
});

test('validateSignup reports every problem at once', () => {
  const good = validateSignup({ email: 'a@b.co', password: 'abcd1234', confirm: 'abcd1234' });
  assert.deepEqual(good, { ok: true, errors: {} });
  const bad = validateSignup({ email: 'nope', password: 'short', confirm: 'other' });
  assert.equal(bad.ok, false);
  assert.deepEqual(Object.keys(bad.errors).sort(), ['confirm', 'email', 'password']);
});

test('validateLogin does not apply password rules', () => {
  assert.deepEqual(validateLogin({ email: 'a@b.co', password: 'x' }), { ok: true, errors: {} });
  const bad = validateLogin({ email: '', password: '' });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.email && bad.errors.password);
  assert.equal(bad.errors.confirm, undefined);
});
