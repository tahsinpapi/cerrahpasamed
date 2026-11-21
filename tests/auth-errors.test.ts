import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isBlockedSignup, mapAuthError, NETWORK_ERROR, GENERIC_ERROR } from '../lib/auth-errors.ts';

test('wrong password and unknown email look identical', () => {
  const byCode = mapAuthError({ code: 'invalid_credentials', message: 'Invalid login credentials', status: 400 });
  const byText = mapAuthError({ message: 'Invalid login credentials', status: 400 });
  assert.equal(byCode, 'Incorrect email or password.');
  assert.equal(byText, byCode);
});

test('maps the common Supabase Auth errors', () => {
  assert.match(mapAuthError({ code: 'email_not_confirmed', status: 400 }), /confirm your email/);
  assert.match(mapAuthError({ code: 'user_already_exists', status: 422 }), /already exists/);
  assert.match(mapAuthError({ code: 'weak_password', status: 422 }), /too weak/);
  assert.match(mapAuthError({ code: 'over_request_rate_limit', status: 429 }), /Too many attempts/);
  assert.match(mapAuthError({ status: 429, message: 'whatever' }), /Too many attempts/);
  assert.match(mapAuthError({ code: 'over_email_send_rate_limit', status: 429 }), /Too many attempts/);
  assert.match(mapAuthError({ code: 'signup_disabled', status: 422 }), /turned off/);
  assert.equal(mapAuthError({ code: 'user_banned', status: 403 }), 'Incorrect email or password.', 'a ban looks like a wrong password');
});

test('network and server failures get the connection message', () => {
  assert.equal(mapAuthError({ name: 'AuthRetryableFetchError', status: 0, message: 'fetch failed' }), NETWORK_ERROR);
  assert.equal(mapAuthError({ status: 0 }), NETWORK_ERROR);
  assert.equal(mapAuthError({ status: 502 }), NETWORK_ERROR);
});

test('setup problems get a specific, safe message', () => {
  assert.match(mapAuthError({ code: 'email_address_invalid', status: 400 }), /not accepted/);
  assert.match(mapAuthError({ code: 'email_address_not_authorized', status: 400 }), /cannot be sent/);
  assert.match(mapAuthError({ message: 'Invalid API key', status: 401 }), /key in \.env\.local/);
  assert.match(mapAuthError({ code: 'invalid_api_key' }), /key in \.env\.local/);
});

test('unknown errors never leak internals, but are logged for the developer', () => {
  const logged: unknown[][] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => void logged.push(args);
  try {
    const secret = 'duplicate key value violates unique constraint "users_pkey"';
    assert.equal(mapAuthError({ message: secret, status: 400 }), GENERIC_ERROR);
    assert.equal(mapAuthError({}), GENERIC_ERROR);
    assert.equal(logged.length, 2);
    assert.match(JSON.stringify(logged[0]), /users_pkey/);
  } finally {
    console.error = original;
  }
});

test('known errors are not logged', () => {
  const logged: unknown[][] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => void logged.push(args);
  try {
    mapAuthError({ code: 'invalid_credentials', status: 400 });
    mapAuthError({ status: 429 });
    assert.equal(logged.length, 0);
  } finally {
    console.error = original;
  }
});

test('a sign-up refused by the blocked-emails list is recognised (and shown as a normal sign-up)', () => {
  assert.equal(isBlockedSignup({ status: 500, code: 'unexpected_failure', message: 'Database error saving new user' }), true);
  assert.equal(isBlockedSignup({ status: 400, code: 'weak_password', message: 'Password is too weak' }), false);
});
