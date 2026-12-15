import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { Edition } from '@/lib/edition';
import { buildReference, type Reference } from './progress';

// The question list as the server knows it (difficulty, exam sizes, flashcard ids).
// Read once per edition from its private data file and kept in memory.
const cached: Partial<Record<Edition, Promise<Reference>>> = {};

export function getReference(edition: Edition = 'cv'): Promise<Reference> {
  let ref = cached[edition];
  if (!ref) {
    const file = path.join(process.cwd(), 'private', ...(edition === 'rs' ? ['rs'] : []), 'data.json');
    const loading = fs.readFile(file, 'utf8').then((text) => buildReference(JSON.parse(text)));
    loading.catch(() => {
      delete cached[edition]; // try again on the next request
    });
    cached[edition] = ref = loading;
  }
  return ref;
}
