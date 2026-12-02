'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: 'https://vidyora-manu-bae5.vercel.app/auth/callback?next=%2Fauth%2Freset-password',
      });
      if (error) throw error;
      setSent(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to send the reset email. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#f7f8f3' }}>
      <section style={{ width: '100%', maxWidth: 430, padding: 32, background: '#fff', border: '1px solid #e6eae2', borderRadius: 14 }}>
        <Link href="/" style={{ color: '#315d45', fontWeight: 800, letterSpacing: '-.5px' }}>VIDYORA.</Link>
        <h1 style={{ margin: '24px 0 8px', fontSize: 28, color: '#17241d' }}>Forgot password?</h1>
        <p style={{ margin: '0 0 24px', color: '#718077', fontSize: 14, lineHeight: 1.6 }}>Enter your account email. We’ll send you a secure link to choose a new password.</p>
        {sent ? (
          <div role="status" style={{ padding: 16, borderRadius: 10, background: '#edf4e8', color: '#315d45', fontSize: 14, lineHeight: 1.7 }}>
            If an account exists for this email, a password reset link has been sent. Check your inbox and spam folder.
          </div>
        ) : (
          <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
            <label style={{ display: 'grid', gap: 7, fontSize: 13, color: '#425348' }}>Email
              <input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} style={fieldStyle} />
            </label>
            <button disabled={busy} type="submit" style={{ border: 0, borderRadius: 7, padding: 14, background: '#315d45', color: '#fff', fontWeight: 700, cursor: busy ? 'wait' : 'pointer' }}>{busy ? 'Sending…' : 'Send reset link'}</button>
          </form>
        )}
        {message && <p role="alert" style={{ marginTop: 16, color: '#a33d32', fontSize: 13, lineHeight: 1.6 }}>{message}</p>}
        <p style={{ marginTop: 22, fontSize: 13 }}><Link href="/auth" style={{ color: '#315d45', fontWeight: 700 }}>Back to login</Link></p>
      </section>
    </main>
  );
}

const fieldStyle = {
  width: '100%', padding: '12px 13px', border: '1px solid #dce4da',
  borderRadius: 7, outlineColor: '#86a96d', color: '#17241d', background: '#fff',
};
