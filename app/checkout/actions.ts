'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export async function submitPlanPaymentRequest(formData: FormData) {
  const supabase = await createClient();
  const planId = String(formData.get('plan_id') ?? '').trim();
  const referralCode = String(formData.get('referral_code') ?? '').trim().toUpperCase();
  const customerName = String(formData.get('customer_name') ?? '').trim().slice(0, 100);
  const mobileNumber = String(formData.get('mobile_number') ?? '').trim().slice(0, 20);
  const transactionId = String(formData.get('transaction_id') ?? '').trim().slice(0, 120);

  const backToCheckout = (message: string): never => redirect(`/checkout?plan=${encodeURIComponent(planId)}&ref=${encodeURIComponent(referralCode)}&error=${encodeURIComponent(message)}`);
  if (!planId || !referralCode || customerName.length < 2 || !/^[0-9+() -]{8,20}$/.test(mobileNumber) || transactionId.length < 4) {
    backToCheckout('invalid-details');
  }

  const { data: requestToken, error } = await supabase.rpc('submit_plan_payment_request', {
    p_plan_id: planId,
    p_referral_code: referralCode,
    p_customer_name: customerName,
    p_mobile_number: mobileNumber,
    p_transaction_id: transactionId,
  });

  if (error) backToCheckout('submit-failed');
  if (requestToken === null) backToCheckout('submit-failed');
  const safeRequestToken = String(requestToken);

  // Never attach a newly submitted payment request to whichever account happens
  // to be signed in on this browser (for example, the site owner's admin session).
  // Force an explicit signup/login for the actual purchaser, then link the request
  // from the auth page after that person authenticates.
  const { error: signOutError } = await supabase.auth.signOut();
  if (signOutError) backToCheckout('session-reset-failed');
  redirect(`/auth?ref=${encodeURIComponent(referralCode)}&request=${encodeURIComponent(safeRequestToken)}`);
}


export async function submitPlanUpgradeRequest(formData: FormData) {
  const supabase = await createClient();
  const planId = String(formData.get('plan_id') ?? '').trim();
  const customerName = String(formData.get('customer_name') ?? '').trim().slice(0, 100);
  const mobileNumber = String(formData.get('mobile_number') ?? '').trim().slice(0, 20);
  const transactionId = String(formData.get('transaction_id') ?? '').trim().slice(0, 120);
  if (!planId || !/^[0-9a-f-]{36}$/i.test(planId)) redirect('/dashboard/upgrade?error=invalid-plan');
  if (customerName.length < 2 || !/^[0-9+() -]{8,20}$/.test(mobileNumber) || transactionId.length < 4) {
    redirect(`/dashboard/upgrade-checkout?plan=${encodeURIComponent(planId)}&error=invalid-details`);
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth?next=/dashboard/my-plan');
  const { data: requestToken, error } = await supabase.rpc('submit_plan_upgrade_request', {
    p_plan_id: planId,
    p_customer_name: customerName,
    p_mobile_number: mobileNumber,
    p_transaction_id: transactionId,
  });
  if (error || !requestToken) {
    const message = encodeURIComponent(error?.message || 'Could not submit upgrade request.');
    redirect(`/dashboard/upgrade-checkout?plan=${encodeURIComponent(planId)}&error=${message}`);
  }
  revalidatePath('/dashboard/my-plan');
  revalidatePath('/dashboard/payment-requests');
  redirect('/dashboard/my-plan?upgrade=requested');
}
