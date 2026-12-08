import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, CheckCircle2, GraduationCap, Plus, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { createMembershipPlan, updateMembershipPlan } from '../actions';
import styles from './plans.module.css';

export const metadata = { title: 'Membership Plans | VIDYORA Admin' };
type Plan = { id: string; price_inr: number; course_count: number; vidyora_percent: number; affiliate_percent: number; vidyora_amount_inr: number | null; affiliate_amount_inr: number | null; active: boolean; created_at: string };
const money = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n);

export default async function MembershipPlansPage({ searchParams }: { searchParams: Promise<{ created?: string; updated?: string; error?: string }> }) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth?next=/dashboard/membership-plans');
  const { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', user.id);
  if (!(roles ?? []).some((r) => r.role.toLowerCase() === 'admin')) redirect('/dashboard');
  const { data, error } = await supabase.from('premium_packages').select('id,price_inr,course_count,vidyora_percent,affiliate_percent,vidyora_amount_inr,affiliate_amount_inr,active,created_at').order('price_inr');
  const plans = (data ?? []) as Plan[];
  const activeCount = plans.filter(p => p.active).length;

  return <main className={styles.shell}>
    <header className={styles.header}>
      <Link href="/dashboard/admin" className={styles.back}><ArrowLeft size={16}/> Admin Control Centre</Link>
      <span className={styles.secure}><ShieldCheck size={15}/> Administrator</span>
    </header>
    <section className={styles.content}>
      <div className={styles.hero}><div><small>VIDYORA / CONFIGURATION</small><h1>Membership plans</h1><p>Create and manage the plans shown to visitors through affiliate links.</p></div><GraduationCap size={38}/></div>
      {params.created ? <div className={styles.notice}><CheckCircle2 size={16}/> Membership plan created.</div> : null}
      {params.updated ? <div className={styles.notice}><CheckCircle2 size={16}/> Membership plan updated.</div> : null}
      {params.error === 'duplicate-price' ? <div className={styles.empty} role="alert">A membership plan with this price already exists. Each plan must have a unique price. Please use a different amount.</div> : null}
      <div className={styles.stats}><article><span>Total plans</span><b>{plans.length}</b></article><article><span>Available on website</span><b>{activeCount}</b></article><article><span>Inactive</span><b>{plans.length-activeCount}</b></article></div>
      <section className={styles.panel}>
        <div className={styles.panelHead}><div><small>NEW MEMBERSHIP</small><h2><Plus size={18}/> Add a plan</h2><p>Commission split is calculated automatically. The affiliate receives 70%; VIDYORA retains 30%.</p></div></div>
        <form action={createMembershipPlan} className={styles.createGrid}>
          <label>Plan price (₹)<input name="price_inr" type="number" min="1" max="1000000" step="1" placeholder="e.g. 2500" required/></label>
          <label>Included courses<input name="course_count" type="number" min="1" max="500" step="1" placeholder="e.g. 6" required/></label>
          <label>Affiliate commission (%)<input name="affiliate_percent" type="number" min="0" max="100" step="0.01" defaultValue="70" required/></label>
          <label className={styles.check}><input type="checkbox" name="active" defaultChecked/> Publish on website immediately</label>
          <button type="submit">Create membership plan <Plus size={16}/></button>
        </form>
      </section>
      <div className={styles.listHead}><div><small>LIVE CATALOGUE</small><h2>Existing plans</h2></div><span>{activeCount} active</span></div>
      {error ? <div className={styles.empty}>Plans could not be loaded. Please refresh and try again.</div> : plans.length ? <div className={styles.planList}>{plans.map(plan=><article className={styles.plan} key={plan.id}>
        <div className={styles.planTop}><div><span className={styles.planTag}>MEMBERSHIP PLAN</span><h3>{money(Number(plan.price_inr))}</h3><p>{plan.course_count} course{plan.course_count===1?'':'s'} included</p></div><b className={plan.active?styles.active:styles.inactive}>{plan.active?'ACTIVE':'INACTIVE'}</b></div>
        <div className={styles.split}><div><span>Affiliate ({Number(plan.affiliate_percent)}%)</span><b>{money(Number(plan.affiliate_amount_inr ?? Number(plan.price_inr)*Number(plan.affiliate_percent)/100))}</b></div><div><span>VIDYORA ({Number(plan.vidyora_percent)}%)</span><b>{money(Number(plan.vidyora_amount_inr ?? Number(plan.price_inr)*Number(plan.vidyora_percent)/100))}</b></div></div>
        <form action={updateMembershipPlan} className={styles.editGrid}>
          <input type="hidden" name="plan_id" value={plan.id}/>
          <label>Price (₹)<input name="price_inr" type="number" min="1" max="1000000" step="1" defaultValue={Number(plan.price_inr)} required/></label>
          <label>Courses<input name="course_count" type="number" min="1" max="500" step="1" defaultValue={plan.course_count} required/></label>
          <label>Affiliate commission (%)<input name="affiliate_percent" type="number" min="0" max="100" step="0.01" defaultValue={Number(plan.affiliate_percent)} required/></label>
          <label className={styles.check}><input type="checkbox" name="active" defaultChecked={plan.active}/> Visible on website</label>
          <button type="submit">Save changes</button>
        </form>
      </article>)}</div> : <div className={styles.empty}>No membership plans found yet. Use the form above to create the first plan.</div>}
      <p className={styles.footnote}>Plans already used by payment requests are not permanently deleted. Turn off “Visible on website” to stop new customers selecting a plan while preserving existing payment history.</p>
    </section>
  </main>;
}
