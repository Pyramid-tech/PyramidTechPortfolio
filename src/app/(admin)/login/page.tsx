import type { Metadata } from 'next';
import { LoginForm } from '@/components/forms';

export const metadata: Metadata = { title: 'Login', robots: { index: false, follow: false } };

export default function LoginPage() {
  return <LoginForm />;
}
