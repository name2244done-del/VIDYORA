import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, CheckCircle2, ShieldCheck, Wallet, XCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { markPayoutPaid, rejectPayout } from '../actions';
import styles from '../dashboard.module.css';

export const metadata = { title: 'Withdrawal Requests | VIDYORA Admin' };

export default async function WithdrawalsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth?next=/dashboard/withdrawals');
  const { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', user.id);
  if (!(roles ?? []).some((row) => row.role === 'admin')) redirect('/dashboard');

  const { data: payouts, error } = await supabase.from('payout_requests')
    .select('id,user_id,amount_inr,payout_method,status,upi_id,account_holder_name,bank_account_number,ifsc_code,payment_reference,paid_at,note,created_at')
    .order('created_at', { ascending: false }).limit(150);
  const ids = [...new Set((payouts ?? []).map((p) => p.user_id))];
  const { data: profiles } = ids.length ? await supabase.from('profiles').select('id,full_name,email').in('id', ids) : {data:[] as {id:string;full_name:string|null;email:string|null}[]};
  const userMap = new Map((profiles ?? []).map((p) => [p.id,p]));

  return <main className={styles.page}>
    <aside className={styles.sidebar}><Link href="/" className={styles.brand}><span>V</span> VIDYORA<span className={styles.dot}>.</span></Link><div className={styles.sideLabel}>ADMINISTRATION</div><nav className={styles.nav}><Link href="/dashboard" className={styles.navLink}><ArrowLeft size={18}/>Overview</Link><Link href="/dashboard/payment-requests" className={styles.navLink}>Payment requests</Link><Link href="/dashboard/withdrawals" className={styles.activeNav}><Wallet size={18}/>Withdrawals</Link><Link href="/dashboard/payment-settings" className={styles.navLink}>Payment settings</Link><Link href="/dashboard/users" className={styles.navLink}>Users</Link></nav></aside>
    <section className={styles.main}><header className={styles.topbar}><div><span className={styles.breadcrumb}>VIDYORA / ADMIN</span><h1>Withdrawal requests</h1></div><span className={styles.rolePill}><ShieldCheck size={15}/>Administrator</span></header>
      <div className={styles.content}><section className={styles.welcome}><div><span className={styles.eyebrow}>MANUAL PAYOUT PROCESSING</span><h2>Review and pay withdrawals.</h2><p>Make the UPI or bank transfer yourself, then record the payment reference to complete the request.</p></div><div className={styles.welcomeIcon}><Wallet size={27}/></div></section>
      <article className={styles.panel} style={{marginTop:18,overflowX:'auto'}}><div className={styles.panelHead}><div><span className={styles.eyebrow}>WITHDRAWAL HISTORY</span><h3>{payouts?.length ?? 0} requests</h3></div></div>
      {error ? <p style={{color:'#9b4b40'}}>Could not load withdrawals: {error.message}</p> : (payouts ?? []).length ? <div style={{display:'grid',gap:14,marginTop:18}}>{(payouts ?? []).map((p)=>{const profile=userMap.get(p.user_id);return <section key={p.id} style={{border:'1px solid #e8ece6',borderRadius:12,padding:16,display:'grid',gap:10}}>
        <div style={{display:'flex',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}><div><b>{profile?.full_name || 'VIDYORA member'}</b><p style={{margin:'4px 0',fontSize:11,color:'#718077'}}>{profile?.email || p.user_id}</p></div><span style={{fontSize:11,fontWeight:800,color:p.status==='paid'?'#47734b':p.status==='rejected'?'#9b4b40':'#a07836'}}>{p.status.toUpperCase()}</span></div>
        <div style={{font:'800 25px Manrope',color:'#26382c'}}>₹{Number(p.amount_inr).toLocaleString('en-IN')}</div>
        <div style={{background:'#f7f8f3',padding:13,borderRadius:9,fontSize:12,color:'#52685a',lineHeight:1.8}}>
          <b>Payment method: {p.payout_method==='upi'?'UPI':'Bank transfer'}</b><br/>
          {p.payout_method==='upi' ? <>UPI ID: <b>{p.upi_id}</b></> : <>Account holder: <b>{p.account_holder_name}</b><br/>Account number: <b>{p.bank_account_number}</b><br/>IFSC: <b>{p.ifsc_code}</b></>}
          {p.payment_reference && <><br/>UTR / reference: <b>{p.payment_reference}</b></>}
          {p.paid_at && <><br/>Paid at: {new Date(p.paid_at).toLocaleString('en-IN')}</>}
        </div>
        {p.status==='requested' || p.status==='under_review' || p.status==='approved' ? <div style={{display:'flex',gap:10,flexWrap:'wrap',alignItems:'end',borderTop:'1px solid #edf0eb',paddingTop:12}}>
          <form action={markPayoutPaid} style={{display:'flex',gap:7,flex:1,minWidth:250}}><input type="hidden" name="request_id" value={p.id}/><input name="payment_reference" required minLength={4} placeholder="Enter UTR / payment reference" style={{flex:1,minWidth:130,border:'1px solid #e3e9e0',borderRadius:7,padding:'9px 10px',fontSize:11}}/><button type="submit" style={{border:0,borderRadius:7,padding:'10px 13px',background:'#e8f1e3',color:'#315d45',fontWeight:800,fontSize:11,display:'inline-flex',alignItems:'center',gap:6}}><CheckCircle2 size={14}/>Mark paid</button></form>
          <form action={rejectPayout} style={{display:'flex',gap:7}}><input type="hidden" name="request_id" value={p.id}/><input name="note" placeholder="Reason (optional)" style={{width:145,border:'1px solid #e3e9e0',borderRadius:7,padding:'9px 10px',fontSize:11}}/><button type="submit" style={{border:0,borderRadius:7,padding:'10px 13px',background:'#f7efeb',color:'#925747',fontWeight:800,fontSize:11}}><XCircle size={14}/>Reject</button></form>
        </div>:null}
      </section>;})}</div> : <p style={{padding:30,textAlign:'center',color:'#87948a',fontSize:12}}>No withdrawal requests yet.</p>}</article>
      </div>
    </section>
  </main>;
}
