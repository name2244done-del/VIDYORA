import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, CheckCircle2, CreditCard, ShieldCheck, XCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { approvePlanPayment, rejectPlanPayment } from '../actions';
import styles from '../dashboard.module.css';
import ApprovalForm from './approval-form';

export const metadata = { title: 'Payment Requests | VIDYORA Admin' };

export default async function PaymentRequestsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth?next=/dashboard/payment-requests');
  const { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', user.id);
  if (!(roles ?? []).some((row) => row.role === 'admin')) redirect('/dashboard');

  const { data: requests, error } = await supabase.from('plan_payment_requests')
    .select('id,user_id,plan_id,previous_plan_id,request_type,amount_inr,customer_name,mobile_number,transaction_id,referral_code,status,admin_note,created_at,assigned_course_count')
    .order('created_at', { ascending: false }).limit(150);
  const planIds = [...new Set((requests ?? []).flatMap((r) => [r.plan_id,r.previous_plan_id].filter(Boolean) as string[]))];
  const userIds = [...new Set((requests ?? []).map((r) => r.user_id).filter(Boolean) as string[])];
  const [{ data: plans }, { data: profiles }] = await Promise.all([
    planIds.length ? supabase.from('premium_packages').select('id,course_count,price_inr,affiliate_percent,vidyora_percent').in('id', planIds) : Promise.resolve({data:[] as {id:string;course_count:number;price_inr:number;affiliate_percent:number;vidyora_percent:number}[]}),
    userIds.length ? supabase.from('profiles').select('id,full_name,email').in('id', userIds) : Promise.resolve({data:[] as {id:string;full_name:string|null;email:string|null}[]}),
  ]);
  const planMap = new Map((plans ?? []).map((p) => [p.id, p]));
  const userMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  return <main className={styles.page}>
    <aside className={styles.sidebar}><Link href="/" className={styles.brand}><span>V</span> VIDYORA<span className={styles.dot}>.</span></Link><div className={styles.sideLabel}>ADMINISTRATION</div><nav className={styles.nav}><Link href="/dashboard" className={styles.navLink}><ArrowLeft size={18}/>Overview</Link><Link href="/dashboard/payment-requests" className={styles.activeNav}><CreditCard size={18}/>Payment requests</Link><Link href="/dashboard/withdrawals" className={styles.navLink}>Withdrawals</Link><Link href="/dashboard/payment-settings" className={styles.navLink}>Payment settings</Link><Link href="/dashboard/users" className={styles.navLink}>Users</Link></nav></aside>
    <section className={styles.main}><header className={styles.topbar}><div><span className={styles.breadcrumb}>VIDYORA / ADMIN</span><h1>Payment requests</h1></div><span className={styles.rolePill}><ShieldCheck size={15}/>Administrator</span></header>
      <div className={styles.content}><section className={styles.welcome}><div><span className={styles.eyebrow}>MANUAL PAYMENT VERIFICATION</span><h2>Review plan payments.</h2><p>Verify new memberships and plan upgrades. Upgrade approvals add only the extra course allowance and credit the original affiliate.</p></div><div className={styles.welcomeIcon}><CreditCard size={27}/></div></section>
      <article className={styles.panel} style={{marginTop:18,overflowX:'auto'}}><div className={styles.panelHead}><div><span className={styles.eyebrow}>ALL REQUESTS</span><h3>{requests?.length ?? 0} payment requests</h3></div></div>
      {error ? <p style={{color:'#9b4b40'}}>Could not load requests: {error.message}</p> : (requests ?? []).length ? <div style={{display:'grid',gap:14,marginTop:18}}>{(requests ?? []).map((r) => {const plan=planMap.get(r.plan_id);const profile=r.user_id?userMap.get(r.user_id):null;return <section key={r.id} style={{border:'1px solid #e8ece6',borderRadius:12,padding:16,display:'grid',gap:10}}>
        <div style={{display:'flex',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}><div><b style={{color:'#26382c'}}>{r.customer_name}</b><p style={{margin:'4px 0',fontSize:11,color:'#718077'}}>{r.mobile_number} · {profile?.email ?? (r.user_id?'Account linked':'Waiting for account creation')}</p><span style={{display:'inline-block',marginTop:5,padding:'4px 8px',borderRadius:5,background:r.request_type==='upgrade'?'#edf2fb':'#eef4eb',color:r.request_type==='upgrade'?'#45618a':'#52734f',fontSize:9,fontWeight:900,letterSpacing:1}}>{r.request_type==='upgrade'?'PLAN UPGRADE':'NEW MEMBERSHIP'}</span></div><span style={{fontSize:11,fontWeight:800,color:r.status==='approved'?'#47734b':r.status==='rejected'?'#9b4b40':'#a07836'}}>{r.status.toUpperCase()}</span></div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))',gap:10,fontSize:11,color:'#718077'}}><div><b>{r.request_type==='upgrade'?'Upgrade / Amount':'Plan / Amount'}</b><p style={{margin:'4px 0',color:'#26382c'}}>{r.request_type==='upgrade'?<>{planMap.get(r.previous_plan_id ?? '')?.course_count??'—'} → {plan?.course_count??'—'} courses · ₹{Number(r.amount_inr).toLocaleString('en-IN')} difference</>:<>₹{Number(r.amount_inr).toLocaleString('en-IN')} · {plan?.course_count??'—'} courses</>}</p>{r.request_type==='upgrade'?<small style={{color:'#718077'}}>From ₹{Number(planMap.get(r.previous_plan_id ?? '')?.price_inr??0).toLocaleString('en-IN')} to ₹{Number(plan?.price_inr??0).toLocaleString('en-IN')}</small>:null}{r.request_type==='upgrade'?<><small style={{display:'block',color:'#52734f',marginTop:5}}>Affiliate share ({Number(plan?.affiliate_percent??70)}%): ₹{(Number(r.amount_inr)*Number(plan?.affiliate_percent??70)/100).toLocaleString('en-IN')}</small><small style={{display:'block',color:'#718077'}}>VIDYORA share ({Number(plan?.vidyora_percent??30)}%): ₹{(Number(r.amount_inr)*Number(plan?.vidyora_percent??30)/100).toLocaleString('en-IN')}</small></>:null}</div><div><b>Transaction ID</b><p style={{margin:'4px 0',color:'#26382c',overflowWrap:'anywhere'}}>{r.transaction_id}</p></div><div><b>Affiliate code</b><p style={{margin:'4px 0',color:'#26382c'}}>{r.referral_code}</p></div><div><b>Submitted</b><p style={{margin:'4px 0',color:'#26382c'}}>{new Date(r.created_at).toLocaleString('en-IN')}</p></div></div>
        {r.admin_note && <p style={{fontSize:11,color:'#9b4b40',margin:0}}>Admin note: {r.admin_note}</p>}
        {r.status==='pending' && <div style={{display:'flex',gap:10,flexWrap:'wrap',alignItems:'end',borderTop:'1px solid #edf0eb',paddingTop:12}}>
          <ApprovalForm action={approvePlanPayment} requestId={r.id} customerName={r.customer_name}><button disabled={!r.user_id} type="submit" style={{border:0,borderRadius:7,padding:'10px 13px',background:r.user_id?'#e8f1e3':'#edf0eb',color:'#315d45',fontWeight:800,fontSize:11,cursor:r.user_id?'pointer':'not-allowed',display:'inline-flex',alignItems:'center',gap:6}}><CheckCircle2 size={14}/>Approve & activate</button></ApprovalForm>
          <form action={rejectPlanPayment} style={{display:'flex',gap:7,flex:1,minWidth:220}}><input type="hidden" name="request_id" value={r.id}/><input name="note" placeholder="Optional rejection reason" style={{flex:1,minWidth:120,border:'1px solid #e3e9e0',borderRadius:7,padding:'9px 10px',fontSize:11}}/><button type="submit" style={{border:0,borderRadius:7,padding:'10px 13px',background:'#f7efeb',color:'#925747',fontWeight:800,fontSize:11,display:'inline-flex',alignItems:'center',gap:6}}><XCircle size={14}/>Reject</button></form>
          {!r.user_id && <small style={{width:'100%',color:'#a07836'}}>Approval is disabled until the customer creates or signs in to their account.</small>}
        </div>}
      </section>;})}</div> : <p style={{padding:30,textAlign:'center',color:'#87948a',fontSize:12}}>No payment requests have been submitted yet.</p>}</article>
      </div>
    </section>
  </main>;
}
