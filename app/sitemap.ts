import type { MetadataRoute } from 'next';
import { createClient } from '@/lib/supabase/server';

const SITE_URL = 'https://vidyora-jade.vercel.app';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/courses`, changeFrequency: 'daily', priority: 0.9 },
  ];

  try {
    const supabase = await createClient();
    const { data: courses, error } = await supabase
      .from('courses')
      .select('slug,published_at,updated_at')
      .eq('status', 'published')
      .eq('is_approved', true);

    if (error || !courses) return staticPages;

    const coursePages: MetadataRoute.Sitemap = courses
      .filter((course) => Boolean(course.slug))
      .map((course) => ({
        url: `${SITE_URL}/courses/${encodeURIComponent(course.slug)}`,
        lastModified: course.updated_at || course.published_at || undefined,
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      }));

    return [...staticPages, ...coursePages];
  } catch {
    return staticPages;
  }
}
