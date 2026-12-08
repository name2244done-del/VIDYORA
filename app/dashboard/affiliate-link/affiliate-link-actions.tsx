'use client';

import { useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';

export default function AffiliateLinkActions({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const field = document.createElement('textarea');
      field.value = url;
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      const ok = document.execCommand('copy');
      field.remove();
      setCopied(ok);
      window.setTimeout(() => setCopied(false), 2200);
    }
  }
  async function shareLink() {
    if (navigator.share) {
      try { await navigator.share({ title: 'Learn with VIDYORA', text: 'Join VIDYORA using my referral link:', url }); }
      catch (error) { if (error instanceof Error && error.name !== 'AbortError') await copyLink(); }
    } else {
      await copyLink();
    }
  }
  return <div className="affiliate-action-buttons">
    <button type="button" className="affiliate-copy-button" onClick={copyLink}>{copied ? <Check size={16}/> : <Copy size={16}/>} {copied ? 'Copied!' : 'Copy link'}</button>
    <button type="button" className="affiliate-share-button" onClick={shareLink}><Share2 size={16}/> Share</button>
  </div>;
}
