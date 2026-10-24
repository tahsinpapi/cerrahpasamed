import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readPrivate } from '../lib/study/files.ts';

// Run from the project folder (npm test does): files are read from ./private.

test('serves the study files', async () => {
  const data = await readPrivate(['data.json']);
  assert.ok(data && data.type.startsWith('application/json') && data.body.length > 1000);
  const page = await readPrivate(['study.html']);
  assert.ok(page && page.type.startsWith('text/html'));
});

test('refuses anything that is not a plain file name', async () => {
  const attacks = [
    ['..', 'package.json'],
    ['img', '..', '..', 'package.json'],
    ['..%2Fpackage.json'],
    ['.env.local'],
    ['.hidden'],
    ['img/../data.json'],
    ['data.json\u0000.png'],
    ['a\\b'],
    [''],
    [],
  ];
  for (const parts of attacks) assert.equal(await readPrivate(parts), null, JSON.stringify(parts));
});

test('refuses unknown file types and missing files', async () => {
  assert.equal(await readPrivate(['sync.sh']), null);
  assert.equal(await readPrivate(['nothing-here.png']), null);
  assert.equal(await readPrivate(['img', 'nothing-here.png']), null);
});
