import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { submitPlanPaymentRequest } from './actions';

export const metadata = { title: 'Payment Confirmation | VIDYORA' };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ plan?: string; ref?: string }> }) {
  const { plan: planId, ref } = await searchParams;
  const referralCode = (ref ?? '').trim().toUpperCase();
  if (!planId || !referralCode) redirect('/plans');

  const supabase = await createClient();
  const [{ data: plan }, { data: link }, { data: settings }] = await Promise.all([
    supabase.from('premium_packages').select('id,price_inr,course_count,active').eq('id', planId).eq('active', true).maybeSingle(),
    supabase.from('affiliate_links').select('id').eq('code', referralCode).eq('active', true).maybeSingle(),
    supabase.from('platform_payment_settings').select('payee_name,upi_id,qr_image_url').eq('singleton', true).maybeSingle(),
  ]);
  if (!plan || !link) redirect('/plans');

  const paymentReady = Boolean(settings?.upi_id);
  return <main style={{minHeight:'100vh',background:'#f7f8f3',color:'#17241d',padding:'28px 18px 70px'}}>
    <header style={{maxWidth:920,margin:'0 auto 34px'}}><Link href={`/plans?ref=${encodeURIComponent(referralCode)}`} className="text-link"><ArrowLeft size={16}/> Back to plans</Link></header>
    <section style={{maxWidth:920,margin:'0 auto',display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(280px,.8fr)',gap:22}}>
      <article style={{background:'#fff',border:'1px solid #e3e9e0',borderRadius:16,padding:26}}>
        <div className="eyebrow">PAYMENT CONFIRMATION</div><h1 style={{font:'800 30px Manrope,sans-serif',margin:'12px 0'}}>Submit your payment details</h1>
        <p style={{fontSize:13,color:'#718077',lineHeight:1.8}}>After making the payment, enter the transaction ID below. Your request will be sent to VIDYORA administration for manual verification.</p>
        {!paymentReady && <p style={{padding:13,background:'#fff6e8',borderRadius:9,color:'#91672b',fontSize:12,lineHeight:1.7}}>Payment instructions are not configured yet. Please check again later.</p>}
        <form action={submitPlanPaymentRequest} style={{display:'grid',gap:14,marginTop:20}}>
          <input type="hidden" name="plan_id" value={plan.id}/><input type="hidden" name="referral_code" value={referralCode}/>
          <label style={label}>Full name<input name="customer_name" required minLength={2} maxLength={100} autoComplete="name" style={field}/></label>
          <label style={label}>Mobile number<input name="mobile_number" required inputMode="tel" pattern="[0-9+() -]{8,20}" maxLength={20} autoComplete="tel" style={field}/></label>
          <label style={label}>Transaction ID<input name="transaction_id" required minLength={4} maxLength={120} style={field}/></label>
          <button className="btn" type="submit" disabled={!paymentReady}>Send payment request</button>
        </form>
        <p style={{fontSize:11,color:'#87948a',lineHeight:1.7,marginTop:15}}>Submitting this form does not activate your plan. Your account is created next; course and affiliate access remain locked until approval.</p>
      </article>
      <aside style={{alignSelf:'start',background:'#fff',border:'1px solid #e3e9e0',borderRadius:16,padding:24}}>
        <div className="eyebrow">YOUR SELECTED PLAN</div><h2 style={{font:'800 32px Manrope',margin:'10px 0'}}>₹{Number(plan.price_inr).toLocaleString('en-IN')}</h2><p style={{color:'#718077',fontSize:12}}>{plan.course_count} courses included after approval</p>
        <div style={{borderTop:'1px solid #edf0eb',paddingTop:18,marginTop:18}}>
          <b style={{fontSize:13}}>Payment to</b><p style={{fontSize:13,color:'#52685a',marginBottom:5}}>{settings?.payee_name || 'VIDYORA'}</p>
          <b style={{fontSize:13}}>UPI ID</b><p style={{fontSize:13,color:'#315d45',fontWeight:800,overflowWrap:'anywhere'}}>{settings?.upi_id || 'Not configured'}</p>
          {settings?.qr_image_url && <img src={settings.qr_image_url} alt="VIDYORA payment QR code" style={{width:'100%',maxWidth:220,display:'block',margin:'14px auto',borderRadius:10}}/>}
        </div>
        <div style={{padding:12,background:'#f4f7f1',borderRadius:9,fontSize:11,color:'#718077',lineHeight:1.7}}><ShieldCheck size={15} style={{display:'inline',verticalAlign:'middle',marginRight:6}}/>Payment is manually verified by the VIDYORA admin.</div>
      </aside>
    </section>
  </main>;
}

const label = { display:'grid',gap:7,fontSize:12,fontWeight:700,color:'#52685a' } as const;
const field = { width:'100%',padding:'12px 13px',border:'1px solid #dce4da',borderRadius:8,background:'#fff',color:'#17241d',fontSize:14,outlineColor:'#86a96d' } as const;
