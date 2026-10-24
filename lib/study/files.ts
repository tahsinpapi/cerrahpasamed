import { promises as fs } from 'node:fs';
import path from 'node:path';

// The folder with the questions, notes and pictures. It is NOT inside "public/",
// so the web server never hands it out by itself: only the routes below read it,
// and only after checking that someone is signed in.
const PRIVATE_DIR = path.join(process.cwd(), 'private');

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

export type PrivateFile = { body: Uint8Array; type: string };

export async function readPrivate(parts: string[]): Promise<PrivateFile | null> {
  // Plain file names only: no "..", no hidden files, no odd characters.
  if (parts.length === 0 || !parts.every((p) => /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(p))) return null;
  const full = path.join(PRIVATE_DIR, ...parts);
  if (!full.startsWith(PRIVATE_DIR + path.sep)) return null;
  const type = TYPES[path.extname(full).toLowerCase()];
  if (!type) return null;
  try {
    return { body: new Uint8Array(await fs.readFile(full)), type };
  } catch {
    return null;
  }
}
