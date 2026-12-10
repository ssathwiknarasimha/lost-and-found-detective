import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const ITEM_CATEGORIES = [
  'Electronics',
  'Identity Cards',
  'Wallets and Money',
  'Books and Stationery',
  'Bags',
  'Clothing',
  'Watches and Accessories',
  'Keys',
  'Jewellery',
  'Other',
];

export function statusColor(status: string): string {
  switch (status) {
    case 'RECOVERED':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case 'CLAIM APPROVED':
      return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
    case 'MATCH IDENTIFIED':
      return 'bg-blue-500/15 text-blue-300 border-blue-500/30';
    case 'CLAIM PENDING':
    case 'VERIFICATION IN PROGRESS':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    case 'ADMIN REVIEW':
      return 'bg-purple-500/15 text-purple-300 border-purple-500/30';
    case 'CLAIM REJECTED':
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    case 'FOUND':
      return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
    default:
      return 'bg-slate-700/40 text-slate-300 border-slate-600/40';
  }
}

export function scoreColor(score: number): string {
  if (score >= 85) return 'text-emerald-400';
  if (score >= 65) return 'text-sky-400';
  if (score >= 40) return 'text-amber-400';
  return 'text-slate-400';
}
