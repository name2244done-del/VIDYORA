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
  const courseId = crypto.randomUUID();
  const cover = formData.get('cover_image');
  let thumbnailPath: string | null = null;

  if (cover instanceof File && cover.size > 0) {
    if (role !== 'admin') throw new Error('Only administrators can upload course book covers.');
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(cover.type) || cover.size > 5 * 1024 * 1024) {
      throw new Error('Choose a JPG, PNG or WebP cover image up to 5 MB.');
    }
    const extension = cover.type === 'image/jpeg' ? 'jpg' : cover.type === 'image/png' ? 'png' : 'webp';
    thumbnailPath = `${courseId}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from('course-covers').upload(thumbnailPath, cover, {
      contentType: cover.type,
      cacheControl: '31536000',
      upsert: false,
    });
    if (uploadError) throw new Error(`Cover upload failed: ${uploadError.message}`);
  }

  const { error } = await supabase.from('courses').insert({
    id: courseId,
    instructor_id: user.id,
    category_id: category || null,
    title,
    slug,
    summary,
    description,
    level,
    language: language || 'English',
    price_inr: price,
    thumbnail_path: thumbnailPath,
    status: 'draft',
    is_approved: false,
  });
  if (error) {
    if (thumbnailPath) await supabase.storage.from('course-covers').remove([thumbnailPath]);
    throw new Error(error.message);
  }
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/my-courses');
  redirect('/dashboard/my-courses?created=1');
}


export async function updateCourse(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || await currentRole(supabase, user.id) !== 'admin') throw new Error('Administrator access required.');

  const courseId = String(formData.get('course_id') ?? '');
  if (!/^[0-9a-f-]{36}$/i.test(courseId)) throw new Error('Invalid course.');
  const { data: existing, error: lookupError } = await supabase.from('courses')
    .select('id,slug,thumbnail_path').eq('id', courseId).maybeSingle();
  if (lookupError || !existing) throw new Error('Course not found.');

  const title = String(formData.get('title') ?? '').trim().slice(0, 120);
  const summary = String(formData.get('summary') ?? '').trim().slice(0, 240);
  const description = String(formData.get('description') ?? '').trim().slice(0, 12000);
  const level = String(formData.get('level') ?? '');
  const language = String(formData.get('language') ?? '').trim().slice(0, 40);
  const price = Number(formData.get('price_inr'));
  const category = String(formData.get('category_id') ?? '').trim();
  if (title.length < 4) throw new Error('Course title must be at least 4 characters.');
  if (!['Beginner', 'Intermediate', 'Advanced', 'All levels'].includes(level)) throw new Error('Choose a valid course level.');
  if (!Number.isFinite(price) || price < 0 || price > 1000000) throw new Error('Enter a valid course price.');

  const cover = formData.get('cover_image');
  let newThumbnailPath: string | null = null;
  if (cover instanceof File && cover.size > 0) {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(cover.type) || cover.size > 5 * 1024 * 1024) {
      throw new Error('Choose a JPG, PNG or WebP cover image up to 5 MB.');
    }
    const extension = cover.type === 'image/jpeg' ? 'jpg' : cover.type === 'image/png' ? 'png' : 'webp';
    newThumbnailPath = `${courseId}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from('course-covers').upload(newThumbnailPath, cover, {
      contentType: cover.type, cacheControl: '31536000', upsert: false,
    });
    if (uploadError) throw new Error(`Cover upload failed: ${uploadError.message}`);
  }

  const { error } = await supabase.from('courses').update({
    title, summary, description, level, language: language || 'English',
    price_inr: price, category_id: category || null,
    ...(newThumbnailPath ? { thumbnail_path: newThumbnailPath } : {}),
    updated_at: new Date().toISOString(),
  }).eq('id', courseId);
  if (error) {
    if (newThumbnailPath) await supabase.storage.from('course-covers').remove([newThumbnailPath]);
    throw new Error(error.message);
  }
  if (newThumbnailPath && existing.thumbnail_path) {
    await supabase.storage.from('course-covers').remove([existing.thumbnail_path]);
  }

  revalidatePath('/dashboard/courses');
  revalidatePath('/dashboard/admin');
  revalidatePath('/courses');
  revalidatePath(`/courses/${existing.slug}`);
  revalidatePath('/dashboard/my-courses');
  redirect(`/dashboard/courses/${courseId}/edit?saved=1`);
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


export async function approvePlanPayment(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || await currentRole(supabase, user.id) !== 'admin') throw new Error('Administrator access required.');
  const requestId = String(formData.get('request_id') ?? '');
  const confirmation = String(formData.get('confirm_approval') ?? '');
  if (!requestId) throw new Error('Missing payment request.');
  if (confirmation !== 'yes') throw new Error('Explicit approval confirmation is required.');
  const { error } = await supabase.rpc('admin_approve_plan_payment', { p_request_id: requestId });
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/payment-requests');
  revalidatePath('/dashboard/my-courses');
  revalidatePath('/dashboard/affiliate-dashboard');
  redirect('/dashboard/payment-requests?updated=approved');
}

export async function rejectPlanPayment(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || await currentRole(supabase, user.id) !== 'admin') throw new Error('Administrator access required.');
  const requestId = String(formData.get('request_id') ?? '');
  const note = String(formData.get('note') ?? '').trim().slice(0, 500);
  if (!requestId) throw new Error('Missing payment request.');
  const { error } = await supabase.rpc('admin_reject_plan_payment', { p_request_id: requestId, p_note: note || undefined });
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard/payment-requests');
  redirect('/dashboard/payment-requests?updated=rejected');
}

export async function requestAffiliatePayout(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth?next=/dashboard/withdraw');
  const amount = Number(formData.get('amount') ?? 0);
  const method = String(formData.get('payout_method') ?? '');
  const { error } = await supabase.rpc('request_affiliate_payout', {
    p_amount: amount,
    p_method: method,
    p_upi_id: String(formData.get('upi_id') ?? '').trim() || undefined,
    p_account_holder_name: String(formData.get('account_holder_name') ?? '').trim() || undefined,
    p_bank_account_number: String(formData.get('bank_account_number') ?? '').trim() || undefined,
    p_ifsc_code: String(formData.get('ifsc_code') ?? '').trim().toUpperCase() || undefined,
  });
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/wallet-transaction');
  revalidatePath('/dashboard/withdraw');
  redirect('/dashboard/wallet-transaction?withdrawal=requested');
}

export async function markPayoutPaid(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || await currentRole(supabase, user.id) !== 'admin') throw new Error('Administrator access required.');
  const requestId = String(formData.get('request_id') ?? '');
  const reference = String(formData.get('payment_reference') ?? '').trim();
  if (!requestId || !reference) throw new Error('A payment reference is required.');
  const { error } = await supabase.rpc('admin_mark_payout_paid', { p_request_id: requestId, p_reference: reference });
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard/withdrawals');
  revalidatePath('/dashboard/wallet-transaction');
  redirect('/dashboard/withdrawals?updated=paid');
}

export async function rejectPayout(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || await currentRole(supabase, user.id) !== 'admin') throw new Error('Administrator access required.');
  const requestId = String(formData.get('request_id') ?? '');
  const note = String(formData.get('note') ?? '').trim().slice(0, 500);
  if (!requestId) throw new Error('Missing withdrawal request.');
  const { error } = await supabase.rpc('admin_reject_payout', { p_request_id: requestId, p_note: note || undefined });
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard/withdrawals');
  revalidatePath('/dashboard/wallet-transaction');
  redirect('/dashboard/withdrawals?updated=rejected');
}

export async function updatePaymentSettings(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || await currentRole(supabase, user.id) !== 'admin') throw new Error('Administrator access required.');
  const payee_name = String(formData.get('payee_name') ?? '').trim().slice(0, 100);
  const upi_id = String(formData.get('upi_id') ?? '').trim().slice(0, 120);
  const qr_image_url = String(formData.get('qr_image_url') ?? '').trim().slice(0, 500);
  if (qr_image_url && !/^https:\/\//i.test(qr_image_url)) throw new Error('QR image URL must use HTTPS.');
  const { error } = await supabase.from('platform_payment_settings').update({
    payee_name, upi_id, qr_image_url, updated_by: user.id, updated_at: new Date().toISOString(),
  }).eq('singleton', true);
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard/payment-settings');
  revalidatePath('/checkout');
  redirect('/dashboard/payment-settings?saved=1');
}


export async function saveCoursePdfPath(courseId: string, pdfPath: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || await currentRole(supabase, user.id) !== 'admin') throw new Error('Administrator access required.');
  if (!courseId || !pdfPath.startsWith(`${courseId}/`) || pdfPath.length > 500) throw new Error('Invalid course PDF path.');
  const { data: signed, error: fileError } = await supabase.storage.from('course-materials').createSignedUrl(pdfPath, 60);
  if (fileError || !signed?.signedUrl) throw new Error('The uploaded PDF could not be verified.');
  const { data: course } = await supabase.from('courses').select('slug').eq('id', courseId).maybeSingle();
  if (!course) throw new Error('Course not found.');
  const { error } = await supabase.from('courses').update({ pdf_path: pdfPath, updated_at: new Date().toISOString() }).eq('id', courseId);
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard/courses');
  revalidatePath(`/dashboard/courses/${courseId}/pdf`);
  revalidatePath(`/courses/${course.slug}`);
  return { success: true };
}

export async function createMembershipPlan(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || await currentRole(supabase, user.id) !== 'admin') throw new Error('Administrator access required.');
  const price = Number(formData.get('price_inr'));
  const courseCount = Number(formData.get('course_count'));
  const affiliatePercent = Number(formData.get('affiliate_percent') ?? 70);
  if (!Number.isFinite(price) || price < 1 || price > 1000000) throw new Error('Enter a valid plan price.');
  if (!Number.isInteger(courseCount) || courseCount < 1 || courseCount > 500) throw new Error('Course count must be between 1 and 500.');
  if (!Number.isFinite(affiliatePercent) || affiliatePercent < 0 || affiliatePercent > 100) throw new Error('Affiliate commission must be between 0 and 100%.');
  const { data: existingPrice } = await supabase.from('premium_packages').select('id').eq('price_inr', price).maybeSingle();
  if (existingPrice) redirect('/dashboard/membership-plans?error=duplicate-price');
  const vidyoraPercent = 100 - affiliatePercent;
  const { error } = await supabase.from('premium_packages').insert({
    price_inr: price, course_count: courseCount,
    affiliate_percent: affiliatePercent, vidyora_percent: vidyoraPercent,
    active: formData.get('active') === 'on',
    updated_at: new Date().toISOString(),
  });
  if (error?.code === '23505') redirect('/dashboard/membership-plans?error=duplicate-price');
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard/membership-plans');
  revalidatePath('/plans');
  revalidatePath('/dashboard/admin');
  redirect('/dashboard/membership-plans?created=1');
}

export async function updateMembershipPlan(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || await currentRole(supabase, user.id) !== 'admin') throw new Error('Administrator access required.');
  const id = String(formData.get('plan_id') ?? '');
  const price = Number(formData.get('price_inr'));
  const courseCount = Number(formData.get('course_count'));
  const affiliatePercent = Number(formData.get('affiliate_percent'));
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error('Invalid membership plan.');
  if (!Number.isFinite(price) || price < 1 || price > 1000000) throw new Error('Enter a valid plan price.');
  if (!Number.isInteger(courseCount) || courseCount < 1 || courseCount > 500) throw new Error('Course count must be between 1 and 500.');
  if (!Number.isFinite(affiliatePercent) || affiliatePercent < 0 || affiliatePercent > 100) throw new Error('Affiliate commission must be between 0 and 100%.');
  const { data: existingPrice } = await supabase.from('premium_packages').select('id').eq('price_inr', price).neq('id', id).maybeSingle();
  if (existingPrice) redirect('/dashboard/membership-plans?error=duplicate-price');
  const vidyoraPercent = 100 - affiliatePercent;
  const { error } = await supabase.from('premium_packages').update({
    price_inr: price, course_count: courseCount,
    affiliate_percent: affiliatePercent, vidyora_percent: vidyoraPercent,
    active: formData.get('active') === 'on',
    updated_at: new Date().toISOString(),
  }).eq('id', id);
  if (error?.code === '23505') redirect('/dashboard/membership-plans?error=duplicate-price');
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard/membership-plans');
  revalidatePath('/plans');
  revalidatePath('/dashboard/admin');
  redirect('/dashboard/membership-plans?updated=1');
}

