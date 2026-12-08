import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Tables } from '@/types/database.types';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Clock3, GraduationCap } from 'lucide-react';

export default async function CourseDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: courseResult } = await supabase.from('courses')
    .select('id,title,slug,summary,description,price_inr,old_price_inr,level,language,instructor_id,pdf_path')
    .eq('slug', slug).eq('status', 'published').eq('is_approved', true).maybeSingle();
  const course = courseResult as Tables<'courses'> | null;
  if (!course) notFound();

  const { data: instructorResult } = await supabase.from('profiles').select('full_name').eq('id', course.instructor_id).maybeSingle();
  const instructor = instructorResult as unknown as Pick<Tables<'profiles'>, 'full_name'> | null;
  const { data: { user } } = await supabase.auth.getUser();
  let canAccessContent = false;
  if (user) {
    const [{ data: roleRows }, { data: enrollment }] = await Promise.all([
      supabase.from('user_roles').select('role').eq('user_id', user.id),
      supabase.from('enrollments').select('id').eq('user_id', user.id).eq('course_id', course.id).maybeSingle(),
    ]);
    canAccessContent = user.id === course.instructor_id
      || (roleRows ?? []).some((row) => row.role === 'admin')
      || Boolean(enrollment);
  }
  const { data: sections } = canAccessContent
    ? await supabase.from('course_sections').select('id,title,sort_order').eq('course_id', course.id).order('sort_order')
    : { data: [] as { id: string; title: string; sort_order: number }[] };
  const sectionRows = (sections ?? []) as unknown as Tables<'course_sections'>[];
  const sectionIds = sectionRows.map((section) => section.id);
  const { data: lessons } = sectionIds.length
    ? await supabase.from('lessons').select('id,section_id,title,duration_seconds,sort_order,is_preview').in('section_id', sectionIds).order('sort_order')
    : { data: [] as { id: string; section_id: string; title: string; duration_seconds: number; sort_order: number; is_preview: boolean }[] };
  const { data: pdfAsset } = canAccessContent && course.pdf_path
    ? await supabase.storage.from('course-materials').createSignedUrl(course.pdf_path, 3600)
    : { data: null };

  return (
    <main style={{ minHeight: '100vh', background: '#f7f8f3', color: '#17241d' }}>
      <header className="nav"><Link className="brand" href="/"><span className="brand-icon">V</span>VIDYORA<span className="brand-dot">.</span></Link><nav className="nav-links"><Link href="/courses">All courses</Link></nav><div className="nav-actions"><Link className="login" href="/dashboard">Dashboard</Link><Link className="btn btn-small" href="/auth">Sign in <ArrowRight size={15}/></Link></div></header>
      <section className="section course-detail-section" style={{ maxWidth: 1100, margin: '0 auto' }}>
        <Link href="/courses" className="text-link"><ArrowLeft size={16}/> All courses</Link>
        <div className="course-detail-layout" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.5fr) minmax(0,.8fr)', gap: 38, marginTop: 32 }}>
          <div className="course-detail-main">
            <div className="eyebrow"><BookOpen size={14}/> VIDYORA COURSE</div>
            <h1 style={{ font: '800 clamp(34px,5vw,54px)/1.1 Manrope,sans-serif', letterSpacing: '-2px', margin: '18px 0' }}>{course.title}</h1>
            <p style={{ color: '#718077', fontSize: 15, lineHeight: 1.9 }}>{course.summary || course.description}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, margin: '25px 0', color: '#607168', fontSize: 12 }}><span><GraduationCap size={15} style={{ display: 'inline', verticalAlign: 'middle' }}/> {course.level || 'All levels'}</span><span>{course.language || 'English'}</span><span>By {instructor?.full_name || 'VIDYORA creator'}</span></div>
            {course.description && <article style={{ padding: 24, background: '#fff', border: '1px solid #e6eae2', borderRadius: 10, marginTop: 25 }}><h2 style={{ font: '700 20px Manrope', marginTop: 0 }}>About this course</h2><p style={{ color: '#718077', fontSize: 13, lineHeight: 1.9, whiteSpace: 'pre-wrap' }}>{course.description}</p></article>}
            {canAccessContent && pdfAsset?.signedUrl && <article style={{ padding: 24, background: '#fff', border: '1px solid #e6eae2', borderRadius: 10, marginTop: 18 }}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}><h2 style={{ font: '700 20px Manrope', margin: 0 }}>Course PDF</h2><a href={pdfAsset.signedUrl} target="_blank" rel="noreferrer" className="text-link">Open PDF in new tab ↗</a></div><iframe src={pdfAsset.signedUrl} title={`${course.title} PDF`} style={{width:'100%',height:720,border:0,borderRadius:8,marginTop:16,background:'#f7f8f3'}}/></article>}
            {canAccessContent && !pdfAsset?.signedUrl && <article style={{ padding: 20, background: '#fff', border: '1px solid #e6eae2', borderRadius: 10, marginTop: 18 }}><p style={{color:'#87948a',fontSize:12,margin:0}}>The course PDF will appear here when the administrator uploads the learning material.</p></article>}
            <article style={{ padding: 24, background: '#fff', border: '1px solid #e6eae2', borderRadius: 10, marginTop: 18 }}><h2 style={{ font: '700 20px Manrope', margin: '0 0 18px' }}>Course content</h2>{canAccessContent && sectionRows.length ? sectionRows.map((section) => <div key={section.id} style={{ borderTop: '1px solid #edf0eb', padding: '15px 0' }}><b style={{ fontSize: 13 }}>{section.title}</b><div style={{ marginTop: 10, display: 'grid', gap: 9 }}>{(lessons ?? []).filter((lesson) => lesson.section_id === section.id).map((lesson) => <div key={lesson.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, color: '#718077', fontSize: 11 }}><span><CheckCircle2 size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }}/> {lesson.title} {lesson.is_preview ? '· Preview' : ''}</span><span><Clock3 size={13} style={{ display: 'inline', verticalAlign: 'middle' }}/> {Math.max(1, Math.round(lesson.duration_seconds / 60))} min</span></div>)}</div></div>) : <p style={{ color: '#87948a', fontSize: 12 }}>{canAccessContent ? 'Course lessons will appear here when the instructor publishes the curriculum.' : 'Course materials are available to enrolled learners after plan approval.'}</p>}</article>
          </div>
          <aside className="course-detail-aside" style={{ alignSelf: 'start', position: 'sticky', top: 105, minWidth: 0, padding: 24, background: '#fff', border: '1px solid #e6eae2', borderRadius: 12 }}>
            <div style={{ height: 150, borderRadius: 9, background: 'linear-gradient(135deg,#dce8d3,#e8eee2)', display: 'grid', placeItems: 'center', color: '#315d45' }}><GraduationCap size={54}/></div>
            <div style={{ font: '800 28px Manrope', marginTop: 20 }}>{Number(course.price_inr) === 0 ? 'Free' : `₹${Number(course.price_inr).toLocaleString('en-IN')}`}</div>
            {course.old_price_inr ? <del style={{ color: '#9aa49c', fontSize: 12 }}>₹{Number(course.old_price_inr).toLocaleString('en-IN')}</del> : null}
            <p style={{ color: '#718077', fontSize: 11, lineHeight: 1.7 }}>Sign in to continue. Course enrolment and checkout are enabled only when the platform payment and access workflow is configured.</p>
            <Link href="/auth?next=/dashboard" className="btn" style={{ width: '100%', marginTop: 10 }}>Sign in to continue <ArrowRight size={16}/></Link>
          </aside>
        </div>
      </section>
      <footer><Link className="brand" href="/"><span className="brand-icon">V</span>VIDYORA<span className="brand-dot">.</span></Link><span>Learn. Create. Earn.</span><span>© 2026 VIDYORA</span></footer>
    </main>
  );
}
