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

  if (!planId || !referralCode || customerName.length < 2 || !/^[0-9+() -]{8,20}$/.test(mobileNumber) || transactionId.length < 4) {
    throw new Error('Please enter valid name, mobile number and transaction ID.');
  }

  const { data, error } = await supabase.from('plan_payment_requests').insert({
    plan_id: planId,
    amount_inr: 1,
    customer_name: customerName,
    mobile_number: mobileNumber,
    transaction_id: transactionId,
    referral_code: referralCode,
  }).select('request_token').single();

  if (error || !data) throw new Error(error?.message ?? 'Your payment request could not be submitted.');
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const { error: attachError } = await supabase.rpc('attach_plan_payment_request', { p_request_token: data.request_token });
    if (attachError) throw new Error(attachError.message);
    redirect('/dashboard/my-plan?request=submitted');
  }
  redirect(`/auth?ref=${encodeURIComponent(referralCode)}&request=${encodeURIComponent(data.request_token)}`);
}
