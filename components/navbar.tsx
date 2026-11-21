import Link from 'next/link';
import { signOut } from '@/app/actions/auth';
import { getCurrentUser } from '@/lib/auth';
import ThemeToggle from './theme-toggle';

// Server component: it asks the server who is signed in, so there is no flash of the wrong state.
export default async function Navbar() {
  const user = await getCurrentUser();

  return (
    <header className="nav">
      <nav className="nav-inner" aria-label="Main">
        <Link href={user ? '/study' : '/login'} className="brand">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" />
            <path d="M6 12h3l1.5-2.5 2 4.5 1.5-2H18" />
          </svg>
          Cardiovascular System 2002
        </Link>
        <div className="nav-right">
          <ThemeToggle />
          {user ? (
            <>
              <Link href="/study" className="nav-link">
                Study
              </Link>
              <Link href="/study#videos" className="nav-link">
                Videos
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
