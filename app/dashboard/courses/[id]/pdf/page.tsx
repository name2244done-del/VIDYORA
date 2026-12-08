import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import CoursePdfUploadForm from './upload-form';
import styles from '../../../dashboard.module.css';

export const metadata={title:'Course PDF | VIDYORA Admin'};

export default async function CoursePdfPage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect('/auth?next=/dashboard/courses');
 const {data:roles}=await supabase.from('user_roles').select('role').eq('user_id',user.id);if(!(roles??[]).some(r=>r.role==='admin'))redirect('/dashboard');
 const {data:course}=await supabase.from('courses').select('id,title,slug,pdf_path,status,is_approved').eq('id',id).maybeSingle();if(!course)notFound();
 const {data:signed}=course.pdf_path?await supabase.storage.from('course-materials').createSignedUrl(course.pdf_path,3600):{data:null};
 return <main className={styles.page}><aside className={styles.sidebar}><Link href="/" className={styles.brand}><span>V</span> VIDYORA<span className={styles.dot}>.</span></Link><div className={styles.sideLabel}>ADMINISTRATION</div><nav className={styles.nav}><Link href="/dashboard" className={styles.navLink}><ArrowLeft size={18}/>Overview</Link><Link href="/dashboard/courses" className={styles.activeNav}><FileText size={18}/>Course review</Link><Link href="/dashboard/payment-requests" className={styles.navLink}>Payment requests</Link><Link href="/dashboard/withdrawals" className={styles.navLink}>Withdrawals</Link></nav></aside>
 <section className={styles.main}><header className={styles.topbar}><div><span className={styles.breadcrumb}>VIDYORA / ADMIN / COURSE</span><h1>Course PDF material</h1></div><span className={styles.rolePill}><ShieldCheck size={15}/>Administrator</span></header><div className={styles.content}><section className={styles.welcome}><div><span className={styles.eyebrow}>LEARNING MATERIAL</span><h2>{course.title}</h2><p>Upload the final PDF that enrolled learners will read inside VIDYORA.</p></div><div className={styles.welcomeIcon}><FileText size={27}/></div></section>
 <article className={styles.panel} style={{marginTop:18,maxWidth:760}}><div style={{display:'flex',justifyContent:'space-between',gap:12,flexWrap:'wrap',marginBottom:18}}><div><b>Publication status</b><p style={{margin:'5px 0',fontSize:11,color:'#718077'}}>{course.status} · {course.is_approved?'Approved':'Awaiting approval'}</p></div>{course.pdf_path&&signed?.signedUrl?<a href={signed.signedUrl} target="_blank" rel="noreferrer" className="text-link">View current PDF ↗</a>:<span style={{fontSize:11,color:'#a07836'}}>No PDF uploaded</span>}</div><CoursePdfUploadForm courseId={course.id}/></article>
 <div style={{marginTop:18}}><Link href="/dashboard/courses" className="text-link"><ArrowLeft size={15}/> Back to course review</Link></div>
 </div></section></main>;
}
