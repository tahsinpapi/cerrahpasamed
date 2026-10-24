import { redirect } from 'next/navigation';

// "/" has no content of its own. Signed-out visitors are sent to /login by proxy.ts first.
export default function Home() {
  redirect('/study');
}
