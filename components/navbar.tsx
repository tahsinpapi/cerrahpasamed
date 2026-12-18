import Link from 'next/link';
import { signOut } from '@/app/actions/auth';
import { getCurrentUser } from '@/lib/auth';
import ThemeToggle from './theme-toggle';
import { SITE_NAME } from '@/lib/site';

// Server component: it asks the server who is signed in, so there is no flash of the wrong state.
export default async function Navbar() {
  const user = await getCurrentUser();

  return (
    <header className="nav">
      <nav className="nav-inner" aria-label="Main">
        <Link href={user ? '/study' : '/login'} className="brand">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v7.5M12 10.5 9.8 12.8M12 10.5l2.2 2.3" />
              <path d="M8.8 7.4C6 8.4 4.5 12.8 4.5 16.8c0 1.7 1.3 2.6 2.9 2.2C9 18.6 10 17.4 10 15.8V8.9c0-1-.5-1.7-1.2-1.5z" />
              <path d="M15.2 7.4c2.8 1 4.3 5.4 4.3 9.4 0 1.7-1.3 2.6-2.9 2.2-1.6-.4-2.6-1.6-2.6-3.2V8.9c0-1 .5-1.7 1.2-1.5z" />
            </svg>
          {SITE_NAME}
        </Link>
        <div className="nav-right">
          <ThemeToggle />
          {user ? (
            <>
              <Link href="/study" className="nav-link">
                Study
              </Link>
              <Link href="/leaderboard" className="nav-link">
                Leaderboard
              </Link>
              <Link href="/account" className="nav-link">
                Account
              </Link>
              <Link href="/study#level" className="nav-user" title="Open my level">
                {user.email}
              </Link>
              {/* A plain form posting to a server action: logout works even without JavaScript. */}
              <form action={signOut}>
                <button type="submit" className="btn btn-ghost">
                  Log out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="nav-link">
                Log in
              </Link>
              <Link href="/signup" className="btn btn-primary btn-sm">
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
