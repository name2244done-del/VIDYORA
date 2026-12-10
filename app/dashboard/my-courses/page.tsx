import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BookOpen, Clock3, GraduationCap } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import styles from '../dashboard.module.css';

export const metadata = { title: 'My Courses | VIDYORA' };

export default async function MyCoursesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth?next=/dashboard/my-courses');
  const { data: latest } = await supabase.from('plan_payment_requests').select('id,status,plan_id,amount_inr,assigned_course_count').eq('user_id',user.id).order('created_at',{ascending:false}).limit(1).maybeSingle();
  const approved = latest?.status === 'approved';
  const { data: assignments } = approved ? await supabase.from('plan_course_assignments').select('course_id,assigned_at').eq('user_id',user.id).order('assigned_at',{ascending:false}) : {data:[] as {course_id:string;assigned_at:string}[]};
  const ids = (assignments ?? []).map((a)=>a.course_id);
  const { data: courses } = ids.length ? await supabase.from('courses').select('id,title,slug,summary,level,language,thumbnail_path').in('id',ids).eq('status','published').eq('is_approved',true) : {data:[] as {id:string;title:string;slug:string;summary:string;level:string;language:string;thumbnail_path:string|null}[]};
  const courseMap = new Map((courses ?? []).map((c)=>[c.id,c]));
  const ordered = (assignments ?? []).map((a)=>({assignment:a,course:courseMap.get(a.course_id)})).filter((x)=>x.course);

  return <main className={styles.page}><aside className={styles.sidebar}><Link href="/" className={styles.brand}><span>V</span> VIDYORA<span className={styles.dot}>.</span></Link><div className={styles.sideLabel}>WORKSPACE</div><nav className={styles.nav}><Link href="/dashboard/my-courses" className={styles.activeNav}><BookOpen size={18}/>My Courses</Link><Link href="/dashboard/affiliate-dashboard" className={styles.navLink}>Affiliate Dashboard</Link><Link href="/dashboard/profile" className={styles.navLink}>My Profile</Link><Link href="/dashboard/affiliate-link" className={styles.navLink}>Affiliate Link</Link><Link href="/dashboard/my-plan" className={styles.navLink}>My Plan</Link><Link href="/dashboard/wallet-transaction" className={styles.navLink}>Wallet Transaction</Link></nav><div className={styles.sideBottom}><Link href="/dashboard">Dashboard home</Link></div></aside>
    <section className={styles.main}><header className={styles.topbar}><div><span className={styles.breadcrumb}>VIDYORA / LEARNING</span><h1>My Courses</h1></div></header><div className={styles.content}><section className={styles.welcome}><div><span className={styles.eyebrow}>YOUR LEARNING LIBRARY</span><h2>Keep learning, one course at a time.</h2><p>Your plan-based course access appears here after payment approval.</p></div><div className={styles.welcomeIcon}><GraduationCap size={27}/></div></section>
      {!approved ? <article className={styles.panel} style={{marginTop:18,padding:28,textAlign:'center'}}><Clock3 size={28} color="#a07836"/><h3 style={{margin:'12px 0 6px'}}>Plan activation pending</h3><p style={{fontSize:12,color:'#718077',lineHeight:1.8}}>Your courses will appear here after the VIDYORA admin verifies and approves your payment request. You can still explore the rest of your dashboard.</p><Link href="/dashboard/my-plan" className="text-link">View payment status</Link></article> : ordered.length ? <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(230px,1fr))',gap:16,marginTop:18}}>{ordered.map(({course})=><article key={course!.id} className={styles.panel}><div className="my-course-book-stage"><div className="course-book"><div className="course-book-spine"/>{course!.thumbnail_path ? <img className="course-book-art" src={supabase.storage.from('course-covers').getPublicUrl(course!.thumbnail_path).data.publicUrl} alt={`${course!.title} book cover`}/> : <div className="course-book-fallback"><span>VIDYORA</span><b>{course!.title}</b><small>LEARNING EDITION</small></div>}</div></div><span className={styles.eyebrow} style={{display:'block',marginTop:15}}>{course!.level} · {course!.language}</span><h3>{course!.title}</h3><p style={{fontSize:12,color:'#718077',lineHeight:1.7}}>{course!.summary}</p><Link href={`/courses/${course!.slug}`} className="text-link">Open course →</Link></article>)}</div> : <article className={styles.panel} style={{marginTop:18,padding:28,textAlign:'center'}}><BookOpen size={28} color="#315d45"/><h3 style={{margin:'12px 0 6px'}}>Your plan is active</h3><p style={{fontSize:12,color:'#718077',lineHeight:1.8}}>Your plan includes course access, but no course materials are published yet. The courses will appear here as soon as the admin publishes them.</p></article>}
    </div></section></main>;
}
