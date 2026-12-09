import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { submitPlanUpgradeRequest } from '@/app/checkout/actions';

export const metadata={title:'Upgrade Payment | VIDYORA'};
export default async function UpgradeCheckoutPage({searchParams}:{searchParams:Promise<{plan?:string;error?:string}>}){
 const {plan:planId,error:formError}=await searchParams;
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user) redirect('/auth?next=/dashboard/my-plan');
 if(!planId) redirect('/dashboard/upgrade');
 const [{data:current},{data:target},{data:settings},{data:profile}] = await Promise.all([
  supabase.from('plan_payment_requests').select('id,plan_id,customer_name,mobile_number,created_at').eq('user_id',user.id).eq('status','approved').order('created_at',{ascending:false}).limit(1).maybeSingle(),
  supabase.from('premium_packages').select('id,price_inr,course_count,active').eq('id',planId).eq('active',true).maybeSingle(),
  supabase.from('platform_payment_settings').select('payee_name,upi_id,qr_image_url').eq('singleton',true).maybeSingle(),
  supabase.from('profiles').select('full_name,email').eq('id',user.id).maybeSingle()
 ]);
 if(!current||!target) redirect('/dashboard/upgrade');
 const {data:currentPlan}=await supabase.from('premium_packages').select('id,price_inr,course_count').eq('id',current.plan_id).maybeSingle();
 if(!currentPlan||Number(target.price_inr)<=Number(currentPlan.price_inr)||target.course_count<=currentPlan.course_count) redirect('/dashboard/upgrade');
 const difference=Number(target.price_inr)-Number(currentPlan.price_inr);
 return <main className="checkout-page"><header className="checkout-header"><Link href="/dashboard/my-plan" className="checkout-brand"><span>V</span> VIDYORA<span className="checkout-brand-dot">.</span></Link><Link href="/dashboard/upgrade" className="checkout-back"><ArrowLeft size={16}/> Back to upgrades</Link></header>
 <section className="checkout-intro"><div className="checkout-kicker">MEMBERSHIP UPGRADE · MANUAL PAYMENT VERIFICATION</div><h1>Upgrade your <em>membership.</em></h1><p>Pay only the difference. Your current plan remains active until admin approval.</p></section>
 {formError?<div className="checkout-alert" role="alert">{decodeURIComponent(formError)}</div>:null}
 <section className="checkout-layout"><aside className="checkout-payment-card"><div className="checkout-card-heading"><span className="checkout-step">01</span><div><small>UPGRADE SUMMARY</small><h2>Payment details</h2></div></div>
 <div className="checkout-plan-summary"><div><span>Current plan</span><b>{currentPlan.course_count} courses · ₹{Number(currentPlan.price_inr).toLocaleString('en-IN')}</b></div><div><span>New plan</span><b>{target.course_count} courses · ₹{Number(target.price_inr).toLocaleString('en-IN')}</b></div><strong>₹{difference.toLocaleString('en-IN')}</strong></div>
 <div className="checkout-payee"><span>PAYMENT TO</span><strong>{settings?.payee_name||'VIDYORA'}</strong></div><div className="checkout-upi-block"><span>UPI ID</span><strong>{settings?.upi_id||'Payment details unavailable'}</strong><p>Pay the exact upgrade difference shown above.</p></div>
 {settings?.qr_image_url ? <div className="checkout-qr-note" style={{display:'grid',justifyItems:'center',gap:10,padding:16}}><b>Scan to pay</b><img src={settings.qr_image_url} alt="VIDYORA UPI payment QR code" width={240} height={240} loading="eager" referrerPolicy="no-referrer" style={{display:'block',width:'min(100%,240px)',height:'auto',aspectRatio:'1/1',objectFit:'contain',background:'#fff',borderRadius:10,padding:8}}/><p style={{margin:0,textAlign:'center'}}>Scan this QR code using any UPI app and pay ₹{difference.toLocaleString('en-IN')}.</p></div> : <div className="checkout-qr-note"><div className="checkout-qr-symbol">UPI</div><div><b>QR code not configured</b><p>Please use the UPI ID above or contact support.</p></div></div>}
 <div className="checkout-security"><ShieldCheck size={18}/><span>Upgrade activates only after admin verifies your transaction.</span></div></aside>
 <article className="checkout-form-card"><div className="checkout-card-heading"><span className="checkout-step">02</span><div><small>PAYMENT CONFIRMATION</small><h2>Submit transaction details</h2></div></div>
 <form action={submitPlanUpgradeRequest} className="checkout-form"><input type="hidden" name="plan_id" value={target.id}/>
 <label>Full name<input name="customer_name" required minLength={2} maxLength={100} defaultValue={profile?.full_name||current.customer_name||''}/></label>
 <label>Mobile number<input name="mobile_number" required inputMode="tel" pattern="[0-9+() -]{8,20}" maxLength={20} defaultValue={current.mobile_number||''}/></label>
 <label>Transaction ID<input name="transaction_id" required minLength={4} maxLength={120} placeholder="Enter UPI transaction / UTR ID"/></label>
 <button type="submit" disabled={!settings?.upi_id}>Submit upgrade request <span>→</span></button></form>
 <div className="checkout-footnote"><CheckCircle2 size={16}/><p>Submitting does not activate the upgrade. Your current plan stays active until approval.</p></div></article></section></main>;
}
