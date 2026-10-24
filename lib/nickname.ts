// Nicknames are the only name other people ever see (on the leaderboard).
// The database enforces length and "no @"; this adds friendlier rules and messages.

export const NICK_MIN = 3;
export const NICK_MAX = 24;

export function normalizeNickname(raw: unknown): string {
  return typeof raw === 'string' ? raw.normalize('NFC').replace(/\s+/g, ' ').trim() : '';
}

// An empty nickname is allowed (it means "no nickname"); returns an error message or null.
export function validateNickname(nickname: string): string | null {
  if (!nickname) return null;
  const length = [...nickname].length; // counts characters like the database does, not UTF-16 units
  if (length < NICK_MIN || length > NICK_MAX) return `Use ${NICK_MIN} to ${NICK_MAX} characters.`;
  if (!/^[\p{L}\p{Nd}][\p{L}\p{Nd} ._-]*$/u.test(nickname)) {
    return 'Use letters, numbers, spaces, dots, dashes or underscores, and start with a letter or number.';
  }
  if ((nickname.match(/\p{L}/gu) ?? []).length < 2) return 'Include at least two letters.';
  return null;
}
