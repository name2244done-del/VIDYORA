import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, CheckCircle2, GraduationCap, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { submitPlanPaymentRequest } from './actions';

export const metadata = { title: 'Payment Confirmation | VIDYORA' };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ plan?: string; ref?: string; error?: string }> }) {
  const { plan: planId, ref, error: formError } = await searchParams;
  const referralCode = (ref ?? '').trim().toUpperCase();
  if (!planId || !referralCode) redirect('/plans');

  const supabase = await createClient();
  const [{ data: plan }, { data: settings }, { data: linkValid }] = await Promise.all([
    supabase.from('premium_packages').select('id,price_inr,course_count,active').eq('id', planId).eq('active', true).maybeSingle(),
    supabase.from('platform_payment_settings').select('payee_name,upi_id,qr_image_url').eq('singleton', true).maybeSingle(),
    supabase.rpc('is_valid_affiliate_link', { p_code: referralCode }),
  ]);
  if (!plan || !linkValid) redirect('/plans');

  const amount = Number(plan.price_inr).toLocaleString('en-IN');
  return <main className="checkout-page">
    <header className="checkout-header">
      <Link href="/" className="checkout-brand"><span>V</span> VIDYORA<span className="checkout-brand-dot">.</span></Link>
      <Link href={`/plans?ref=${encodeURIComponent(referralCode)}`} className="checkout-back"><ArrowLeft size={16}/> Back to plans</Link>
    </header>

    <section className="checkout-intro">
      <div className="checkout-kicker">SECURE ENROLMENT · MANUAL PAYMENT VERIFICATION</div>
      <h1>Complete your <em>enrolment.</em></h1>
      <p>Pay using the UPI details below, then submit your transaction information. Your plan activates after admin verification.</p>
    </section>

    {formError ? <div className="checkout-alert" role="alert">{formError === 'submit-failed' ? 'We could not submit your request. Please check your details and try again.' : 'Please check your details and submit again.'}</div> : null}

    <section className="checkout-layout">
      <aside className="checkout-payment-card">
        <div className="checkout-card-heading"><span className="checkout-step">01</span><div><small>PAYMENT DETAILS</small><h2>Pay for your plan</h2></div></div>
        <div className="checkout-plan-summary">
          <div><span>Selected plan</span><b>{plan.course_count} course{plan.course_count === 1 ? '' : 's'}</b></div>
          <strong>₹{amount}</strong>
        </div>
        <div className="checkout-payee">
          <span>PAYMENT TO</span>
          <strong>{settings?.payee_name || 'VIDYORA'}</strong>
        </div>
        <div className="checkout-upi-block">
          <span>UPI ID</span>
          <strong>{settings?.upi_id || 'Payment details unavailable'}</strong>
          <p>Open your UPI app and pay the exact plan amount shown above.</p>
        </div>
        {settings?.qr_image_url ? <div className="checkout-qr-note" style={{display:'grid',justifyItems:'center',gap:10,padding:16}}>
          <b>Scan to pay</b>
          <img src={settings.qr_image_url} alt="VIDYORA UPI payment QR code" width={240} height={240} loading="eager" referrerPolicy="no-referrer" style={{display:'block',width:'min(100%,240px)',height:'auto',aspectRatio:'1/1',objectFit:'contain',background:'#fff',borderRadius:10,padding:8}} />
          <p style={{margin:0,textAlign:'center'}}>Scan this QR code using any UPI app and pay ₹{amount}.</p>
        </div> : <div className="checkout-qr-note"><div className="checkout-qr-symbol">UPI</div><div><b>QR code not configured</b><p>Please use the UPI ID above or contact support.</p></div></div>}
        <div className="checkout-security"><ShieldCheck size={18}/><span>Every payment request is manually reviewed by the VIDYORA administration team.</span></div>
      </aside>

      <article className="checkout-form-card">
        <div className="checkout-card-heading"><span className="checkout-step">02</span><div><small>PAYMENT CONFIRMATION</small><h2>Submit transaction details</h2></div></div>
        <p className="checkout-form-intro">After completing your payment, enter the details exactly as shown in your UPI transaction receipt.</p>
        <form action={submitPlanPaymentRequest} className="checkout-form">
          <input type="hidden" name="plan_id" value={plan.id}/>
          <input type="hidden" name="referral_code" value={referralCode}/>
          <label>Full name<input name="customer_name" required minLength={2} maxLength={100} autoComplete="name" placeholder="Enter your full name"/></label>
          <label>Mobile number<input name="mobile_number" required inputMode="tel" pattern="[0-9+() -]{8,20}" maxLength={20} autoComplete="tel" placeholder="Enter your mobile number"/></label>
          <label>Transaction ID<input name="transaction_id" required minLength={4} maxLength={120} placeholder="Enter UPI transaction / UTR ID"/></label>
          <button type="submit" disabled={!settings?.upi_id}>Submit payment request <span>→</span></button>
        </form>
        <div className="checkout-footnote"><CheckCircle2 size={16}/><p>Submitting this form does not activate your plan. Your request goes to VIDYORA for verification. Course access is enabled only after approval.</p></div>
      </article>
    </section>
    <footer className="checkout-footer"><GraduationCap size={17}/> VIDYORA · Learn, grow and build your future.</footer>
  </main>;
}
