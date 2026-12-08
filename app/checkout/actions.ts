'use server';

import { redirect } from 'next/navigation';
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

  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const { error: attachError } = await supabase.rpc('attach_plan_payment_request', { p_request_token: safeRequestToken });
    if (attachError) redirect(`/auth?ref=${encodeURIComponent(referralCode)}&request=${encodeURIComponent(safeRequestToken)}`);
    redirect('/dashboard/my-plan?request=submitted');
  }
  redirect(`/auth?ref=${encodeURIComponent(referralCode)}&request=${encodeURIComponent(safeRequestToken)}`);
}
