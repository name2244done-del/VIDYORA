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
            <label style={{ display: 'grid', gap: 8, color: '#607168', fontSize: 11, fontWeight: 700 }}>
              BOOK COVER IMAGE <span style={{fontWeight:500,color:'#87948a'}}>Upload a portrait JPG, PNG or WebP image (maximum 5 MB).</span>
              <input name="cover_image" type="file" accept="image/jpeg,image/png,image/webp" style={{...inputStyle,background:'#fff',padding:10}}/>
            </label>
            <div style={{padding:13,border:'1px solid #e5eadf',borderRadius:10,background:'#f8faf6',display:'flex',gap:12,alignItems:'center'}}>
              <div style={{width:58,height:78,flex:'0 0 58px',borderRadius:4,background:'linear-gradient(145deg,#315d45,#7e9a68)',boxShadow:'5px 7px 12px #26382c35',display:'grid',placeItems:'center',color:'#fff',fontSize:22}}>V</div>
              <div><b style={{display:'block',fontSize:12,color:'#315d45'}}>Realistic 3D book presentation</b><span style={{fontSize:11,fontWeight:400,lineHeight:1.6}}>Your cover image will appear as a hardcover-style book in the course library. If omitted, VIDYORA shows its default cover.</span></div>
            </div>
            <label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Short summary<textarea name="summary" maxLength={240} rows={2} placeholder="What will students learn?" style={{ ...inputStyle, resize: 'vertical' }}/></label>
            <label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Full description<textarea name="description" maxLength={12000} rows={6} placeholder="Describe the course, outcomes and who it is for." style={{ ...inputStyle, resize: 'vertical' }}/></label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 14 }}>
              <label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Category<select name="category_id" defaultValue="" style={inputStyle}><option value="">Choose a category</option>{categoryRows.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
              <label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Level<select name="level" defaultValue="Beginner" style={inputStyle}><option>Beginner</option><option>Intermediate</option><option>Advanced</option><option>All levels</option></select></label>
              <label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Language<input name="language" defaultValue="English" maxLength={40} style={inputStyle}/></label>
              <label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Price (INR)<input name="price_inr" type="number" min="0" max="1000000" step="1" defaultValue="0" required style={inputStyle}/></label>
            </div>
            <div style={{ padding: 14, borderRadius: 8, background: '#f3f7ef', color: '#607168', fontSize: 11, lineHeight: 1.7 }}>New courses are saved as drafts and are not visible in the public catalogue until an administrator approves them. The uploaded cover is stored separately from the course PDF.</div>
            <button className="btn" type="submit" style={{ justifySelf: 'start' }}><Save size={16}/> Save draft</button>
          </form>
        </article>
      </div>
    </section>
  </main>;
}
