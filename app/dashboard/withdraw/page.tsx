import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, Wallet } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { requestAffiliatePayout } from '../actions';
import styles from '../dashboard.module.css';

export const metadata={title:'Withdraw Commission | VIDYORA'};
export default async function WithdrawPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect('/auth?next=/dashboard/withdraw');
 const {data:affiliate}=await supabase.from('affiliate_profiles').select('status').eq('user_id',user.id).maybeSingle();
 if(!affiliate||affiliate.status!=='approved')redirect('/dashboard/affiliate-dashboard');
 const [{data:commissions},{data:payouts}]=await Promise.all([
  supabase.from('commissions').select('amount_inr,status').eq('payee_id',user.id),
  supabase.from('payout_requests').select('amount_inr,status').eq('user_id',user.id),
 ]);
 const earned=(commissions??[]).filter(c=>['approved','paid'].includes(c.status)).reduce((s,c)=>s+Number(c.amount_inr),0);
 const reserved=(payouts??[]).filter(p=>['requested','under_review','approved','paid'].includes(p.status)).reduce((s,p)=>s+Number(p.amount_inr),0);
 const available=Math.max(0,earned-reserved);
 return <main className={styles.page}><aside className={styles.sidebar}><Link href="/" className={styles.brand}><span>V</span> VIDYORA<span className={styles.dot}>.</span></Link><div className={styles.sideLabel}>WORKSPACE</div><nav className={styles.nav}><Link href="/dashboard/my-courses" className={styles.navLink}>My Courses</Link><Link href="/dashboard/affiliate-dashboard" className={styles.navLink}>Affiliate Dashboard</Link><Link href="/dashboard/profile" className={styles.navLink}>My Profile</Link><Link href="/dashboard/affiliate-link" className={styles.navLink}>Affiliate Link</Link><Link href="/dashboard/my-plan" className={styles.navLink}>My Plan</Link><Link href="/dashboard/wallet-transaction" className={styles.navLink}>Wallet Transaction</Link></nav></aside><section className={styles.main}><header className={styles.topbar}><div><span className={styles.breadcrumb}>VIDYORA / WALLET</span><h1>Withdraw commission</h1></div><Link href="/dashboard/wallet-transaction" className={styles.visitLink}><ArrowLeft size={15}/> Wallet history</Link></header><div className={styles.content}><section className={styles.welcome}><div><span className={styles.eyebrow}>MANUAL WITHDRAWAL</span><h2>Request your commission payout.</h2><p>Enter any amount up to your available balance. The admin will transfer it and mark the request as paid.</p></div><div className={styles.welcomeIcon}><Wallet size={27}/></div></section>
 <div className={styles.metrics} style={{marginTop:18}}><article className={styles.metric}><div className={styles.metricTop}><span>Available balance</span></div><strong>₹{available.toLocaleString('en-IN',{maximumFractionDigits:2})}</strong><small>No minimum withdrawal amount</small></article></div>
 <article className={styles.panel} style={{marginTop:18,maxWidth:760}}><form action={requestAffiliatePayout} style={{display:'grid',gap:14}}>
  <label style={label}>Withdrawal amount (₹)<input name="amount" type="number" required min="0.01" max={available.toFixed(2)} step="0.01" placeholder="Enter amount" style={field}/></label>
  <label style={label}>Payment method<select name="payout_method" required style={field}><option value="upi">UPI</option><option value="bank_transfer">Bank transfer</option></select></label>
  <label style={label}>UPI ID (fill this for UPI)<input name="upi_id" placeholder="yourname@bank" style={field}/></label>
  <div style={{borderTop:'1px solid #edf0eb',paddingTop:14}}><b style={{fontSize:12,color:'#52685a'}}>Bank transfer details (fill these for bank transfer)</b></div>
  <label style={label}>Account holder name<input name="account_holder_name" autoComplete="name" style={field}/></label>
  <label style={label}>Bank account number<input name="bank_account_number" inputMode="numeric" autoComplete="off" style={field}/></label>
  <label style={label}>IFSC code<input name="ifsc_code" autoCapitalize="characters" style={field}/></label>
  <button type="submit" className="btn" style={{justifySelf:'start'}} disabled={available<=0}>Submit withdrawal request</button>
 </form><p style={{fontSize:11,color:'#87948a',lineHeight:1.7,marginTop:16}}>Your payment details are visible only to you and authorized VIDYORA administrators. The amount is reserved while your request is pending and returned to your available balance if rejected.</p></article>
 </div></section></main>;
}
const label={display:'grid',gap:7,fontSize:12,fontWeight:700,color:'#52685a'} as const;
const field={width:'100%',padding:'12px 13px',border:'1px solid #dce4da',borderRadius:8,color:'#17241d',background:'#fff',fontSize:13} as const;
