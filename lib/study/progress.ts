// Checks the study progress that a browser sends, and works out the points total.
// Pure functions with no framework imports, so they run (and are tested) anywhere.
//
// IMPORTANT: this runs on the server, but the data still comes from the user's browser.
// Everything is therefore checked against the real question list: unknown ids are dropped,
// numbers are clamped. Someone determined can still claim answers they never gave (the
// leaderboard is "trust the player", fine for classmates), but cannot invent points beyond
// what the question bank can actually give.

import { VIDEOS } from './videos.ts';

const VIDEO_SLUGS = new Set(VIDEOS.map((v) => v.slug));
const VIDEO_MINUTES = new Map(VIDEOS.map((v) => [v.slug, v.minutes] as const));

// A lecture video counts as finished at 76% watched and then earns 3 XP per minute of video.
export const VIDEO_DONE_PERCENT = 76;
export const VIDEO_XP_PER_MINUTE = 3;
export function videoXp(vw: Record<string, number>): number {
  let total = 0;
  for (const slug of Object.keys(vw)) {
    const minutes = VIDEO_MINUTES.get(slug);
    if (minutes && vw[slug] >= VIDEO_DONE_PERCENT) total += VIDEO_XP_PER_MINUTE * minutes;
  }
  return total;
}

export const LEVELS: [number, string][] = [
  [0, 'Freshman'], [150, 'Intern'], [400, 'Junior Resident'], [800, 'Resident'], [1400, 'Senior Resident'],
  [2200, 'Fellow'], [3200, 'Specialist'], [4500, 'Consultant'], [6500, 'Associate Professor'], [9000, 'Professor'],
];

export function levelFor(xp: number): { level: number; title: string } {
  let idx = 0;
  for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i][0]) idx = i;
  return { level: idx + 1, title: LEVELS[idx][1] };
}

// What the server knows about the content: question difficulty, card ids, exam sizes.
export type Reference = {
  lv: Record<string, number>; // question id -> difficulty (2 = hard, worth 15 points; otherwise 10)
  cards: Record<string, true>; // flashcard ids
  runs: Record<string, number>; // exam / mock id -> number of scored questions
};

export type Sb = {
  pr: Record<string, number>; // practice answers: question id -> chosen option (0-4)
  best: Record<string, number>; // exam id -> best score in percent
  wrong: Record<string, number>; // "my mistakes"
  star: Record<string, number>; // starred questions: question id -> 1
  fc: Record<string, number>; // flashcards: 1 = got it
  vw: Record<string, number>; // lecture videos: slug -> furthest point watched, in percent
  hx: number; // "hide explanations when I am right"
  hxs: number; // 1 once the user has chosen hx themselves (until then the default is on)
};
export type Xp = {
  q: Record<string, number>; // questions answered correctly at least once
  e: Record<string, { c: number; p: number }>; // exams: correct answers and percent
  f: Record<string, number>; // flashcards marked "got it"
  d: number[]; // study days
  s: number; // set once the record exists
};
export type Progress = { sb: Sb; xp: Xp };

const hasOwn = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);
// Dictionaries without a prototype: an id like "__proto__" can never change object behaviour.
function dict<T>(): Record<string, T> {
  return Object.create(null) as Record<string, T>;
}
function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function int(v: unknown, min: number, max: number): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : null;
}

export function emptyProgress(): Progress {
  return {
    sb: { pr: dict(), best: dict(), wrong: dict(), star: dict(), fc: dict(), vw: dict(), hx: 0, hxs: 0 },
    xp: { q: dict(), e: dict(), f: dict(), d: [], s: 0 },
  };
}

export function hasAnyProgress(p: Progress): boolean {
  return (
    Object.keys(p.sb.pr).length + Object.keys(p.sb.best).length + Object.keys(p.sb.star).length + Object.keys(p.sb.fc).length + Object.keys(p.sb.vw).length +
      Object.keys(p.xp.q).length + Object.keys(p.xp.e).length + Object.keys(p.xp.f).length + p.xp.d.length > 0
  );
}

export function sanitizeProgress(input: unknown, ref: Reference): Progress {
  const out = emptyProgress();
  const root = isObj(input) ? input : {};
  const sb = isObj(root.sb) ? root.sb : {};
  const xp = isObj(root.xp) ? root.xp : {};

  if (isObj(sb.pr)) {
    for (const id of Object.keys(sb.pr)) {
      if (!hasOwn(ref.lv, id)) continue;
      const v = int(sb.pr[id], 0, 4);
      if (v !== null) out.sb.pr[id] = v;
    }
  }
  if (isObj(sb.best)) {
    for (const id of Object.keys(sb.best)) {
      if (!hasOwn(ref.runs, id)) continue;
      const v = int(sb.best[id], 0, 100);
      if (v !== null) out.sb.best[id] = v;
    }
  }
  if (isObj(sb.wrong)) {
    for (const id of Object.keys(sb.wrong)) if (hasOwn(ref.lv, id) && sb.wrong[id]) out.sb.wrong[id] = 1;
  }
  if (isObj(sb.star)) {
    for (const id of Object.keys(sb.star)) if (hasOwn(ref.lv, id) && sb.star[id]) out.sb.star[id] = 1;
  }
  if (isObj(sb.fc)) {
    for (const id of Object.keys(sb.fc)) {
      if (!hasOwn(ref.cards, id)) continue;
      const v = int(sb.fc[id], 0, 3);
      if (v !== null) out.sb.fc[id] = v;
    }
  }
  if (isObj(sb.vw)) {
    for (const id of Object.keys(sb.vw)) {
      if (!VIDEO_SLUGS.has(id)) continue;
      const v = int(sb.vw[id], 0, 100);
      if (v !== null && v > 0) out.sb.vw[id] = v;
    }
  }
  out.sb.hx = sb.hx ? 1 : 0;
  out.sb.hxs = sb.hxs ? 1 : 0;

  if (isObj(xp.q)) {
    for (const id of Object.keys(xp.q)) if (hasOwn(ref.lv, id) && xp.q[id]) out.xp.q[id] = 1;
  }
  if (isObj(xp.e)) {
    for (const id of Object.keys(xp.e)) {
      if (!hasOwn(ref.runs, id)) continue;
      const e = xp.e[id];
      if (!isObj(e)) continue;
      const p = int(e.p, 0, 100);
      const c = int(e.c, 0, ref.runs[id]);
      if (p !== null && c !== null) out.xp.e[id] = { c, p };
    }
  }
  if (isObj(xp.f)) {
    for (const id of Object.keys(xp.f)) if (hasOwn(ref.cards, id) && xp.f[id]) out.xp.f[id] = 1;
  }
  if (Array.isArray(xp.d)) {
    const days = new Set<number>();
    for (const d of xp.d) {
      const v = int(d, 0, 200000);
      if (v !== null && days.size < 5000) days.add(v);
    }
    out.xp.d = [...days].sort((a, b) => a - b).slice(-400);
  }
  out.xp.s = xp.s ? 1 : 0;
  return out;
}

// Same formula as the study page: 10 points per correct question (15 if hard),
// 5 per correct exam answer + 100 for 80% or more, and 3 per flashcard marked "got it".
export function computeXp(xp: Xp, ref: Reference): number {
  let total = 0;
  for (const id of Object.keys(xp.q)) if (hasOwn(ref.lv, id)) total += ref.lv[id] === 2 ? 15 : 10;
  for (const id of Object.keys(xp.e)) {
    const e = xp.e[id];
    total += 5 * e.c + (e.p >= 80 ? 100 : 0);
  }
  total += 3 * Object.keys(xp.f).length;
  return total;
}

// The body of a "save progress" request, checked. Used by the /api/progress route.
export const MAX_BODY = 300_000;
export type SaveRequest =
  | { ok: true; base: number; progress: Progress; xpTotal: number }
  | { ok: false; status: number; error: string };

export function parseSaveRequest(text: string, ref: Reference): SaveRequest {
  if (text.length > MAX_BODY) return { ok: false, status: 413, error: 'too large' };
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return { ok: false, status: 400, error: 'bad json' };
  }
  const base = isObj(body) ? body.base : undefined;
  if (typeof base !== 'number' || !Number.isInteger(base) || base < 0) {
    return { ok: false, status: 400, error: 'bad base' };
  }
  const progress = sanitizeProgress(body, ref);
  return { ok: true, base, progress, xpTotal: computeXp(progress.xp, ref) + videoXp(progress.sb.vw) };
}

// Builds the reference from the study data file (data.json).
type RawQ = { id?: unknown; lv?: unknown; k?: unknown };
type RawData = {
  exams?: { id?: unknown; qs?: RawQ[] }[];
  bank?: RawQ[];
  mocks?: { id?: unknown; qids?: unknown[] }[];
  cards?: { id?: unknown }[];
};
export function buildReference(data: unknown): Reference {
  const d = (isObj(data) ? data : {}) as RawData;
  const ref: Reference = { lv: dict(), cards: dict(), runs: dict() };
  const key: Record<string, RawQ> = dict();
  const addQ = (q: RawQ) => {
    if (typeof q.id !== 'string') return;
    ref.lv[q.id] = q.lv === 2 ? 2 : 1;
    key[q.id] = q;
  };
  for (const e of d.exams ?? []) for (const q of e.qs ?? []) addQ(q);
  for (const q of d.bank ?? []) addQ(q);
  const scored = (q: RawQ | undefined) => (q && typeof q.k === 'number' && q.k >= 0 ? 1 : 0);
  for (const e of d.exams ?? []) {
    if (typeof e.id === 'string') ref.runs[e.id] = (e.qs ?? []).reduce<number>((n, q) => n + scored(q), 0);
  }
  for (const m of d.mocks ?? []) {
    if (typeof m.id !== 'string') continue;
    ref.runs[m.id] = (m.qids ?? []).reduce<number>((n, id) => n + (typeof id === 'string' ? scored(key[id]) : 0), 0);
  }
  for (const c of d.cards ?? []) if (typeof c.id === 'string') ref.cards[c.id] = true;
  return ref;
}
