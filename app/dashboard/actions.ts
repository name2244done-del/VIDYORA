'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Tables } from '@/types/database.types';

async function currentRole(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const { data } = await supabase.from('user_roles').select('role').eq('user_id', userId);
  const roleRows = (data ?? []) as unknown as Pick<Tables<'user_roles'>, 'role'>[];
  const roles = roleRows.map((row) => row.role.toLowerCase());
  return roles.includes('admin') ? 'admin' : roles.includes('course_owner') ? 'course_owner' : roles.includes('affiliate') ? 'affiliate' : 'student';
}

export async function updateProfile(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth?next=/dashboard/profile');

  const full_name = String(formData.get('full_name') ?? '').trim().slice(0, 80);
  const bio = String(formData.get('bio') ?? '').trim().slice(0, 500);
  const websiteInput = String(formData.get('website') ?? '').trim().slice(0, 200);
  let website: string | null = null;
  if (websiteInput) {
    let parsed: URL;
    try { parsed = new URL(websiteInput); } catch { throw new Error('Enter a valid website URL including https://'); }
    if (!['https:', 'http:'].includes(parsed.protocol)) throw new Error('Website must use http or https.');
    website = parsed.toString();
  }

  const { error } = await supabase.from('profiles').update({
    full_name: full_name || null,
    bio: bio || null,
    website,
    updated_at: new Date().toISOString(),
  }).eq('id', user.id);
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/profile');
  redirect('/dashboard/profile?saved=1');
}

export async function createCourse(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth?next=/dashboard/my-courses/new');

  const role = await currentRole(supabase, user.id);
  if (!['admin', 'course_owner'].includes(role)) throw new Error('Only approved course owners can create courses.');

  const title = String(formData.get('title') ?? '').trim().slice(0, 120);
  const summary = String(formData.get('summary') ?? '').trim().slice(0, 240);
  const description = String(formData.get('description') ?? '').trim().slice(0, 12000);
  const level = String(formData.get('level') ?? 'Beginner');
  const language = String(formData.get('language') ?? 'English').trim().slice(0, 40);
  const price = Number(formData.get('price_inr') ?? 0);
  const category = String(formData.get('category_id') ?? '').trim();

  if (title.length < 4) throw new Error('Course title must be at least 4 characters.');
  if (!['Beginner', 'Intermediate', 'Advanced', 'All levels'].includes(level)) throw new Error('Choose a valid course level.');
  if (!Number.isFinite(price) || price < 0 || price > 1000000) throw new Error('Enter a valid course price.');
  const slugBase = title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70) || 'course';
  const slug = `${slugBase}-${crypto.randomUUID().slice(0, 8)}`;

  const { error } = await supabase.from('courses').insert({
    instructor_id: user.id,
    category_id: category || null,
    title,
    slug,
    summary,
    description,
    level,
    language: language || 'English',
    price_inr: price,
    status: 'draft',
    is_approved: false,
  });
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/my-courses');
  redirect('/dashboard/my-courses?created=1');
}

export async function reviewCourse(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth?next=/dashboard/courses');

  const role = await currentRole(supabase, user.id);
  if (role !== 'admin') throw new Error('Administrator access required.');

  const courseId = String(formData.get('course_id') ?? '');
  const decision = String(formData.get('decision') ?? '');
  if (!courseId || !['approve', 'return'].includes(decision)) throw new Error('Invalid course review request.');

  const approved = decision === 'approve';
  const { error } = await supabase.from('courses').update({
    is_approved: approved,
    status: approved ? 'published' : 'draft',
    published_at: approved ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  }).eq('id', courseId);
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/courses');
  revalidatePath('/courses');
  redirect('/dashboard/courses?reviewed=1');
}

export async function setAccountRole(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth?next=/dashboard/users');
  if (await currentRole(supabase, user.id) !== 'admin') throw new Error('Administrator access required.');

  const targetId = String(formData.get('user_id') ?? '');
  const role = String(formData.get('role') ?? '');
  if (!targetId || !['student', 'course_owner', 'affiliate'].includes(role)) throw new Error('Invalid account role.');
  if (targetId === user.id) throw new Error('You cannot change your own administrator account.');

  const { data: existing } = await supabase.from('user_roles').select('id,role').eq('user_id', targetId);
  const existingRows = (existing ?? []) as unknown as Pick<Tables<'user_roles'>, 'id' | 'role'>[];
  if (existingRows.some((item) => item.role.toLowerCase() === 'admin')) throw new Error('Administrator accounts must be changed through a separate verified process.');

  if (existing?.length) {
    const { error } = await supabase.from('user_roles').update({ role }).eq('user_id', targetId);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from('user_roles').insert({ user_id: targetId, role });
    if (error) throw new Error(error.message);
  }
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/users');
  redirect('/dashboard/users?role-updated=1');
}
