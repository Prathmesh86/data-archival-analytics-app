'use client';

import { api } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

type ArchiveResult = {
  eligibleCount: number;
  archivedCount: number;
  remainingEligible: number;
};

type DemoResult = {
  insertedCount: number;
};

export function ArchiveButton() {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState('Ready to move old records safely.');
  const [lastResult, setLastResult] = useState<ArchiveResult | null>(null);

  const archiveMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post('/archive-old-orders');
      return response.data.data as ArchiveResult;
    },
    onSuccess: (data) => {
      setLastResult(data);
      setMessage(
        data.archivedCount > 0
          ? `${data.archivedCount} old orders archived successfully.`
          : 'No old orders found now. Add demo old orders, then archive again.',
      );
      queryClient.invalidateQueries();
    },
    onError: () => setMessage('Archival failed. Please check backend, database and API URL.'),
  });

  const demoMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post('/demo-old-orders', { count: 25 });
      return response.data.data as DemoResult;
    },
    onSuccess: (data) => {
      setMessage(`${data.insertedCount} demo old orders added. Now click Archive Old Orders.`);
      queryClient.invalidateQueries();
    },
    onError: () => setMessage('Demo old orders could not be added. Please check backend logs.'),
  });

  const isBusy = archiveMutation.isPending || demoMutation.isPending;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
      <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-emerald-100 blur-2xl" />
      <div className="absolute -bottom-20 -left-20 h-44 w-44 rounded-full bg-indigo-100 blur-2xl" />

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <div className="mb-3 inline-flex rounded-full bg-slate-950 px-3 py-1 text-xs font-bold uppercase tracking-widest text-emerald-300">
            PostgreSQL Transaction Demo
          </div>
          <h2 className="text-2xl font-black tracking-tight text-slate-950">Data Archival Engine</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Moves orders older than 30 days from <b>orders</b> to <b>orders_archive</b> using one safe transaction.
            If no old data is available, create demo old orders and test the archival flow instantly.
          </p>
          <p className="mt-3 text-sm font-bold text-slate-800">{message}</p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-900 transition hover:-translate-y-0.5 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isBusy}
            onClick={() => demoMutation.mutate()}
          >
            {demoMutation.isPending ? 'Adding...' : 'Add Demo Old Orders'}
          </button>
          <button className="btn px-5 py-3" disabled={isBusy} onClick={() => archiveMutation.mutate()}>
            {archiveMutation.isPending ? 'Archiving...' : 'Archive Old Orders'}
          </button>
        </div>
      </div>

      <div className="relative mt-5 grid gap-3 md:grid-cols-3">
        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Eligible Before</p>
          <p className="mt-1 text-2xl font-black text-slate-950">{lastResult?.eligibleCount ?? '-'}</p>
        </div>
        <div className="rounded-2xl bg-emerald-50 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Archived Now</p>
          <p className="mt-1 text-2xl font-black text-emerald-800">{lastResult?.archivedCount ?? '-'}</p>
        </div>
        <div className="rounded-2xl bg-indigo-50 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">Remaining Old Orders</p>
          <p className="mt-1 text-2xl font-black text-indigo-800">{lastResult?.remainingEligible ?? '-'}</p>
        </div>
      </div>
    </div>
  );
}
