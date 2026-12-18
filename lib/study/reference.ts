import { promises as fs } from 'node:fs';
import path from 'node:path';
import { buildReference, type Reference } from './progress';

// The question list as the server knows it (difficulty, exam sizes, flashcard ids).
// Read once from the private data file and kept in memory.
let cached: Promise<Reference> | null = null;

export function getReference(): Promise<Reference> {
  let ref = cached;
  if (!ref) {
    const file = path.join(process.cwd(), 'private', 'data.json');
    const loading = fs.readFile(file, 'utf8').then((text) => buildReference(JSON.parse(text)));
    loading.catch(() => {
      cached = null; // try again on the next request
    });
    cached = ref = loading;
  }
  return ref;
}
