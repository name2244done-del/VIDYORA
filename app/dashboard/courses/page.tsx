import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, BookOpen, CheckCircle2, Clock3, ShieldCheck, XCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import type { Tables } from '@/types/database.types';
import { reviewCourse, updateCoursePrice } from '../actions';
import styles from '../dashboard.module.css';

export default async function AdminCoursesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth?next=/dashboard/courses');
  const { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', user.id);
  const roleRows = (roles ?? []) as unknown as Pick<Tables<'user_roles'>, 'role'>[];
  if (!roleRows.some((item) => item.role.toLowerCase() === 'admin')) redirect('/dashboard');

  const { data: courses, error } = await supabase.from('courses')
    .select('id,title,slug,instructor_id,status,is_approved,price_inr,created_at')
    .order('created_at', { ascending: false }).limit(100);
  const courseRows = (courses ?? []) as unknown as Pick<Tables<'courses'>, 'id' | 'title' | 'slug' | 'instructor_id' | 'status' | 'is_approved' | 'price_inr' | 'created_at'>[];

  return <main className={styles.page}>
    <aside className={styles.sidebar}><Link href="/" className={styles.brand}><span>V</span> VIDYORA<span className={styles.dot}>.</span></Link><div className={styles.sideLabel}>ADMINISTRATION</div><nav className={styles.nav}><Link href="/dashboard" className={styles.navLink}><ArrowLeft size={18}/>Overview</Link><Link href="/dashboard/courses" className={styles.activeNav}><BookOpen size={18}/>Course review</Link><Link href="/dashboard/users" className={styles.navLink}>Users</Link><Link href="/dashboard/orders" className={styles.navLink}>Orders</Link><Link href="/dashboard/payouts" className={styles.navLink}>Payouts</Link></nav></aside>
    <section className={styles.main}>
      <header className={styles.topbar}><div><span className={styles.breadcrumb}>VIDYORA / ADMIN</span><h1>Course management</h1></div><Link href="/dashboard/my-courses/new" className={styles.createCourseLink}>+ Create Course</Link><span className={styles.rolePill}><ShieldCheck size={15}/>Administrator</span></header>
      <div className={styles.content}>
        <section className={styles.welcome}><div><span className={styles.eyebrow}>CONTENT MODERATION</span><h2>Review submitted courses.</h2><p>Approve courses for the public catalogue or return them to draft for revision.</p></div><div className={styles.welcomeIcon}><BookOpen size={27}/></div></section>
        <article className={styles.panel} style={{ marginTop: 18, overflowX: 'auto' }}>
          <div className={styles.panelHead}><div><span className={styles.eyebrow}>COURSE CATALOGUE</span><h3>{courseRows.length} recent courses</h3></div></div>
          {error ? <p style={{ color: '#9b4b40', fontSize: 12 }}>Could not load course records: {error.message}</p> : courseRows.length ? <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 16, textAlign: 'left', fontSize: 11 }}><thead><tr>{['Course','Instructor ID','Price','Status','Review'].map((name) => <th key={name} style={{ padding: '12px 9px', color: '#78867c', borderBottom: '1px solid #e8ece6', whiteSpace: 'nowrap' }}>{name}</th>)}</tr></thead><tbody>{courseRows.map((course) => <tr key={course.id}><td style={{ padding: '13px 9px', borderBottom: '1px solid #edf0eb', minWidth: 180 }}><b style={{ display: 'block', color: '#26382c' }}>{course.title}</b><small style={{ color: '#87948a' }}>{course.slug}</small><br/><a href={`/dashboard/courses/${course.id}/pdf`} style={{display:'inline-block',marginTop:7,color:'#315d45',fontSize:10,fontWeight:800}}>Manage course PDF ↗</a></td><td style={{ padding: '13px 9px', borderBottom: '1px solid #edf0eb', color: '#718077' }}>{course.instructor_id.slice(0, 8)}…</td><td style={{ padding: '13px 9px', borderBottom: '1px solid #edf0eb', minWidth: 150 }}><form action={updateCoursePrice} style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="hidden" name="course_id" value={course.id}/><span style={{ color: '#718077' }}>₹</span><input aria-label={`Price for ${course.title}`} name="price_inr" type="number" min="0" max="1000000" step="1" defaultValue={Number(course.price_inr)} required style={{ width: 78, padding: '7px 6px', border: '1px solid #dfe6dc', borderRadius: 6, color: '#26382c', background: '#fff' }}/><button type="submit" style={{ border: 0, borderRadius: 6, padding: '8px 9px', background: '#315d45', color: '#fff', fontSize: 10, fontWeight: 700, whiteSpace: 'nowrap' }}>Save</button></form></td><td style={{ padding: '13px 9px', borderBottom: '1px solid #edf0eb' }}><span style={{ color: course.is_approved ? '#47734b' : '#a07836', fontWeight: 700 }}>{course.is_approved ? 'Approved' : 'Needs review'}</span><small style={{ display: 'block', color: '#87948a', marginTop: 4 }}>{course.status}</small></td><td style={{ padding: '13px 9px', borderBottom: '1px solid #edf0eb' }}><div style={{ display: 'flex', gap: 7, alignItems: 'center' }}><form action={reviewCourse}><input type="hidden" name="course_id" value={course.id}/><input type="hidden" name="decision" value="approve"/><button type="submit" disabled={course.is_approved} style={{ border: 0, borderRadius: 6, padding: '8px 10px', background: course.is_approved ? '#edf0eb' : '#e8f1e3', color: '#315d45', fontSize: 10, fontWeight: 700, display: 'inline-flex', gap: 5, alignItems: 'center', opacity: course.is_approved ? .55 : 1 }}><CheckCircle2 size={13}/>Approve</button></form><form action={reviewCourse}><input type="hidden" name="course_id" value={course.id}/><input type="hidden" name="decision" value="return"/><button type="submit" disabled={!course.is_approved && course.status === 'draft'} style={{ border: 0, borderRadius: 6, padding: '8px 10px', background: '#f7efeb', color: '#925747', fontSize: 10, fontWeight: 700, display: 'inline-flex', gap: 5, alignItems: 'center', opacity: !course.is_approved && course.status === 'draft' ? .55 : 1 }}><XCircle size={13}/>Return</button></form></div></td></tr>)}</tbody></table> : <div style={{ padding: 35, textAlign: 'center', color: '#87948a', fontSize: 12 }}><Clock3 size={22}/><p>No courses have been submitted yet.</p></div>}
        </article>
      </div>
    </section>
  </main>;
}
