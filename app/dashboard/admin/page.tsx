import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Activity, ArrowUpRight, BadgeIndianRupee, BookOpen, ChartNoAxesCombined, CheckCircle2, Clock3, CreditCard, FileCheck2, GraduationCap, LayoutDashboard, Link2, Settings2, ShieldCheck, ShoppingBag, Users, Wallet } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import styles from './admin.module.css';

export const metadata = { title: 'Admin Control Centre | VIDYORA' };
const money = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth?next=/dashboard/admin');
  const [{ data: roles }, { data: profile }] = await Promise.all([
    supabase.from('user_roles').select('role').eq('user_id', user.id),
    supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle(),
  ]);
  if (!(roles ?? []).some((r) => r.role.toLowerCase() === 'admin')) redirect('/dashboard');

  const [
    { count: users }, { count: courses }, { count: orders }, { count: pendingPayments },
    { count: pendingPayouts }, { count: affiliates }, { count: clicks }, { count: reviewCourses },
    { data: commissions }, { data: payments }, { data: payouts },
  ] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
    supabase.from('courses').select('*', { count: 'exact', head: true }),
    supabase.from('orders').select('*', { count: 'exact', head: true }),
    supabase.from('plan_payment_requests').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('payout_requests').select('*', { count: 'exact', head: true }).in('status', ['requested', 'under_review', 'approved']),
    supabase.from('affiliate_profiles').select('*', { count: 'exact', head: true }),
    supabase.from('referral_clicks').select('*', { count: 'exact', head: true }),
    supabase.from('courses').select('*', { count: 'exact', head: true }).eq('is_approved', false),
    supabase.from('commissions').select('amount_inr,status').limit(1000),
    supabase.from('plan_payment_requests').select('id,customer_name,amount_inr,status,transaction_id,created_at').order('created_at', { ascending: false }).limit(6),
    supabase.from('payout_requests').select('id,user_id,amount_inr,status,payout_method,created_at').order('created_at', { ascending: false }).limit(5),
  ]);
  const rows = commissions ?? [];
  const approved = rows.filter((r) => ['approved','paid'].includes(r.status.toLowerCase())).reduce((s,r) => s + Number(r.amount_inr || 0), 0);
  const pending = rows.filter((r) => r.status.toLowerCase() === 'pending').reduce((s,r) => s + Number(r.amount_inr || 0), 0);
  const name = profile?.full_name?.trim().split(/\s+/)[0] || 'Admin';

  const groups = [
    { title: 'WORKSPACE', links: [
      ['Overview','/dashboard/admin',LayoutDashboard], ['Users','/dashboard/users',Users],
      ['Courses & PDF','/dashboard/courses',BookOpen], ['Orders','/dashboard/orders',ShoppingBag],
    ]},
    { title: 'REVENUE & AFFILIATES', links: [
      ['Payment approvals','/dashboard/payment-requests',CreditCard], ['Affiliate workspace','/dashboard/affiliate-dashboard',Link2],
      ['Commissions','/dashboard/commissions',BadgeIndianRupee], ['Withdrawals','/dashboard/withdrawals',Wallet],
      ['Payout records','/dashboard/payouts',Activity],
    ]},
    { title: 'CONFIGURATION', links: [
      ['Payment settings','/dashboard/payment-settings',Settings2], ['Plans & pricing','/dashboard/my-plan',GraduationCap],
    ]},
  ] as const;
  const cards = [
    ['Registered users',users ?? 0,'Accounts on VIDYORA',Users],
    ['Courses',courses ?? 0,'Course catalogue',BookOpen],
    ['Orders',orders ?? 0,'Recorded orders',ShoppingBag],
    ['Payment approvals',pendingPayments ?? 0,'Awaiting verification',CreditCard],
    ['Withdrawal queue',pendingPayouts ?? 0,'Requests needing action',Wallet],
    ['Affiliate profiles',affiliates ?? 0,'Affiliate accounts',Link2],
    ['Referral visits',clicks ?? 0,'Tracked link visits',Activity],
    ['Courses to review',reviewCourses ?? 0,'Awaiting moderation',FileCheck2],
  ] as const;

  return <main className={styles.shell}>
    <aside className={styles.sidebar}>
      <Link href="/" className={styles.brand}><b>V</b><span>VIDYORA<small>ADMIN CONSOLE</small></span></Link>
      <div className={styles.identity}><i>{name.slice(0,1).toUpperCase()}</i><span><b>{profile?.full_name || 'Administrator'}</b><small><ShieldCheck size={12}/> Super admin</small></span></div>
      {groups.map((group) => <section className={styles.group} key={group.title}><label>{group.title}</label><nav>{group.links.map(([label,href,Icon]) => <Link key={href} href={href} className={href === '/dashboard/admin' ? styles.active : styles.nav}><Icon size={17}/>{label}{href === '/dashboard/payment-requests' && (pendingPayments ?? 0) > 0 ? <em>{pendingPayments}</em> : null}{href === '/dashboard/withdrawals' && (pendingPayouts ?? 0) > 0 ? <em>{pendingPayouts}</em> : null}</Link>)}</nav></section>)}
      <div className={styles.sideFoot}><span>● Secure administrator session</span><Link href="/dashboard">Open user dashboard <ArrowUpRight size={13}/></Link></div>
    </aside>
    <section className={styles.main}>
      <header className={styles.topbar}><div><small>VIDYORA / ADMINISTRATION</small><h1>Control centre</h1></div><Link href="/" className={styles.site}>View website <ArrowUpRight size={15}/></Link></header>
      <div className={styles.content}>
        <section className={styles.hero}><div><small><ShieldCheck size={13}/> ADMINISTRATOR WORKSPACE</small><h2>Good day, {name}.</h2><p>Manage users, learning content, payments, affiliates and platform operations in one place.</p></div><ChartNoAxesCombined size={38}/></section>
        <div className={styles.heading}><div><small>PLATFORM SNAPSHOT</small><h2>Overview</h2></div><span><i/> Connected to Supabase</span></div>
        <div className={styles.cards}>{cards.map(([label,value,note,Icon]) => <article className={styles.card} key={label}><div><span>{label}</span><i><Icon size={18}/></i></div><b>{Number(value).toLocaleString('en-IN')}</b><small>{note}</small></article>)}</div>
        <div className={styles.moneyCards}>
          <article><small>Approved / paid commissions</small><b>{money(approved)}</b><span>Commission records loaded: {rows.length}</span></article>
          <article><small>Pending commissions</small><b>{money(pending)}</b><span>Awaiting approval or settlement</span></article>
        </div>
        <div className={styles.columns}>
          <article className={styles.panel}><header><div><small>NEEDS ATTENTION</small><h3>Operations queue</h3></div><Activity size={18}/></header>
            <Link href="/dashboard/payment-requests"><CreditCard/><span><b>Manual payment approvals</b><small>Verify transaction IDs and activate plans</small></span><strong>{pendingPayments ?? 0}</strong><ArrowUpRight/></Link>
            <Link href="/dashboard/withdrawals"><Wallet/><span><b>Affiliate withdrawals</b><small>Review payout details and mark paid</small></span><strong>{pendingPayouts ?? 0}</strong><ArrowUpRight/></Link>
            <Link href="/dashboard/courses"><BookOpen/><span><b>Course moderation</b><small>Review submissions and course PDFs</small></span><strong>{reviewCourses ?? 0}</strong><ArrowUpRight/></Link>
          </article>
          <article className={styles.panel}><header><div><small>RECENT ACTIVITY</small><h3>Latest payment requests</h3></div><Link href="/dashboard/payment-requests">View all ↗</Link></header>
            {(payments ?? []).length ? (payments ?? []).map((p) => <div className={styles.activity} key={p.id}><span><b>{p.customer_name}</b><small>{p.transaction_id} · {new Date(p.created_at).toLocaleDateString('en-IN')}</small></span><span><b>{money(Number(p.amount_inr))}</b><small data-status={p.status}>{p.status}</small></span></div>) : <div className={styles.empty}><CheckCircle2/><p>No payment requests yet.</p></div>}
          </article>
        </div>
        <article className={styles.panel + ' ' + styles.payoutPanel}><header><div><small>PAYOUT MONITOR</small><h3>Recent withdrawals</h3></div><Link href="/dashboard/withdrawals">Manage withdrawals ↗</Link></header>
          {(payouts ?? []).length ? <div className={styles.tableWrap}><table><thead><tr><th>Request</th><th>User ID</th><th>Method</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead><tbody>{(payouts ?? []).map((p) => <tr key={p.id}><td>{p.id.slice(0,8)}…</td><td>{p.user_id.slice(0,8)}…</td><td>{p.payout_method.replace('_',' ')}</td><td>{money(Number(p.amount_inr))}</td><td><span data-status={p.status}>{p.status}</span></td><td>{new Date(p.created_at).toLocaleDateString('en-IN')}</td></tr>)}</tbody></table></div> : <div className={styles.empty}><Wallet/><p>No withdrawal requests yet.</p></div>}
        </article>
        <footer>VIDYORA ADMIN CONSOLE <span>Administrator access only · Live database figures</span></footer>
      </div>
    </section>
  </main>;
}
