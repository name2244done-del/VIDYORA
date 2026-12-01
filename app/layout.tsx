import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'VIDYORA — Learn. Create. Earn.', description: 'A learning and creator marketplace for courses, instructors and affiliates.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
