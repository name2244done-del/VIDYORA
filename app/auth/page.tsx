'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function AuthPage() {
  const router = useRouter();
  const getNextPath = () => {
    const requested = new URLSearchParams(window.location.search).get('next');
    return requested && requested.startsWith('/') && !requested.startsWith('//') ? requested : '/dashboard';
  };
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [confirmationEmail, setConfirmationEmail] = useState('');
  const [affiliateCode, setAffiliateCode] = useState('');
  const [paymentRequestToken, setPaymentRequestToken] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('ref')?.trim().toUpperCase() ?? '';
    const requestToken = params.get('request')?.trim() ?? '';
    setAffiliateCode(code);
    setPaymentRequestToken(requestToken);
    if (code && requestToken) setMode('signup');
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');

    try {
      const supabase = createClient();
      if (mode === 'signup') {
        if (!affiliateCode || !paymentRequestToken) throw new Error('Start from a valid affiliate link, choose a plan, and submit your payment request before creating an account.');
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName.trim(), affiliate_code: affiliateCode, payment_request_token: paymentRequestToken }, emailRedirectTo: `${window.location.origin}/auth/callback?request=${encodeURIComponent(paymentRequestToken)}&next=/dashboard` },
        });
        if (error) throw error;
        if (data.session) {
          const { error: attachError } = await supabase.rpc('attach_plan_payment_request', { p_request_token: paymentRequestToken });
          if (attachError) throw attachError;
          router.replace(getNextPath());
          router.refresh();
        } else {
          setConfirmationEmail(email.trim());
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (paymentRequestToken) {
          const { error: attachError } = await supabase.rpc('attach_plan_payment_request', { p_request_token: paymentRequestToken });
          if (attachError) throw attachError;
        }
        router.replace(getNextPath());
        router.refresh();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#f7f8f3' }}>
      {confirmationEmail && (
        <div role="presentation" onClick={() => setConfirmationEmail('')} style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'grid', placeItems: 'center', padding: 20, background: 'rgba(12, 24, 17, .58)', backdropFilter: 'blur(7px)' }}>
          <section role="dialog" aria-modal="true" aria-labelledby="email-confirm-title" onClick={event => event.stopPropagation()} style={{ width: '100%', maxWidth: 460, padding: '34px 30px', borderRadius: 20, background: '#fff', border: '1px solid #e4ebe2', boxShadow: '0 24px 80px rgba(0,0,0,.2)', textAlign: 'center' }}>
            <div aria-hidden="true" style={{ width: 66, height: 66, margin: '0 auto 20px', display: 'grid', placeItems: 'center', borderRadius: 22, background: '#eaf4ec', color: '#315d45', fontSize: 30 }}>✉</div>
            <p style={{ margin: '0 0 8px', color: '#52745c', fontSize: 12, fontWeight: 800, letterSpacing: '1.5px', textTransform: 'uppercase' }}>VIDYORA account</p>
            <h2 id="email-confirm-title" style={{ margin: '0 0 12px', color: '#17241d', fontSize: 25, lineHeight: 1.2 }}>Check your inbox</h2>
            <p style={{ margin: '0 0 12px', color: '#64736a', fontSize: 14, lineHeight: 1.7 }}>Your account has been created. We’ve requested a confirmation email for:</p>
            <p style={{ margin: '0 0 18px', padding: '13px 14px', borderRadius: 10, background: '#f3f7f1', color: '#244b32', fontSize: 15, fontWeight: 700, overflowWrap: 'anywhere' }}>{confirmationEmail}</p>
            <p style={{ margin: '0 0 24px', color: '#64736a', fontSize: 13, lineHeight: 1.7 }}>Open the email and tap its confirmation link. Then return to VIDYORA and log in. If it doesn’t appear soon, check your spam or junk folder.</p>
            <button onClick={() => { setConfirmationEmail(''); setMode('login'); }} style={{ width: '100%', border: 0, borderRadius: 10, padding: 14, background: '#315d45', color: '#fff', fontWeight: 750, cursor: 'pointer' }}>Got it — back to login</button>
            <button onClick={() => setConfirmationEmail('')} style={{ marginTop: 13, border: 0, background: 'transparent', color: '#718077', fontSize: 13, cursor: 'pointer' }}>Close</button>
          </section>
        </div>
      )}
      <section style={{ width: '100%', maxWidth: 430, padding: 32, background: '#fff', border: '1px solid #e6eae2', borderRadius: 14 }}>
        <Link href="/" style={{ color: '#315d45', fontWeight: 800, letterSpacing: '-.5px' }}>VIDYORA.</Link>
        <h1 style={{ margin: '24px 0 8px', fontSize: 28, color: '#17241d' }}>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
        <p style={{ margin: '0 0 24px', color: '#718077', fontSize: 14 }}>{mode === 'login' ? 'Sign in to continue to your VIDYORA dashboard.' : 'Your payment request has been submitted. Create your account to explore VIDYORA while your payment is reviewed.'}</p>
        {mode === 'signup' && <p style={{ margin: '0 0 16px', padding: '10px 12px', borderRadius: 8, background: '#edf4e8', color: '#315d45', fontSize: 12 }}>Payment request received · Affiliate code: <b>{affiliateCode}</b></p>}
        <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
          {mode === 'signup' && (
            <label style={{ display: 'grid', gap: 7, fontSize: 13, color: '#425348' }}>
              Full name
              <input required value={fullName} onChange={e => setFullName(e.target.value)} autoComplete="name" style={fieldStyle} />
            </label>
          )}
          <label style={{ display: 'grid', gap: 7, fontSize: 13, color: '#425348' }}>
            Email
            <input required type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" style={fieldStyle} />
          </label>
          <label style={{ display: 'grid', gap: 7, fontSize: 13, color: '#425348' }}>
            Password
            <input required minLength={8} type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} style={fieldStyle} />
          </label>
          <button disabled={busy} type="submit" style={{ border: 0, borderRadius: 7, padding: 14, background: '#315d45', color: '#fff', fontWeight: 700, cursor: busy ? 'wait' : 'pointer' }}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
          </button>
        </form>
        {mode === 'login' && <p style={{ margin: '2px 0 0', textAlign: 'right', fontSize: 13 }}><Link href="/auth/forgot-password" style={{ color: '#315d45', fontWeight: 700 }}>Forgot password?</Link></p>}
        {message && <p role="status" style={{ marginTop: 16, color: '#536b58', fontSize: 13, lineHeight: 1.6 }}>{message}</p>}
        <p style={{ marginTop: 22, fontSize: 13, color: '#718077' }}>
          {mode === 'login' ? (
            affiliateCode && paymentRequestToken ? <>New to VIDYORA? <button onClick={() => { setMode('signup'); setMessage(''); }} style={{ border: 0, padding: 0, background: 'none', color: '#315d45', fontWeight: 700, cursor: 'pointer' }}>Create account using this affiliate link</button></> : 'New accounts are created after choosing a plan and submitting a payment request through an affiliate link.'
          ) : (
            <>Already have an account? <button onClick={() => { setMode('login'); setMessage(''); }} style={{ border: 0, padding: 0, background: 'none', color: '#315d45', fontWeight: 700, cursor: 'pointer' }}>Log in</button></>
          )}
        </p>
      </section>
    </main>
  );
}

const fieldStyle = {
  width: '100%',
  padding: '12px 13px',
  border: '1px solid #dce4da',
  borderRadius: 7,
  outlineColor: '#86a96d',
  color: '#17241d',
  background: '#fff',
};
