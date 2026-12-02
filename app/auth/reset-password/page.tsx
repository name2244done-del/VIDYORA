'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => {
      if (active) setReady(Boolean(data.session));
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (active && (event === 'PASSWORD_RECOVERY' || session)) setReady(true);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    if (password.length < 8) return setMessage('Password must be at least 8 characters.');
    if (password !== confirmPassword) return setMessage('Passwords do not match.');
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setSuccess(true);
      await supabase.auth.signOut();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to update password. Please request a new reset link.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#f7f8f3' }}>
      <section style={{ width: '100%', maxWidth: 430, padding: 32, background: '#fff', border: '1px solid #e6eae2', borderRadius: 14 }}>
        <Link href="/" style={{ color: '#315d45', fontWeight: 800, letterSpacing: '-.5px' }}>VIDYORA.</Link>
        <h1 style={{ margin: '24px 0 8px', fontSize: 28, color: '#17241d' }}>{success ? 'Password updated' : 'Create a new password'}</h1>
        {success ? <>
          <p style={{ color: '#718077', fontSize: 14, lineHeight: 1.7 }}>Your password has been changed. You can now log in with your new password.</p>
          <Link href="/auth" style={{ display: 'block', marginTop: 20, padding: 14, borderRadius: 7, background: '#315d45', color: '#fff', fontWeight: 700, textAlign: 'center', textDecoration: 'none' }}>Back to login</Link>
        </> : !ready ? <>
          <p style={{ color: '#718077', fontSize: 14, lineHeight: 1.7 }}>This reset link is invalid, expired, or already used. Request a new password reset email.</p>
          <Link href="/auth/forgot-password" style={{ display: 'block', marginTop: 20, padding: 14, borderRadius: 7, background: '#315d45', color: '#fff', fontWeight: 700, textAlign: 'center', textDecoration: 'none' }}>Request a new link</Link>
        </> : <>
          <p style={{ margin: '0 0 24px', color: '#718077', fontSize: 14 }}>Choose a new password for your VIDYORA account.</p>
          <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
            <label style={{ display: 'grid', gap: 7, fontSize: 13, color: '#425348' }}>New password
              <input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} style={fieldStyle} />
            </label>
            <label style={{ display: 'grid', gap: 7, fontSize: 13, color: '#425348' }}>Confirm new password
              <input required minLength={8} type="password" autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} style={fieldStyle} />
            </label>
            <button disabled={busy} type="submit" style={{ border: 0, borderRadius: 7, padding: 14, background: '#315d45', color: '#fff', fontWeight: 700, cursor: busy ? 'wait' : 'pointer' }}>{busy ? 'Updating…' : 'Update password'}</button>
          </form>
        </>}
        {message && <p role="alert" style={{ marginTop: 16, color: '#a33d32', fontSize: 13, lineHeight: 1.6 }}>{message}</p>}
      </section>
    </main>
  );
}

const fieldStyle = {
  width: '100%', padding: '12px 13px', border: '1px solid #dce4da',
  borderRadius: 7, outlineColor: '#86a96d', color: '#17241d', background: '#fff',
};
