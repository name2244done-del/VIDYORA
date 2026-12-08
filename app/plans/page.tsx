import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, CheckCircle2, GraduationCap } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';

export const metadata = { title: 'Choose a Plan | VIDYORA' };

export default async function PlansPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams;
  const referralCode = (ref ?? '').trim().toUpperCase();
  if (!referralCode) redirect('/?message=affiliate-link-required');

  const supabase = await createClient();
  const [{ data: plans, error }, { data: link }] = await Promise.all([
    supabase.from('premium_packages').select('id,price_inr,course_count,affiliate_percent,active').eq('active', true).order('price_inr'),
    supabase.from('affiliate_links').select('id').eq('code', referralCode).eq('active', true).maybeSingle(),
  ]);
  if (!link) return <main style={{ minHeight:'100vh',padding:24,background:'#f7f8f3',color:'#17241d' }}><section style={{ maxWidth:620,margin:'12vh auto',padding:32,background:'#fff',border:'1px solid #e6eae2',borderRadius:18 }}><h1>Affiliate link unavailable</h1><p style={{color:'#718077',lineHeight:1.8}}>This referral link is invalid or inactive. Please ask the person who shared it for their current VIDYORA link.</p><Link href="/" className="btn">Back to home</Link></section></main>;

  return <main style={{minHeight:'100vh',background:'#f7f8f3',color:'#17241d',padding:'28px 18px 70px'}}>
    <header style={{maxWidth:1080,margin:'0 auto 44px',display:'flex',justifyContent:'space-between',alignItems:'center'}}><Link href="/" className="brand"><span className="brand-icon">V</span>VIDYORA<span className="brand-dot">.</span></Link><Link href="/auth" className="login">Already have an account? Log in</Link></header>
    <section style={{maxWidth:1080,margin:'0 auto'}}>
      <div className="eyebrow">VIDYORA LEARNING PLANS</div><h1 style={{font:'800 clamp(34px,5vw,52px)/1.08 Manrope,sans-serif',letterSpacing:'-2px',margin:'14px 0'}}>Choose your <em>learning plan.</em></h1>
      <p style={{maxWidth:620,color:'#718077',lineHeight:1.8}}>Choose a plan, complete your payment and submit the transaction details. Your account will be activated for learning after the admin verifies your payment.</p>
      {error ? <p className="empty">Plans could not be loaded. Please try again later.</p> : <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:16,marginTop:30}}>
        {(plans ?? []).map((plan,index)=><article key={plan.id} style={{background:'#fff',border:'1px solid #e3e9e0',borderRadius:16,padding:24,boxShadow:index===2?'0 14px 35px rgba(49,93,69,.08)':'none'}}>
          <span style={{fontSize:11,fontWeight:800,letterSpacing:1.2,color:'#65805e'}}>VIDYORA PLAN</span>
          <div style={{font:'800 36px Manrope,sans-serif',marginTop:16}}>₹{Number(plan.price_inr).toLocaleString('en-IN')}</div>
          <p style={{color:'#718077',fontSize:13}}>{plan.course_count} course{plan.course_count===1?'':'s'} included</p>
          <div style={{display:'grid',gap:10,margin:'22px 0',color:'#52685a',fontSize:12}}><span><CheckCircle2 size={15} style={{display:'inline',verticalAlign:'middle',marginRight:7}}/>Access after admin approval</span><span><CheckCircle2 size={15} style={{display:'inline',verticalAlign:'middle',marginRight:7}}/>Personal affiliate link after activation</span><span><CheckCircle2 size={15} style={{display:'inline',verticalAlign:'middle',marginRight:7}}/>Wallet and withdrawal access</span></div>
          <Link className="btn" style={{width:'100%'}} href={`/checkout?plan=${plan.id}&ref=${encodeURIComponent(referralCode)}`}>Choose plan <ArrowRight size={16}/></Link>
        </article>)}
      </div>}
    </section>
  </main>;
}
