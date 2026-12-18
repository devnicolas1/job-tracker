'use client';

import type { Route } from 'next';
import { useRouter } from 'next/navigation';

import { ConfirmButton } from '@/ui/confirm-button';

import { deleteJobAction } from '../actions';

export function DeleteJobButton({
  jobId,
  returnTo = '/jobs',
}: {
  jobId: string;
  returnTo?: Route;
}) {
  const router = useRouter();
  return (
    <ConfirmButton
      size="sm"
      onConfirm={async () => {
        const result = await deleteJobAction(jobId);
        if (result.status === 'success') router.push(returnTo);
      }}
    />
  );
}
