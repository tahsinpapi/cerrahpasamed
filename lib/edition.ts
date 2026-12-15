import { cache } from 'react';
import { getCurrentUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

// Which version of the site a signed-in account sees.
//   'cv' = Cardiovascular System 2002 (everyone)
//   'rs' = Respiratory System 2003 (only the accounts on the beta list, admin.beta_testers)
// The list lives in the "admin" schema, so only the project owner can read or change it.
// Nothing on the page tells anyone that a second version exists.
export type Edition = 'cv' | 'rs';

export const EDITION_NAME: Record<Edition, string> = {
  cv: 'Cardiovascular System 2002',
  rs: 'Respiratory System 2003',
};

export const getEdition = cache(async (): Promise<Edition> => {
  const user = await getCurrentUser();
  if (!user) return 'cv';
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('is_beta_tester');
    if (error) {
      console.error('beta check failed:', error.code, error.message);
      return 'cv';
    }
    return data === true ? 'rs' : 'cv';
  } catch (e) {
    console.error('beta check failed:', e instanceof Error ? e.message : e);
    return 'cv';
  }
});

// The private folder of an edition: private/ for 'cv', private/rs/ for 'rs'.
export function privatePrefix(edition: Edition): string[] {
  return edition === 'rs' ? ['rs'] : [];
}

// The table that keeps study progress, one per edition, so the two never mix.
export function progressTable(edition: Edition): 'study_progress' | 'study_progress_rs' {
  return edition === 'rs' ? 'study_progress_rs' : 'study_progress';
}
