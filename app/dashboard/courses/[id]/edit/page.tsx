import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, BookOpen, Save, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { updateCourse } from '../../../actions';
import CoursePdfUploadForm from '../pdf/upload-form';
import styles from '../../../dashboard.module.css';

export const metadata = { title: 'Edit Course | VIDYORA Admin' };

const inputStyle = { width: '100%', border: '1px solid #e3e9e0', borderRadius: 8, background: '#fbfcfa', padding: '12px 13px', color: '#26382c', fontSize: 13, outlineColor: '#7c9b69' };

export default async function EditCoursePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { id } = await params;
  const query = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/auth?next=/dashboard/courses/${id}/edit`);
  const { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', user.id);
  if (!(roles ?? []).some((row) => row.role.toLowerCase() === 'admin')) redirect('/dashboard');

  const [{ data: course }, { data: categories }] = await Promise.all([
    supabase.from('courses').select('id,title,slug,summary,description,level,language,price_inr,category_id,thumbnail_path,pdf_path').eq('id', id).maybeSingle(),
    supabase.from('course_categories').select('id,name').order('name'),
  ]);
  if (!course) notFound();
  const coverUrl = course.thumbnail_path ? supabase.storage.from('course-covers').getPublicUrl(course.thumbnail_path).data.publicUrl : null;
  const currentPdf = course.pdf_path ? await supabase.storage.from('course-materials').createSignedUrl(course.pdf_path, 1800) : null;

  return <main className={styles.page}>
    <aside className={styles.sidebar}>
      <Link href="/" className={styles.brand}><span>V</span> VIDYORA<span className={styles.dot}>.</span></Link>
      <div className={styles.sideLabel}>ADMINISTRATION</div>
      <nav className={styles.nav}>
        <Link href="/dashboard" className={styles.navLink}><ArrowLeft size={18}/>Overview</Link>
        <Link href="/dashboard/courses" className={styles.activeNav}><BookOpen size={18}/>Course management</Link>
      </nav>
    </aside>
    <section className={styles.main}>
      <header className={styles.topbar}>
        <div><span className={styles.breadcrumb}>VIDYORA / ADMIN / EDIT COURSE</span><h1>Edit course</h1></div>
        <span className={styles.rolePill}><ShieldCheck size={15}/>Administrator</span>
      </header>
      <div className={styles.content}>
        <section className={styles.welcome}>
          <div><span className={styles.eyebrow}>UPDATE COURSE CONTENT</span><h2>{course.title}</h2><p>Update the book cover, course details, pricing and learning PDF. Existing enrolments and course assignments remain linked to this course.</p></div>
          <div className={styles.welcomeIcon}><BookOpen size={27}/></div>
        </section>
        {query.saved === '1' && <p role="status" style={{ marginTop: 16, color: '#47734b', fontSize: 12, fontWeight: 700 }}>Course details saved successfully.</p>}
        <article className={styles.panel} style={{ marginTop: 18 }}>
          <form action={updateCourse} encType="multipart/form-data" style={{ display: 'grid', gap: 16, maxWidth: 760 }}>
            <input type="hidden" name="course_id" value={course.id}/>
            <label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Course title
              <input name="title" required minLength={4} maxLength={120} defaultValue={course.title} style={inputStyle}/>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(110px,150px) 1fr', gap: 15, alignItems: 'center' }}>
              <div style={{ width: '100%', aspectRatio: '3 / 4', borderRadius: 7, overflow: 'hidden', background: 'linear-gradient(145deg,#315d45,#7e9a68)', boxShadow: '5px 7px 14px #26382c25', display: 'grid', placeItems: 'center', color: '#fff' }}>
                {coverUrl ? <img src={coverUrl} alt="Current course cover" style={{ width: '100%', height: '100%', objectFit: 'cover' }}/> : <b style={{ fontSize: 26 }}>V</b>}
              </div>
              <label style={{ display: 'grid', gap: 8, color: '#607168', fontSize: 11, fontWeight: 700 }}>
                CHANGE BOOK COVER
                <span style={{ fontWeight: 500, color: '#87948a' }}>Choose a portrait JPG, PNG or WebP image, maximum 5 MB. Leave empty to keep the current cover.</span>
                <input name="cover_image" type="file" accept="image/jpeg,image/png,image/webp" style={{ ...inputStyle, background: '#fff', padding: 10 }}/>
              </label>
            </div>
            <label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Short summary
              <textarea name="summary" maxLength={240} rows={2} defaultValue={course.summary ?? ''} style={{ ...inputStyle, resize: 'vertical' }}/>
            </label>
            <label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Full description
              <textarea name="description" maxLength={12000} rows={7} defaultValue={course.description ?? ''} style={{ ...inputStyle, resize: 'vertical' }}/>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 14 }}>
              <label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Category
                <select name="category_id" defaultValue={course.category_id ?? ''} style={inputStyle}><option value="">No category</option>{(categories ?? []).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>
              </label>
              <label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Level
                <select name="level" defaultValue={course.level ?? 'Beginner'} style={inputStyle}><option>Beginner</option><option>Intermediate</option><option>Advanced</option><option>All levels</option></select>
              </label>
              <label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Language
                <input name="language" maxLength={40} defaultValue={course.language ?? 'English'} style={inputStyle}/>
              </label>
              <label style={{ display: 'grid', gap: 7, color: '#607168', fontSize: 11, fontWeight: 700 }}>Course price (INR)
                <input name="price_inr" type="number" min="0" max="1000000" step="1" required defaultValue={Number(course.price_inr ?? 0)} style={inputStyle}/>
              </label>
            </div>
            <p style={{ margin: 0, padding: 13, borderRadius: 8, background: '#f3f7ef', color: '#607168', fontSize: 11, lineHeight: 1.7 }}>Changing the course price updates the course catalogue price. Existing payment records and past transactions are not rewritten.</p>
            <button className="btn" type="submit" style={{ justifySelf: 'start' }}><Save size={16}/> Save course changes</button>
          </form>
        </article>
        <article className={styles.panel} style={{ marginTop: 18, maxWidth: 760 }}>
          <div style={{ marginBottom: 15 }}>
            <span className={styles.eyebrow}>LEARNING MATERIAL</span>
            <h3 style={{ margin: '6px 0' }}>Replace course PDF</h3>
            {currentPdf?.data?.signedUrl ? <a href={currentPdf.data.signedUrl} target="_blank" rel="noreferrer" className="text-link">View current PDF ↗</a> : <p style={{ margin: 0, fontSize: 11, color: '#a07836' }}>No PDF uploaded yet.</p>}
          </div>
          <CoursePdfUploadForm courseId={course.id}/>
        </article>
        <div style={{ marginTop: 18 }}><Link href="/dashboard/courses" className="text-link"><ArrowLeft size={15}/> Back to course management</Link></div>
      </div>
    </section>
  </main>;
}
