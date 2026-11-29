'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

type AccentStrip = 'none' | 'red' | 'yellow' | 'teal' | 'orange';

const STRIP_COLORS: Record<AccentStrip, string> = {
  none: '',
  red: 'border-t-[3px] border-t-[#CB333B]',
  yellow: 'border-t-[3px] border-t-[#F0B323]',
  teal: 'border-t-[3px] border-t-[#00A3AD]',
  orange: 'border-t-[3px] border-t-[#F68D2E]',
};

export function Card({
  className,
  accentStrip = 'none',
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { accentStrip?: AccentStrip }) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-gray-100 bg-white shadow-sm transition-shadow hover:shadow-md',
        STRIP_COLORS[accentStrip],
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col gap-1 border-b border-gray-100 px-4 py-3.5 sm:px-5 sm:py-4', className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn('font-heading text-base font-semibold text-[#53565A] sm:text-lg', className)} {...props} />;
}

export function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-xs font-light text-[#53565A]/80 sm:font-normal', className)} {...props} />;
}

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-4 sm:p-5', className)} {...props} />;
}

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'red' | 'yellow' | 'teal' | 'orange' | 'emerald' | 'amber' | 'crimson' | 'slate' | 'royal' | 'gold';
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  const styles: Record<NonNullable<BadgeProps['variant']>, string> = {
    default: 'bg-[#F5F5F3] text-[#53565A] border-gray-200',
    red: 'bg-[#CB333B]/10 text-[#CB333B] border-[#CB333B]/25',
    royal: 'bg-[#CB333B] text-white border-[#CB333B]',
    yellow: 'bg-[#F0B323]/20 text-[#7A5800] border-[#F0B323]/50',
    gold: 'bg-[#F0B323]/20 text-[#7A5800] border-[#F0B323]/50',
    teal: 'bg-[#00A3AD]/10 text-[#00777F] border-[#00A3AD]/30',
    orange: 'bg-[#F68D2E]/15 text-[#A85307] border-[#F68D2E]/35',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    crimson: 'bg-red-50 text-[#CB333B] border-red-200',
    slate: 'bg-[#F5F5F3] text-[#53565A] border-gray-200',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        styles[variant],
        className
      )}
      {...props}
    />
  );
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'gold' | 'outline' | 'ghost' | 'danger' | 'emerald' | 'teal';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}: ButtonProps) {
  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary: 'bg-[#CB333B] text-white hover:bg-[#B02A31] shadow-sm hover:shadow',
    gold: 'bg-[#F0B323] text-slate-900 hover:bg-[#D89E1A] font-medium shadow-sm',
    outline: 'border-2 border-[#CB333B] bg-white text-[#CB333B] hover:bg-red-50',
    ghost: 'text-[#53565A] hover:bg-[#F5F5F3] hover:text-[#CB333B]',
    danger: 'bg-[#CB333B] text-white hover:bg-[#9E242B]',
    emerald: 'bg-[#00A3AD] text-white hover:bg-[#00868F]',
    teal: 'bg-[#00A3AD] text-white hover:bg-[#00868F]',
  };
  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'h-9 px-3.5 text-xs rounded-full',
    md: 'min-h-[42px] px-5 py-2 text-sm rounded-full',
    lg: 'min-h-[48px] px-6 py-2.5 text-sm rounded-full',
  };
  return (
    <button
      type={type}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-2 font-medium transition-all disabled:cursor-not-allowed disabled:opacity-50',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'min-h-[42px] w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm text-[#53565A] placeholder:text-gray-400 focus:border-[#CB333B] focus:outline-none focus:ring-2 focus:ring-[#CB333B]/15',
        className
      )}
      {...props}
    />
  );
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'min-h-[42px] w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm text-[#53565A] focus:border-[#CB333B] focus:outline-none focus:ring-2 focus:ring-[#CB333B]/15',
        className
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-[#53565A] placeholder:text-gray-400 focus:border-[#CB333B] focus:outline-none focus:ring-2 focus:ring-[#CB333B]/15',
        className
      )}
      {...props}
    />
  );
}

export function WwmeWatermark({ className }: { className?: string }) {
  return (
    <img
      src="/logos/WWME_Vertical_Logo_RGB_English.png"
      alt=""
      aria-hidden="true"
      className={cn('pointer-events-none select-none object-contain opacity-[0.07]', className)}
    />
  );
}

export function StatCard({
  label,
  value,
  subtext,
  icon,
  accent = 'red',
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  accent?: 'red' | 'yellow' | 'teal' | 'orange' | 'royal' | 'gold' | 'emerald' | 'amber' | 'crimson';
}) {
  const iconBg: Record<string, string> = {
    red: 'bg-[#CB333B]/10 text-[#CB333B]',
    royal: 'bg-[#CB333B]/10 text-[#CB333B]',
    crimson: 'bg-[#CB333B]/10 text-[#CB333B]',
    yellow: 'bg-[#F0B323]/20 text-[#9A7000]',
    gold: 'bg-[#F0B323]/20 text-[#9A7000]',
    teal: 'bg-[#00A3AD]/12 text-[#00A3AD]',
    emerald: 'bg-[#00A3AD]/12 text-[#00A3AD]',
    orange: 'bg-[#F68D2E]/15 text-[#D0690D]',
    amber: 'bg-[#F68D2E]/15 text-[#D0690D]',
  };
  const stripMap: Record<string, AccentStrip> = {
    red: 'red',
    royal: 'red',
    crimson: 'red',
    yellow: 'yellow',
    gold: 'yellow',
    teal: 'teal',
    emerald: 'teal',
    orange: 'orange',
    amber: 'orange',
  };
  return (
    <Card accentStrip={stripMap[accent]} className="h-full p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-[#53565A]/75 truncate">{label}</p>
          <p className="mt-1.5 font-heading text-2xl font-semibold text-slate-800 tabular-nums">{value}</p>
          {subtext && <p className="mt-1 text-xs font-light text-[#53565A]/80 sm:font-normal break-words">{subtext}</p>}
        </div>
        <div className={cn('flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl', iconBg[accent])}>
          {icon}
        </div>
      </div>
    </Card>
  );
}
