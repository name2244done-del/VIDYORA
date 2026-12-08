import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, CreditCard, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { updatePaymentSettings } from '../actions';
import styles from '../dashboard.module.css';

export const metadata = { title: 'Payment Settings | VIDYORA Admin' };

export default async function PaymentSettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth?next=/dashboard/payment-settings');
  const { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', user.id);
  if (!(roles ?? []).some((row) => row.role === 'admin')) redirect('/dashboard');
  const { data: settings } = await supabase.from('platform_payment_settings').select('payee_name,upi_id,qr_image_url,updated_at').eq('singleton', true).maybeSingle();

  return <main className={styles.page}>
    <aside className={styles.sidebar}><Link href="/" className={styles.brand}><span>V</span> VIDYORA<span className={styles.dot}>.</span></Link><div className={styles.sideLabel}>ADMINISTRATION</div><nav className={styles.nav}><Link href="/dashboard" className={styles.navLink}><ArrowLeft size={18}/>Overview</Link><Link href="/dashboard/payment-requests" className={styles.navLink}>Payment requests</Link><Link href="/dashboard/withdrawals" className={styles.navLink}>Withdrawals</Link><Link href="/dashboard/payment-settings" className={styles.activeNav}><CreditCard size={18}/>Payment settings</Link></nav></aside>
    <section className={styles.main}><header className={styles.topbar}><div><span className={styles.breadcrumb}>VIDYORA / ADMIN</span><h1>Payment settings</h1></div><span className={styles.rolePill}><ShieldCheck size={15}/>Administrator</span></header>
      <div className={styles.content}><section className={styles.welcome}><div><span className={styles.eyebrow}>CUSTOMER PAYMENT INSTRUCTIONS</span><h2>Set your receiving details.</h2><p>These details are displayed on the checkout page so customers know where to send their plan payment.</p></div><div className={styles.welcomeIcon}><CreditCard size={27}/></div></section>
      <article className={styles.panel} style={{marginTop:18,maxWidth:720}}><form action={updatePaymentSettings} style={{display:'grid',gap:16}}>
        <label style={label}>Payee / account name<input name="payee_name" defaultValue={settings?.payee_name ?? ''} maxLength={100} style={field}/></label>
        <label style={label}>VIDYORA receiving UPI ID<input name="upi_id" defaultValue={settings?.upi_id ?? ''} placeholder="yourname@bank" maxLength={120} style={field}/></label>
        <label style={label}>Payment QR image URL (optional)<input name="qr_image_url" type="url" defaultValue={settings?.qr_image_url ?? ''} placeholder="https://..." style={field}/></label>
        <button type="submit" className="btn" style={{justifySelf:'start'}}>Save payment instructions</button>
      </form><p style={{fontSize:11,color:'#87948a',lineHeight:1.7,marginTop:18}}>Checkout will remain unavailable until a valid UPI ID is configured. Use an HTTPS image URL if you add a QR code.</p></article>
      </div>
    </section>
  </main>;
}

const label={display:'grid',gap:7,fontSize:12,fontWeight:700,color:'#52685a'} as const;
const field={width:'100%',padding:'12px 13px',border:'1px solid #dce4da',borderRadius:8,color:'#17241d',background:'#fff',fontSize:13} as const;
