import Link from 'next/link';
import type { CSSProperties } from 'react';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, CircleUserRound, FileText, BookOpen, LayoutDashboard, Link as LinkIcon, CreditCard, Wallet, Receipt } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import type { Tables } from '@/types/database.types';
import styles from '../dashboard.module.css';
import { updateProfile } from '../actions';

type Row = Record<string, string | number | boolean | null>;

const config: Record<string, { title: string; description: string; role: string[]; columns: string[] }> = {
  learning: { title: 'My learning', description: 'Your course enrolments and learning activity.', role: ['student'], columns: ['course_id', 'enrolled_at', 'order_id'] },
  'affiliate-dashboard': { title: 'Affiliate Dashboard', description: 'Your referral activity, commission status and affiliate account overview.', role: ['student', 'course_owner', 'affiliate', 'admin'], columns: ['activity', 'amount_inr', 'status', 'created_at'] },
  'affiliate-link': { title: 'Affiliate Link', description: 'Your active referral links. Link creation is available to approved affiliates.', role: ['student', 'course_owner', 'affiliate', 'admin'], columns: ['code', 'course_id', 'active', 'created_at'] },
  'my-plan': { title: 'My Plan', description: 'VIDYORA learning packages and plan information.', role: ['student', 'course_owner', 'affiliate', 'admin'], columns: ['price_inr', 'course_count', 'affiliate_percent', 'vidyora_percent'] },
  'wallet-transaction': { title: 'Wallet Transaction', description: 'Commission credits and payout activity connected to your account.', role: ['student', 'course_owner', 'affiliate', 'admin'], columns: ['activity', 'amount_inr', 'status', 'created_at'] },
  referrals: { title: 'Referral activity', description: 'Your referral links and tracked visits.', role: ['affiliate'], columns: ['code', 'course_id', 'active', 'created_at'] },
  commissions: { title: 'Commissions', description: 'Commission records connected to your account.', role: ['affiliate'], columns: ['amount_inr', 'commission_type', 'status', 'created_at'] },
  wallet: { title: 'Wallet & payouts', description: 'Your payout requests and their current status.', role: ['affiliate'], columns: ['amount_inr', 'payout_method', 'status', 'created_at'] },
  'my-courses': { title: 'My courses', description: 'Courses you own and their publishing status.', role: ['student', 'course_owner', 'affiliate', 'admin'], columns: ['course_id', 'enrolled_at', 'order_id'] },
  users: { title: 'Users', description: 'VIDYORA account directory.', role: ['admin'], columns: ['full_name', 'email', 'created_at'] },
  orders: { title: 'Orders', description: 'Order records across the platform.', role: ['admin'], columns: ['id', 'amount_inr', 'currency', 'status', 'created_at'] },
  payouts: { title: 'Payout requests', description: 'Payout requests requiring platform review.', role: ['admin'], columns: ['user_id', 'amount_inr', 'payout_method', 'status', 'created_at'] },
  profile: { title: 'Your profile', description: 'Basic profile information associated with your account.', role: ['student', 'course_owner', 'affiliate', 'admin'], columns: ['full_name', 'email', 'bio', 'website'] },
  settings: { title: 'Account settings', description: 'Your sign-in identity and account preferences.', role: ['student', 'course_owner', 'affiliate', 'admin'], columns: ['email', 'created_at'] },
};

function display(value: unknown) {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Active' : 'Inactive';
  if (typeof value === 'number' && Number.isFinite(value)) return value.toLocaleString('en-IN');
  const text = String(value);
  if (/^\d{4}-\d\d-\d\dT/.test(text)) return new Date(text).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  return text.length > 42 ? text.slice(0, 39) + '…' : text;
}

export default async function DashboardSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const page = config[section];
  if (!page) notFound();

  const supabase = await createClient();
  const { data: jwt, error: claimsError } = await supabase.auth.getClaims();
  const claims = jwt?.claims;
  const userId = claims?.sub;
  const userEmail = typeof claims?.email === 'string' ? claims.email : null;
  if (claimsError || !userId) redirect('/auth?next=/dashboard/' + section);

  const [{ data: roles }, { data: profile }] = await Promise.all([
    supabase.from('user_roles').select('role').eq('user_id', userId),
    supabase.from('profiles').select('full_name,email,bio,website,created_at').eq('id', userId).maybeSingle(),
  ]);
  const roleRecords = (roles ?? []) as unknown as Pick<Tables<'user_roles'>, 'role'>[];
  const profileRecord = profile as unknown as Pick<Tables<'profiles'>, 'full_name' | 'email' | 'bio' | 'website' | 'created_at'> | null;
  const names = roleRecords.map((item) => item.role.toLowerCase());
  const role = names.includes('admin') ? 'admin' : names.includes('affiliate') ? 'affiliate' : names.includes('course_owner') || names.includes('instructor') ? 'course_owner' : 'student';
  if (!page.role.includes(role)) notFound();

  let records: Row[] = [];
  let columns = page.columns;
  if (section === 'learning') {
    const { data } = await supabase.from('enrollments').select('course_id,enrolled_at,order_id').eq('user_id', userId).order('enrolled_at', { ascending: false });
    records = (data ?? []) as Row[];
  } else if (section === 'affiliate-dashboard') {
    const [{ count: clicks }, { data: commissions }] = await Promise.all([
      supabase.from('referral_clicks').select('*', { count: 'exact', head: true }).eq('affiliate_id', userId),
      supabase.from('commissions').select('amount_inr,status,created_at').eq('payee_id', userId).order('created_at', { ascending: false }).limit(50),
    ]);
    const commissionRows = (commissions ?? []) as unknown as Pick<Tables<'commissions'>, 'amount_inr' | 'status' | 'created_at'>[];
    records = [
      { activity: 'Referral clicks', amount_inr: clicks ?? 0, status: 'Tracked', created_at: null },
      ...commissionRows.map((item) => ({ activity: 'Commission', amount_inr: item.amount_inr, status: item.status, created_at: item.created_at })),
    ] as Row[];
  } else if (section === 'affiliate-link') {
    const { data } = await supabase.from('affiliate_links').select('code,course_id,active,created_at').eq('affiliate_id', userId).order('created_at', { ascending: false });
    records = (data ?? []) as Row[];
  } else if (section === 'my-plan') {
    const { data } = await supabase.from('premium_packages').select('price_inr,course_count,affiliate_percent,vidyora_percent').eq('active', true).order('price_inr');
    records = (data ?? []) as Row[];
  } else if (section === 'wallet-transaction') {
    const [{ data: commissions }, { data: payouts }] = await Promise.all([
      supabase.from('commissions').select('amount_inr,status,created_at').eq('payee_id', userId).order('created_at', { ascending: false }).limit(100),
      supabase.from('payout_requests').select('amount_inr,status,created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(100),
    ]);
    const commissionRows = (commissions ?? []) as unknown as Pick<Tables<'commissions'>, 'amount_inr' | 'status' | 'created_at'>[];
    const payoutRows = (payouts ?? []) as unknown as Pick<Tables<'payout_requests'>, 'amount_inr' | 'status' | 'created_at'>[];
    records = [
      ...commissionRows.map((item) => ({ activity: 'Commission', ...item })),
      ...payoutRows.map((item) => ({ activity: 'Payout request', ...item })),
    ].sort((a, b) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? ''))) as Row[];
  } else if (section === 'referrals') {
    const { data } = await supabase.from('affiliate_links').select('code,course_id,active,created_at').eq('affiliate_id', userId).order('created_at', { ascending: false });
    records = (data ?? []) as Row[];
  } else if (section === 'commissions') {
    const { data } = await supabase.from('commissions').select('amount_inr,commission_type,status,created_at').eq('payee_id', userId).order('created_at', { ascending: false });
    records = (data ?? []) as Row[];
  } else if (section === 'wallet') {
    const { data } = await supabase.from('payout_requests').select('amount_inr,payout_method,status,created_at').eq('user_id', userId).order('created_at', { ascending: false });
    records = (data ?? []) as Row[];
  } else if (section === 'my-courses') {
    if (role === 'course_owner' || role === 'admin') {
      const { data } = await supabase.from('courses').select('title,status,price_inr,created_at').eq('instructor_id', userId).order('created_at', { ascending: false });
      records = (data ?? []) as Row[];
      columns = ['title', 'status', 'price_inr', 'created_at'];
    } else {
      const { data } = await supabase.from('enrollments').select('course_id,enrolled_at,order_id').eq('user_id', userId).order('enrolled_at', { ascending: false });
      records = (data ?? []) as Row[];
      columns = ['course_id', 'enrolled_at', 'order_id'];
    }
  } else if (section === 'users') {
    const { data } = await supabase.from('profiles').select('full_name,email,created_at').order('created_at', { ascending: false }).limit(100);
    records = (data ?? []) as Row[];
  } else if (section === 'orders') {
    const { data } = await supabase.from('orders').select('id,amount_inr,currency,status,created_at').order('created_at', { ascending: false }).limit(100);
    records = (data ?? []) as Row[];
  } else if (section === 'payouts') {
    const { data } = await supabase.from('payout_requests').select('user_id,amount_inr,payout_method,status,created_at').order('created_at', { ascending: false }).limit(100);
    records = (data ?? []) as Row[];
  } else if (section === 'profile') {
    records = profileRecord ? [profileRecord as Row] : [];
  } else if (section === 'settings') {
    records = [{ email: userEmail ?? null, created_at: profileRecord?.created_at ?? null }];
  }

  return (
    <main className={styles.page}>
      <aside className={styles.sidebar}>
        <Link href="/" className={styles.brand}><span>V</span> VIDYORA<span className={styles.dot}>.</span></Link>
        <div className={styles.sideLabel}>WORKSPACE</div>
        <nav className={styles.nav}>
          {[
            { href: '/dashboard/my-courses', label: 'My Courses', icon: BookOpen, key: 'my-courses' },
            { href: '/dashboard/affiliate-dashboard', label: 'Affiliate Dashboard', icon: LayoutDashboard, key: 'affiliate-dashboard' },
            { href: '/dashboard/profile', label: 'My Profile', icon: CircleUserRound, key: 'profile' },
            { href: '/dashboard/affiliate-link', label: 'Affiliate Link', icon: LinkIcon, key: 'affiliate-link' },
            { href: '/dashboard/my-plan', label: 'My Plan', icon: CreditCard, key: 'my-plan' },
            { href: '/dashboard/wallet-transaction', label: 'Wallet Transaction', icon: Receipt, key: 'wallet-transaction' },
          ].map(({ href, label, icon: Icon, key }) => <Link href={href} key={key} className={section === key ? styles.activeNav : styles.navLink}><Icon size={18}/>{label}</Link>)}
        </nav>
        <div className={styles.sideBottom}>
          <Link href="/dashboard"><ArrowLeft size={18}/> Dashboard home</Link>
        </div>
      </aside>
      <section className={styles.main}>
        <header className={styles.topbar}><div><span className={styles.breadcrumb}>VIDYORA / WORKSPACE</span><h1>{page.title}</h1></div><div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>{section === 'my-courses' && <Link href="/dashboard/my-courses/new" className={styles.visitLink}>Create course <ArrowUpRight size={16}/></Link>}<Link href="/dashboard" className={styles.visitLink}>Dashboard <ArrowUpRight size={16}/></Link></div></header>
        <div className={styles.content}>
          <section className={styles.welcome}><div><span className={styles.eyebrow}>ACCOUNT WORKSPACE</span><h2>{page.title}</h2><p>{page.description}</p></div><div className={styles.welcomeIcon}><FileText size={27}/></div></section>
          {section === 'my-plan' && <p style={{ marginTop: 14, color: '#78867c', fontSize: 11 }}>These are the currently available VIDYORA packages. Your personally purchased plan will appear here once plan subscriptions are connected to an account record.</p>}
          {section === 'profile' && <article className={styles.panel} style={{ marginTop: 18 }}><div className={styles.panelHead}><div><span className={styles.eyebrow}>PERSONAL INFORMATION</span><h3>Edit your profile</h3></div><CircleUserRound size={20}/></div><form action={updateProfile} style={{ display: 'grid', gap: 15, marginTop: 20, maxWidth: 650 }}><label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Full name<input name="full_name" defaultValue={profileRecord?.full_name ?? ''} maxLength={80} required style={fieldStyle}/></label><label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Email (managed by sign-in)<input value={userEmail ?? ''} readOnly style={fieldStyle}/></label><label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>About you<textarea name="bio" defaultValue={profileRecord?.bio ?? ''} maxLength={500} rows={4} style={{ ...fieldStyle, resize: 'vertical' }}/></label><label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Website<input name="website" type="url" defaultValue={profileRecord?.website ?? ''} placeholder="https://example.com" style={fieldStyle}/></label><button className="btn" type="submit" style={{ justifySelf: 'start' }}>Save profile</button></form></article>}
          {section === 'settings' && <article className={styles.panel} style={{ marginTop: 18 }}><h3>Signed-in account</h3><p style={{ color: '#78867c', fontSize: 12, lineHeight: 1.8 }}>You are signed in as <b>{userEmail}</b>. Password and email changes are managed through the authentication provider. Account access is controlled by your assigned VIDYORA role.</p><p style={{ color: '#78867c', fontSize: 11 }}>For security, this page does not expose authentication tokens or private credentials.</p></article>}
          {section !== 'profile' && <article className={styles.panel} style={{ marginTop: 18, overflowX: 'auto' }}>
            <div className={styles.panelHead}><div><span className={styles.eyebrow}>CONNECTED RECORDS</span><h3>{records.length} {records.length === 1 ? 'record' : 'records'}</h3></div></div>
            {records.length ? <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 18, fontSize: 11, textAlign: 'left' }}><thead><tr>{columns.map((column) => <th key={column} style={{ padding: '12px 10px', color: '#78867c', borderBottom: '1px solid #e8ece6', whiteSpace: 'nowrap', fontWeight: 700 }}>{column.replaceAll('_', ' ')}</th>)}</tr></thead><tbody>{records.map((record, index) => <tr key={String(record.id ?? record.code ?? record.created_at ?? index)}>{columns.map((column) => <td key={column} style={{ padding: '13px 10px', borderBottom: '1px solid #edf0eb', color: '#314237', whiteSpace: 'nowrap', maxWidth: 220 }}>{display(record[column])}</td>)}</tr>)}</tbody></table> : <div style={{ padding: '34px 10px', textAlign: 'center', color: '#87948a', fontSize: 12 }}>No records to show yet. Once your account has activity, it will appear here.</div>}
          </article>}
        </div>
      </section>
    </main>
  );
}

const fieldStyle: CSSProperties = { width: '100%', border: '1px solid #e3e9e0', borderRadius: 8, background: '#fbfcfa', padding: '12px 13px', color: '#26382c', fontSize: 13, outlineColor: '#7c9b69' };
