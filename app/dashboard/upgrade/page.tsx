import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2, Crown } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';

export const metadata={title:'Upgrade Membership | VIDYORA'};
const money=(n:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);

export default async function UpgradePage({searchParams}:{searchParams:Promise<{error?:string}>}){
 const params=await searchParams;
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user) redirect('/auth?next=/dashboard/my-plan');
 const {data:current}=await supabase.from('plan_payment_requests').select('id,plan_id,created_at').eq('user_id',user.id).eq('status','approved').order('created_at',{ascending:false}).limit(1).maybeSingle();
 if(!current) redirect('/dashboard/my-plan?error=no-active-plan');
 const [{data:currentPlan},{data:plans},{data:pending}] = await Promise.all([
  supabase.from('premium_packages').select('id,price_inr,course_count').eq('id',current.plan_id).maybeSingle(),
  supabase.from('premium_packages').select('id,price_inr,course_count,active').eq('active',true).order('price_inr'),
  supabase.from('plan_payment_requests').select('id').eq('user_id',user.id).eq('request_type','upgrade').eq('status','pending').limit(1).maybeSingle()
 ]);
 if(!currentPlan) redirect('/dashboard/my-plan');
 const upgrades=(plans??[]).filter(p=>Number(p.price_inr)>Number(currentPlan.price_inr)&&p.course_count>currentPlan.course_count);
 return <main style={{minHeight:'100vh',background:'#f5f7f2',color:'#1c2b22',padding:'24px 16px 60px'}}>
  <div style={{maxWidth:900,margin:'0 auto'}}>
   <Link href="/dashboard/my-plan" style={{display:'inline-flex',gap:8,alignItems:'center',color:'#52705c',textDecoration:'none',fontSize:13,fontWeight:700}}><ArrowLeft size={16}/> Back to My Plan</Link>
   <header style={{margin:'28px 0'}}><span style={{fontSize:11,fontWeight:800,letterSpacing:2,color:'#718b70'}}>VIDYORA MEMBERSHIP</span><h1 style={{fontSize:'clamp(30px,5vw,44px)',letterSpacing:-1.5,margin:'10px 0'}}>Upgrade your plan</h1><p style={{color:'#718077',lineHeight:1.7}}>Choose a higher membership. You only pay the difference between your current plan and the new plan.</p></header>
   <section style={{background:'#e9f1e5',border:'1px solid #dbe7d6',borderRadius:16,padding:22,marginBottom:22}}>
    <span style={{fontSize:10,fontWeight:800,letterSpacing:1.5,color:'#5d795d'}}>YOUR CURRENT PLAN</span><div style={{display:'flex',justifyContent:'space-between',gap:10,alignItems:'center',flexWrap:'wrap',marginTop:8}}><div><b style={{fontSize:26}}>{money(Number(currentPlan.price_inr))}</b><p style={{margin:'4px 0',color:'#607466',fontSize:13}}>{currentPlan.course_count} courses included</p></div><Crown size={28} color="#315d45"/></div>
   </section>
   {pending?<div role="status" style={{background:'#fff6e5',border:'1px solid #f0dfb8',padding:18,borderRadius:12,color:'#86652d'}}>You already have an upgrade request waiting for admin approval. Your current plan remains active until it is reviewed. <Link href="/dashboard/my-plan">View request status</Link></div>:null}
   {params.error?<p role="alert" style={{color:'#9b4b40'}}>We could not load your upgrade request. Please review the plan and try again.</p>:null}
   {!pending&&upgrades.length===0?<section style={{background:'#fff',border:'1px solid #e4e9e1',borderRadius:14,padding:24}}>There are currently no higher active plans available. Please check again later.</section>:null}
   {!pending&&upgrades.length>0?<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,240px),1fr))',gap:16}}>{upgrades.map(p=>{const diff=Number(p.price_inr)-Number(currentPlan.price_inr);return <article key={p.id} style={{background:'#fff',border:'1px solid #e1e8df',borderRadius:16,padding:22,display:'flex',flexDirection:'column',gap:12}}>
    <span style={{fontSize:10,fontWeight:800,letterSpacing:1.3,color:'#718b70'}}>AVAILABLE UPGRADE</span><b style={{fontSize:32}}>{money(Number(p.price_inr))}</b><span style={{fontSize:13,color:'#718077'}}>{p.course_count} courses included</span>
    <div style={{borderTop:'1px solid #edf0eb',paddingTop:12}}><span style={{fontSize:11,color:'#718077'}}>Upgrade difference</span><div style={{fontSize:23,fontWeight:850,color:'#315d45'}}>{money(diff)}</div></div>
    <Link href={`/dashboard/upgrade-checkout?plan=${p.id}`} style={{marginTop:'auto',display:'flex',alignItems:'center',justifyContent:'center',gap:8,padding:13,borderRadius:9,background:'#315d45',color:'#fff',textDecoration:'none',fontSize:13,fontWeight:800}}>Upgrade to this plan <ArrowRight size={16}/></Link>
   </article>})}</div>:null}
  </div>
 </main>;
}
