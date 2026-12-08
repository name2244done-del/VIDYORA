'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { saveCoursePdfPath } from '../../../actions';

export default function CoursePdfUploadForm({ courseId }: { courseId: string }) {
  const router=useRouter();
  const [file,setFile]=useState<File|null>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');

  function onFileChange(event:ChangeEvent<HTMLInputElement>){
    const chosen=event.target.files?.[0]??null;
    if(chosen && (chosen.type!=='application/pdf' || chosen.size>50*1024*1024)){
      setFile(null);
      setMessage('Choose a PDF file up to 50 MB.');
      return;
    }
    setFile(chosen);
    setMessage('');
  }

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!file){setMessage('Choose a PDF file first.');return;}
    setBusy(true);setMessage('');
    try{
      const safeName=file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g,'-').slice(0,90);
      const path=`${courseId}/${crypto.randomUUID()}-${safeName}`;
      const supabase=createClient();
      const {error}=await supabase.storage.from('course-materials').upload(path,file,{contentType:'application/pdf',upsert:false});
      if(error) throw error;
      await saveCoursePdfPath(courseId,path);
      setMessage('PDF uploaded successfully.');
      setFile(null);
      router.refresh();
    }catch(error){
      setMessage(error instanceof Error?error.message:'Upload failed. Please try again.');
    }finally{setBusy(false);}
  }

  return <form onSubmit={submit} style={{display:'grid',gap:13}}>
    <label style={{display:'grid',gap:7,fontSize:12,fontWeight:700,color:'#52685a'}}>Course PDF<input type="file" accept="application/pdf,.pdf" onChange={onFileChange} style={{padding:12,border:'1px solid #dce4da',borderRadius:8,background:'#fff'}}/></label>
    {file&&<p style={{margin:0,fontSize:11,color:'#718077'}}>{file.name} · {(file.size/1024/1024).toFixed(1)} MB</p>}
    <button type="submit" disabled={busy||!file} className="btn" style={{justifySelf:'start',opacity:busy||!file?0.55:1}}>{busy?'Uploading…':'Upload / Replace PDF'}</button>
    {message&&<p role="status" style={{margin:0,fontSize:12,color:message.includes('successfully')?'#47734b':'#9b4b40'}}>{message}</p>}
  </form>;
}
