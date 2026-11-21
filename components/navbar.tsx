import Link from 'next/link';
import { signOut } from '@/app/actions/auth';
import { getCurrentUser } from '@/lib/auth';

// Server component: it asks the server who is signed in, so there is no flash of the wrong state.
export default async function Navbar() {
  const user = await getCurrentUser();

  return (
    <header className="nav">
      <nav className="nav-inner" aria-label="Main">
        <Link href={user ? '/study' : '/login'} className="brand">
          Cardiovascular 2002 Members
        </Link>
        <div className="nav-right">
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
