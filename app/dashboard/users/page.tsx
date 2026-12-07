import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, ShieldCheck, Users } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import type { Tables } from '@/types/database.types';
import { setAccountRole } from '../actions';
import styles from '../dashboard.module.css';

export default async function AdminUsersPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth?next=/dashboard/users');
  const { data: myRoles } = await supabase.from('user_roles').select('role').eq('user_id', user.id);
  const myRoleRows = (myRoles ?? []) as unknown as Pick<Tables<'user_roles'>, 'role'>[];
  if (!myRoleRows.some((item) => item.role.toLowerCase() === 'admin')) redirect('/dashboard');

  const { data: profiles, error } = await supabase.from('profiles').select('id,full_name,email,created_at').order('created_at', { ascending: false }).limit(150);
  const profileRows = (profiles ?? []) as unknown as Pick<Tables<'profiles'>, 'id' | 'full_name' | 'email' | 'created_at'>[];
  const ids = profileRows.map((profile) => profile.id);
  const { data: roles } = ids.length ? await supabase.from('user_roles').select('user_id,role').in('user_id', ids) : { data: [] as { user_id: string; role: string }[] };
  const roleRows = (roles ?? []) as unknown as Pick<Tables<'user_roles'>, 'user_id' | 'role'>[];
  const roleByUser = new Map<string, string[]>();
  for (const item of roleRows) roleByUser.set(item.user_id, [...(roleByUser.get(item.user_id) ?? []), item.role.toLowerCase()]);

  return <main className={styles.page}>
    <aside className={styles.sidebar}><Link href="/" className={styles.brand}><span>V</span> VIDYORA<span className={styles.dot}>.</span></Link><div className={styles.sideLabel}>ADMINISTRATION</div><nav className={styles.nav}><Link href="/dashboard" className={styles.navLink}><ArrowLeft size={18}/>Overview</Link><Link href="/dashboard/users" className={styles.activeNav}><Users size={18}/>Users</Link><Link href="/dashboard/courses" className={styles.navLink}>Courses</Link><Link href="/dashboard/orders" className={styles.navLink}>Orders</Link><Link href="/dashboard/payouts" className={styles.navLink}>Payouts</Link></nav></aside>
    <section className={styles.main}>
      <header className={styles.topbar}><div><span className={styles.breadcrumb}>VIDYORA / ADMIN</span><h1>User management</h1></div><span className={styles.rolePill}><ShieldCheck size={15}/>Administrator</span></header>
      <div className={styles.content}>
        <section className={styles.welcome}><div><span className={styles.eyebrow}>ACCOUNT ACCESS</span><h2>Manage platform roles.</h2><p>Assign student, course owner or affiliate access to registered accounts.</p></div><div className={styles.welcomeIcon}><Users size={27}/></div></section>
        <article className={styles.panel} style={{ marginTop: 18, overflowX: 'auto' }}>
          <div className={styles.panelHead}><div><span className={styles.eyebrow}>REGISTERED ACCOUNTS</span><h3>{profileRows.length} recent users</h3></div></div>
          {error ? <p style={{ color: '#9b4b40', fontSize: 12 }}>Could not load accounts: {error.message}</p> : profileRows.length ? <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 16, textAlign: 'left', fontSize: 11 }}><thead><tr>{['Account','Joined','Current role','Assign role'].map((name) => <th key={name} style={{ padding: '12px 9px', color: '#78867c', borderBottom: '1px solid #e8ece6', whiteSpace: 'nowrap' }}>{name}</th>)}</tr></thead><tbody>{profileRows.map((profile) => { const current = roleByUser.get(profile.id) ?? []; const protectedAdmin = current.includes('admin'); const chosen = current.includes('affiliate') ? 'affiliate' : current.includes('course_owner') ? 'course_owner' : 'student'; return <tr key={profile.id}><td style={{ padding: '13px 9px', borderBottom: '1px solid #edf0eb', minWidth: 180 }}><b style={{ display: 'block', color: '#26382c' }}>{profile.full_name || 'VIDYORA member'}</b><small style={{ color: '#87948a' }}>{profile.email || profile.id}</small></td><td style={{ padding: '13px 9px', borderBottom: '1px solid #edf0eb', color: '#718077', whiteSpace: 'nowrap' }}>{new Date(profile.created_at).toLocaleDateString('en-IN')}</td><td style={{ padding: '13px 9px', borderBottom: '1px solid #edf0eb', color: '#55764a', fontWeight: 700 }}>{current.length ? current.join(', ') : 'No role assigned'}</td><td style={{ padding: '13px 9px', borderBottom: '1px solid #edf0eb' }}>{protectedAdmin || profile.id === user.id ? <span style={{ color: '#87948a' }}>Protected administrator</span> : <form action={setAccountRole} style={{ display: 'flex', gap: 7 }}><input type="hidden" name="user_id" value={profile.id}/><select name="role" defaultValue={chosen} style={{ minWidth: 120, border: '1px solid #e3e9e0', borderRadius: 6, padding: '8px', background: '#fbfcfa', color: '#314237', fontSize: 10 }}><option value="student">Student</option><option value="course_owner">Course owner</option><option value="affiliate">Affiliate</option></select><button type="submit" style={{ border: 0, borderRadius: 6, padding: '8px 10px', background: '#e8f1e3', color: '#315d45', fontSize: 10, fontWeight: 700 }}>Save</button></form>}</td></tr>; })}</tbody></table> : <p style={{ padding: 30, textAlign: 'center', color: '#87948a', fontSize: 12 }}>No accounts found.</p>}
        </article>
        <p style={{ color: '#87948a', fontSize: 10, lineHeight: 1.7, marginTop: 12 }}>Administrator accounts are intentionally protected from role changes in this interface. Role changes are checked again on the server and enforced by Supabase RLS.</p>
      </div>
    </section>
  </main>;
}
