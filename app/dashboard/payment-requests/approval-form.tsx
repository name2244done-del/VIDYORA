'use client';

import type { ReactNode } from 'react';

type ApprovalFormProps = {
  action: (formData: FormData) => void | Promise<void>;
  requestId: string;
  customerName: string;
  children: ReactNode;
};

export default function ApprovalForm({ action, requestId, customerName, children }: ApprovalFormProps) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        const confirmed = window.confirm(
          `Manually approve the selected-plan payment request for ${customerName}? This will activate the plan, assign courses and credit the affiliate commission. Continue only after verifying the transaction.`
        );
        if (!confirmed) {
          event.preventDefault();
          return;
        }
        const confirmationField = event.currentTarget.elements.namedItem('confirm_approval') as HTMLInputElement | null;
        if (confirmationField) confirmationField.value = 'yes';
      }}
    >
      <input type="hidden" name="request_id" value={requestId} />
      <input type="hidden" name="confirm_approval" value="" />
      {children}
    </form>
  );
}
