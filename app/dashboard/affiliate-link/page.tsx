import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowUpRight, Link as LinkIcon } from 'lucide-react';
import AffiliateLinkActions from './affiliate-link-actions';
import { createClient } from '@/lib/supabase/server';
import styles from '../dashboard.module.css';

export const metadata={title:'Affiliate Link | VIDYORA'};

export default async function AffiliateLinkPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect('/auth?next=/dashboard/affiliate-link');
 const {data:affiliate}=await supabase.from('affiliate_profiles').select('referral_code,status').eq('user_id',user.id).maybeSingle();
 const {data:links}=affiliate?.status==='approved'?await supabase.from('affiliate_links').select('code,active,created_at').eq('affiliate_id',user.id).eq('active',true).order('created_at',{ascending:false}):{data:[] as {code:string;active:boolean;created_at:string}[]};
 return <main className={styles.page}><aside className={styles.sidebar}><Link href="/" className={styles.brand}><span>V</span> VIDYORA<span className={styles.dot}>.</span></Link><div className={styles.sideLabel}>WORKSPACE</div><nav className={styles.nav}><Link href="/dashboard/my-courses" className={styles.navLink}>My Courses</Link><Link href="/dashboard/affiliate-dashboard" className={styles.navLink}>Affiliate Dashboard</Link><Link href="/dashboard/profile" className={styles.navLink}>My Profile</Link><Link href="/dashboard/affiliate-link" className={styles.activeNav}><LinkIcon size={18}/>Affiliate Link</Link><Link href="/dashboard/my-plan" className={styles.navLink}>My Plan</Link><Link href="/dashboard/wallet-transaction" className={styles.navLink}>Wallet Transaction</Link></nav></aside><section className={styles.main}><header className={styles.topbar}><div><span className={styles.breadcrumb}>VIDYORA / AFFILIATE</span><h1>Affiliate Link</h1></div></header><div className={styles.content}><section className={styles.welcome}><div><span className={styles.eyebrow}>YOUR REFERRAL LINK</span><h2>Invite people to learn with VIDYORA.</h2><p>Share your personal link. You earn 70% on every eligible plan purchase made through your referral after admin approval.</p></div><div className={styles.welcomeIcon}><LinkIcon size={27}/></div></section>
 {affiliate?.status==='approved' && links?.length ? <div style={{display:'grid',gap:14,marginTop:18}}>{links.map(l=><article className={styles.panel} key={l.code}><span className={styles.eyebrow}>ACTIVE AFFILIATE LINK</span><h3 style={{overflowWrap:'anywhere'}}>https://vidyora-jade.vercel.app/r/{l.code}</h3><div className="affiliate-link-actions"><a className="text-link" href={`https://vidyora-jade.vercel.app/r/${l.code}`} target="_blank" rel="noreferrer">Open referral link <ArrowUpRight size={15}/></a><AffiliateLinkActions url={`https://vidyora-jade.vercel.app/r/${l.code}`} /></div></article>)}</div>:<article className={styles.panel} style={{marginTop:18,padding:28,textAlign:'center'}}><p style={{fontSize:12,color:'#718077'}}>This section stays unavailable until your plan payment is approved. Your personal affiliate link will be generated automatically after activation.</p></article>}
 </div></section></main>;
}
