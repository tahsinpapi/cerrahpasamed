import type { Metadata } from 'next';
import { safeNext } from '@/lib/safe-redirect';
import LoginForm from './login-form';

export const metadata: Metadata = { title: 'Log in' };

const NOTICES: Record<string, string> = {
  confirm_failed: 'That confirmation link is invalid or has expired. If you already confirmed, just log in.',
};

type Props = { searchParams: Promise<{ next?: string; error?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const next = safeNext(params.next);
  const notice = params.error ? NOTICES[params.error] : undefined;

  return <LoginForm next={next} notice={notice} />;
}
