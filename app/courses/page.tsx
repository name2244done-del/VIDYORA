import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import type { Tables } from '@/types/database.types';
import { ArrowLeft, ArrowRight, BookOpen, GraduationCap, Search } from 'lucide-react';

export const metadata = { title: 'Explore Courses | VIDYORA' };

export default async function CoursesPage() {
  const supabase = await createClient();
  const { data: courses, error } = await supabase
    .from('courses')
    .select('id,title,slug,summary,description,price_inr,old_price_inr,level,language,category_id,thumbnail_path')
    .eq('status', 'published')
    .eq('is_approved', true)
    .order('published_at', { ascending: false });

  type CourseCard = Pick<Tables<'courses'>, 'id' | 'title' | 'slug' | 'summary' | 'description' | 'price_inr' | 'old_price_inr' | 'level' | 'language' | 'category_id' | 'thumbnail_path'>;
  const courseRows = (courses ?? []) as unknown as CourseCard[];

  return (
    <main style={{ minHeight: '100vh', background: '#f7f8f3', color: '#17241d' }}>
      <header className="nav"><Link className="brand" href="/"><span className="brand-icon">V</span>VIDYORA<span className="brand-dot">.</span></Link><nav className="nav-links"><Link href="/">Home</Link><Link href="/courses">Explore courses</Link></nav><div className="nav-actions"><Link className="login" href="/dashboard">Dashboard</Link><Link className="btn btn-small" href="/auth">Sign in <ArrowRight size={15}/></Link></div></header>
      <section className="section courses">
        <div className="eyebrow"><BookOpen size={14}/> THE LEARNING LIBRARY</div>
        <h2>Explore <em>courses.</em></h2>
        <p style={{ color: '#718077', fontSize: 13, lineHeight: 1.8, maxWidth: 560 }}>Discover published courses from VIDYORA creators. Choose a subject and take your next step.</p>
        <div className="course-grid" style={{ marginTop: 32 }}>
          {courseRows.map((course, index) => (
            <article className="course-card" key={course.id}>
              <div className={`course-cover course-book-stage cover-${index % 4}`}><div className="course-book"><div className="course-book-spine"/>{course.thumbnail_path ? <img className="course-book-art" src={supabase.storage.from('course-covers').getPublicUrl(course.thumbnail_path).data.publicUrl} alt={`${course.title} book cover`}/> : <div className="course-book-fallback"><span>VIDYORA</span><b>{course.title}</b><small>LEARNING EDITION</small></div>}</div><span className="course-tag">{course.level || 'All levels'}</span></div>
              <div className="course-body"><div className="course-meta"><span>{course.language || 'English'}</span><span><GraduationCap size={13} style={{ display: 'inline', verticalAlign: 'middle' }}/> Course</span></div><h3>{course.title}</h3><p className="author">{course.summary || course.description || 'Explore this course on VIDYORA.'}</p><div className="course-foot"><div><b>{Number(course.price_inr) === 0 ? 'Free' : `₹${Number(course.price_inr).toLocaleString('en-IN')}`}</b>{course.old_price_inr ? <del>₹{Number(course.old_price_inr).toLocaleString('en-IN')}</del> : null}</div><Link className="round-arrow" href={`/courses/${course.slug}`} aria-label={`View ${course.title}`}><ArrowRight size={18}/></Link></div></div>
            </article>
          ))}
        </div>
        {error ? <div className="empty">Courses could not be loaded right now. Please try again later.</div> : !courses?.length ? <div className="empty">No published courses are available yet. Check back soon.</div> : null}
        <div style={{ marginTop: 35 }}><Link href="/" className="text-link"><ArrowLeft size={16}/> Back to VIDYORA home</Link></div>
      </section>
      <footer><Link className="brand" href="/"><span className="brand-icon">V</span>VIDYORA<span className="brand-dot">.</span></Link><span>Learn. Create. Earn.</span><span>© 2026 VIDYORA</span></footer>
    </main>
  );
}
