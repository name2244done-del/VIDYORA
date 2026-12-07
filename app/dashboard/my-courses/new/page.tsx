import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, BookOpen, Save } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import type { Tables } from '@/types/database.types';
import { createCourse } from '../../actions';
import styles from '../../dashboard.module.css';

const inputStyle = { width: '100%', border: '1px solid #e3e9e0', borderRadius: 8, background: '#fbfcfa', padding: '12px 13px', color: '#26382c', fontSize: 13, outlineColor: '#7c9b69' };

export default async function NewCoursePage() {
  const supabase = await createClient();
  const { data: jwt, error: claimsError } = await supabase.auth.getClaims();
  const claims = jwt?.claims;
  const userId = claims?.sub;
  if (claimsError || !userId) redirect('/auth?next=/dashboard/my-courses/new');
  const [{ data: roles }, { data: categories }] = await Promise.all([
    supabase.from('user_roles').select('role').eq('user_id', userId),
    supabase.from('course_categories').select('id,name').order('name'),
  ]);
  const roleRows = (roles ?? []) as unknown as Pick<Tables<'user_roles'>, 'role'>[];
  const categoryRows = (categories ?? []) as unknown as Pick<Tables<'course_categories'>, 'id' | 'name'>[];
  const roleNames = roleRows.map((item) => item.role.toLowerCase());
  if (!roleNames.includes('admin') && !roleNames.includes('course_owner')) redirect('/dashboard');

  return <main className={styles.page}>
    <aside className={styles.sidebar}><Link href="/" className={styles.brand}><span>V</span> VIDYORA<span className={styles.dot}>.</span></Link><div className={styles.sideLabel}>COURSE CREATOR</div><nav className={styles.nav}><Link href="/dashboard" className={styles.navLink}><ArrowLeft size={18}/>Dashboard</Link><Link href="/dashboard/my-courses" className={styles.activeNav}><BookOpen size={18}/>My courses</Link></nav></aside>
    <section className={styles.main}>
      <header className={styles.topbar}><div><span className={styles.breadcrumb}>VIDYORA / COURSE CREATOR</span><h1>Create a course</h1></div><Link href="/dashboard/my-courses" className={styles.visitLink}>My courses <ArrowLeft size={16}/></Link></header>
      <div className={styles.content}>
        <section className={styles.welcome}><div><span className={styles.eyebrow}>SHARE WHAT YOU KNOW</span><h2>Build your next course.</h2><p>Start with the course details. Your new course is saved as a draft for review.</p></div><div className={styles.welcomeIcon}><BookOpen size={27}/></div></section>
        <article className={styles.panel} style={{ marginTop: 18 }}>
          <form action={createCourse} style={{ display: 'grid', gap: 16, maxWidth: 760 }}>
            <label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Course title<input name="title" required minLength={4} maxLength={120} placeholder="e.g. Introduction to Web Design" style={inputStyle}/></label>
            <label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Short summary<textarea name="summary" maxLength={240} rows={2} placeholder="What will students learn?" style={{ ...inputStyle, resize: 'vertical' }}/></label>
            <label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Full description<textarea name="description" maxLength={12000} rows={6} placeholder="Describe the course, outcomes and who it is for." style={{ ...inputStyle, resize: 'vertical' }}/></label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 14 }}>
              <label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Category<select name="category_id" defaultValue="" style={inputStyle}><option value="">Choose a category</option>{categoryRows.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
              <label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Level<select name="level" defaultValue="Beginner" style={inputStyle}><option>Beginner</option><option>Intermediate</option><option>Advanced</option><option>All levels</option></select></label>
              <label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Language<input name="language" defaultValue="English" maxLength={40} style={inputStyle}/></label>
              <label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Price (INR)<input name="price_inr" type="number" min="0" max="1000000" step="1" defaultValue="0" required style={inputStyle}/></label>
            </div>
            <div style={{ padding: 14, borderRadius: 8, background: '#f3f7ef', color: '#607168', fontSize: 11, lineHeight: 1.7 }}>New courses are saved as drafts and are not visible in the public catalogue until an administrator approves them. Lesson and video management will be added as the next course-builder step.</div>
            <button className="btn" type="submit" style={{ justifySelf: 'start' }}><Save size={16}/> Save draft</button>
          </form>
        </article>
      </div>
    </section>
  </main>;
}
