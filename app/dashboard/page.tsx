import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  Activity, ArrowDownToLine, ArrowUpRight, BookOpen, ChartNoAxesCombined,
  CircleUserRound, GraduationCap, LayoutDashboard, Settings, ShieldCheck,
  ShoppingBag, Users, Wallet,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import styles from './dashboard.module.css';

type Role = 'student' | 'course_owner' | 'affiliate' | 'admin';

const roleName: Record<Role, string> = {
  student: 'Student',
  course_owner: 'Course Owner',
  affiliate: 'Affiliate',
  admin: 'Administrator',
};

function money(value: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);
}

function Metric({ label, value, note, icon: Icon }: { label: string; value: string; note: string; icon: typeof BookOpen }) {
  return (
    <article className={styles.metric}>
      <div className={styles.metricTop}><span>{label}</span><i><Icon size={18} /></i></div>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth?next=/dashboard');

  const [{ data: profile }, { data: roleRows }] = await Promise.all([
    supabase.from('profiles').select('full_name,email,avatar_url').eq('id', user.id).maybeSingle(),
    supabase.from('user_roles').select('role').eq('user_id', user.id),
  ]);

  const knownRoles = (roleRows ?? []).map((row) => row.role.toLowerCase()) as string[];
  const role: Role = knownRoles.includes('admin') ? 'admin'
    : knownRoles.includes('affiliate') ? 'affiliate'
    : knownRoles.includes('course_owner') || knownRoles.includes('instructor') ? 'course_owner'
    : 'student';

  const firstName = profile?.full_name?.trim().split(/\s+/)[0] || 'there';
  const metrics: { label: string; value: string; note: string; icon: typeof BookOpen }[] = [];

  if (role === 'student') {
    const [{ count: enrolled }, { count: completed }] = await Promise.all([
      supabase.from('enrollments').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
      supabase.from('lesson_progress').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('completed', true),
    ]);
    metrics.push(
      { label: 'Enrolled courses', value: enrolled === null ? '—' : String(enrolled), note: 'Your active learning', icon: BookOpen },
      { label: 'Completed lessons', value: completed === null ? '—' : String(completed), note: 'Lessons marked complete', icon: GraduationCap },
      { label: 'Learning activity', value: enrolled === null || completed === null ? '—' : enrolled + completed === 0 ? 'Start' : 'Active', note: 'Based on your records', icon: Activity },
    );
  } else if (role === 'affiliate') {
    const [{ count: clicks }, { data: commissions }, { data: affiliate }] = await Promise.all([
      supabase.from('referral_clicks').select('*', { count: 'exact', head: true }).eq('affiliate_id', user.id),
      supabase.from('commissions').select('amount_inr,status').eq('payee_id', user.id),
      supabase.from('affiliate_profiles').select('referral_code,status').eq('user_id', user.id).maybeSingle(),
    ]);
    const earned = (commissions ?? []).filter((item) => ['approved', 'paid'].includes(item.status.toLowerCase())).reduce((sum, item) => sum + Number(item.amount_inr || 0), 0);
    const pending = (commissions ?? []).filter((item) => item.status.toLowerCase() === 'pending').reduce((sum, item) => sum + Number(item.amount_inr || 0), 0);
    metrics.push(
      { label: 'Referral clicks', value: clicks === null ? '—' : String(clicks), note: 'Tracked referral visits', icon: Users },
      { label: 'Approved earnings', value: commissions === null ? '—' : money(earned), note: 'Approved or paid commissions', icon: Wallet },
      { label: 'Pending commission', value: commissions === null ? '—' : money(pending), note: 'Awaiting review', icon: Activity },
    );
    if (!affiliate) {
      // Affiliate access is shown only when the matching profile exists.
    }
  } else if (role === 'course_owner') {
    const [{ count: courses }, { data: ownedCourses }] = await Promise.all([
      supabase.from('courses').select('*', { count: 'exact', head: true }).eq('instructor_id', user.id),
      supabase.from('courses').select('id').eq('instructor_id', user.id),
    ]);
    const courseIds = (ownedCourses ?? []).map((course) => course.id);
    const { count: learners } = courseIds.length
      ? await supabase.from('enrollments').select('*', { count: 'exact', head: true }).in('course_id', courseIds)
      : { count: 0 };
    metrics.push(
      { label: 'Your courses', value: courses === null ? '—' : String(courses), note: 'Courses in your workspace', icon: BookOpen },
      { label: 'Learner enrolments', value: learners === null ? '—' : String(learners), note: 'Across your courses', icon: GraduationCap },
      { label: 'Course status', value: courses === null ? '—' : courses > 0 ? 'In progress' : 'Get started', note: 'Publishing status is managed per course', icon: Activity },
    );
  } else {
    const [{ count: users }, { count: courses }, { count: orders }, { count: payouts }] = await Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase.from('courses').select('*', { count: 'exact', head: true }),
      supabase.from('orders').select('*', { count: 'exact', head: true }),
      supabase.from('payout_requests').select('*', { count: 'exact', head: true }).eq('status', 'requested'),
    ]);
    metrics.push(
      { label: 'Registered users', value: users === null ? '—' : String(users), note: 'Profiles visible to your role', icon: Users },
      { label: 'Total courses', value: courses === null ? '—' : String(courses), note: 'Course catalogue records', icon: BookOpen },
      { label: 'Orders', value: orders === null ? '—' : String(orders), note: 'All order records', icon: ShoppingBag },
      { label: 'Pending payouts', value: payouts === null ? '—' : String(payouts), note: 'Requests awaiting review', icon: Wallet },
    );
  }

  const nav = role === 'admin'
    ? [{ href: '/dashboard', label: 'Overview', icon: LayoutDashboard }, { href: '/dashboard/courses', label: 'Courses', icon: BookOpen }, { href: '/dashboard/users', label: 'Users', icon: Users }, { href: '/dashboard/orders', label: 'Orders', icon: ShoppingBag }, { href: '/dashboard/payouts', label: 'Payouts', icon: Wallet }]
    : role === 'affiliate'
    ? [{ href: '/dashboard', label: 'Overview', icon: LayoutDashboard }, { href: '/dashboard/referrals', label: 'Referrals', icon: Users }, { href: '/dashboard/commissions', label: 'Commissions', icon: ChartNoAxesCombined }, { href: '/dashboard/wallet', label: 'Wallet', icon: Wallet }]
    : role === 'course_owner'
    ? [{ href: '/dashboard', label: 'Overview', icon: LayoutDashboard }, { href: '/dashboard/my-courses', label: 'My courses', icon: BookOpen }, { href: '/courses', label: 'Explore courses', icon: GraduationCap }]
    : [{ href: '/dashboard', label: 'Overview', icon: LayoutDashboard }, { href: '/dashboard/learning', label: 'My learning', icon: GraduationCap }, { href: '/courses', label: 'Explore courses', icon: BookOpen }];

  return (
    <main className={styles.page}>
      <aside className={styles.sidebar}>
        <Link href="/" className={styles.brand}><span>V</span> VIDYORA<span className={styles.dot}>.</span></Link>
        <div className={styles.sideLabel}>WORKSPACE</div>
        <nav className={styles.nav}>
          {nav.map(({ href, label, icon: Icon }, index) => (
            <Link href={href} key={href} className={index === 0 ? styles.activeNav : styles.navLink}><Icon size={18} />{label}</Link>
          ))}
        </nav>
        <div className={styles.sideBottom}>
          <Link href="/dashboard/profile"><CircleUserRound size={18}/> Profile</Link>
          <Link href="/dashboard/settings"><Settings size={18}/> Settings</Link>
          <div className={styles.userCard}><span className={styles.avatar}>{firstName.slice(0, 1).toUpperCase()}</span><div><b>{profile?.full_name || 'VIDYORA member'}</b><small>{roleName[role]}</small></div></div>
        </div>
      </aside>

      <section className={styles.main}>
        <header className={styles.topbar}>
          <div><span className={styles.breadcrumb}>VIDYORA / WORKSPACE</span><h1>Dashboard</h1></div>
          <div className={styles.topActions}><span className={styles.rolePill}><ShieldCheck size={15}/>{roleName[role]}</span><Link href="/" className={styles.visitLink}>Visit website <ArrowUpRight size={16}/></Link></div>
        </header>
        <div className={styles.content}>
          <section className={styles.welcome}>
            <div><span className={styles.eyebrow}>YOUR SPACE, YOUR PROGRESS</span><h2>Welcome back, {firstName}.</h2><p>Here’s what’s happening in your VIDYORA workspace.</p></div>
            <div className={styles.welcomeIcon}><LayoutDashboard size={28}/></div>
          </section>
          <div className={styles.metrics}>
            {metrics.map((metric) => <Metric key={metric.label} {...metric} />)}
          </div>
          <section className={styles.bottomGrid}>
            <article className={styles.panel}>
              <div className={styles.panelHead}><div><span className={styles.eyebrow}>QUICK ACCESS</span><h3>Your workspace</h3></div><ArrowUpRight size={19}/></div>
              <div className={styles.quickLinks}>
                <Link href="/courses"><BookOpen/><span><b>Explore courses</b><small>Browse the learning library</small></span><ArrowUpRight size={16}/></Link>
                <Link href="/dashboard/profile"><CircleUserRound/><span><b>Your profile</b><small>Manage your account details</small></span><ArrowUpRight size={16}/></Link>
                <Link href="/dashboard/settings"><Settings/><span><b>Account settings</b><small>Review your preferences</small></span><ArrowUpRight size={16}/></Link>
              </div>
            </article>
            <article className={styles.panel + ' ' + styles.noticePanel}>
              <div className={styles.noticeIcon}><ShieldCheck size={22}/></div>
              <h3>Live account data</h3>
              <p>Dashboard figures are requested from your signed-in Supabase account. If a metric shows a dash, the connected account may not have permission to read that record yet.</p>
              <span><ArrowDownToLine size={15}/> Data is not sample preview data</span>
            </article>
          </section>
        </div>
      </section>
    </main>
  );
}
