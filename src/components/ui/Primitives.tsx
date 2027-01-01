import React, { useId, useState } from 'react';
import { cn } from '../../lib/utils';
import { X } from 'lucide-react';

export const Card: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { padded?: boolean; tilt?: boolean }
> = ({ className, padded = true, tilt = false, onMouseMove, onMouseLeave, style, ...props }) => {
  const [transform, setTransform] = useState<string>('');

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (tilt && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const rect = e.currentTarget.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rx = (0.5 - py) * 7.5;
      const ry = (px - 0.5) * 7.5;
      setTransform(`perspective(950px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(4px)`);
    }
    onMouseMove?.(e);
  };

  const handleLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    if (tilt) setTransform('');
    onMouseLeave?.(e);
  };

  return (
    <div
      className={cn(
        'rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] shadow-[0_8px_24px_-16px_rgba(15,23,42,0.18)]',
        padded && 'p-5',
        tilt && 'card-3d',
        className
      )}
      style={tilt ? { ...style, transform: transform || undefined } : style}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      {...props}
    />
  );
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...props
}) => {
  const variants = {
    primary: 'btn-gradient-primary border border-transparent',
    secondary:
      'bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--border-color)] border border-transparent',
    outline:
      'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/60',
    ghost:
      'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] border border-transparent',
    danger: 'bg-gradient-to-r from-rose-600 to-orange-500 text-white hover:brightness-110 border border-transparent',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs min-h-[34px]',
    md: 'px-4 py-2 text-sm min-h-[40px]',
    lg: 'px-5 py-2.5 text-sm font-semibold min-h-[44px]',
    icon: 'p-2 min-h-[40px] min-w-[40px] justify-center',
  };
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center gap-2 rounded-xl font-medium transition-all duration-200 whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
};

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({ className, ...props }) => (
  <input
    className={cn(
      'w-full rounded-xl border border-[var(--border-strong)]/80 bg-[var(--bg-surface-solid)] dark:bg-slate-900/75 px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/75 hover:border-[var(--accent)]/55 focus:border-[var(--accent)] focus:outline-none focus:ring-4 focus:ring-[var(--accent)]/15 transition-all duration-200 min-h-[42px] disabled:opacity-60 disabled:cursor-not-allowed',
      className
    )}
    {...props}
  />
);

export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({ className, children, ...props }) => (
  <select
    className={cn(
      'w-full rounded-xl border border-[var(--border-strong)]/80 bg-[var(--bg-surface-solid)] dark:bg-slate-900/75 px-3.5 py-2 text-sm text-[var(--text-primary)] hover:border-[var(--accent)]/55 focus:border-[var(--accent)] focus:outline-none focus:ring-4 focus:ring-[var(--accent)]/15 transition-all duration-200 min-h-[42px] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed',
      className
    )}
    {...props}
  >
    {children}
  </select>
);

export const Label: React.FC<React.LabelHTMLAttributes<HTMLLabelElement>> = ({ className, ...props }) => (
  <label className={cn('block text-xs font-semibold text-[var(--text-secondary)] mb-1.5', className)} {...props} />
);

export const ProgressRing: React.FC<{
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  gradientColors?: [string, string];
  label?: string;
  sublabel?: string;
}> = ({ value, max, size = 112, strokeWidth = 9, color = 'var(--accent)', gradientColors, label, sublabel }) => {
  const gradId = useId().replace(/:/g, '');
  const radius = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * radius;
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const offset = circ * (1 - pct);
  const strokeRef = gradientColors ? `url(#ring-grad-${gradId})` : color;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90 drop-shadow-[0_4px_12px_rgba(13,148,104,0.22)]">
        {gradientColors && (
          <defs>
            <linearGradient id={`ring-grad-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={gradientColors[0]} />
              <stop offset="100%" stopColor={gradientColors[1]} />
            </linearGradient>
          </defs>
        )}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--bg-subtle)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeRef}
          strokeWidth={strokeWidth}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-1">
        {label !== undefined && (
          <span className="font-mono-num text-lg font-bold leading-tight text-[var(--text-primary)]">{label}</span>
        )}
        {sublabel && <span className="text-[11px] text-[var(--text-muted)] leading-tight mt-0.5">{sublabel}</span>}
      </div>
    </div>
  );
};

export const ProgressBar: React.FC<{
  value: number;
  max: number;
  color?: string;
  gradient?: string;
  height?: number;
  className?: string;
}> = ({ value, max, color = 'var(--accent)', gradient, height = 7, className }) => {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div
      className={cn('w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden', className)}
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-all duration-500 ease-out progress-fill-shimmer"
        style={{
          width: `${pct}%`,
          background: gradient || color,
        }}
      />
    </div>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, description, maxWidth = 'max-w-lg', children }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-[3px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          'w-full rounded-t-2xl sm:rounded-2xl bg-[var(--bg-surface-solid)] border border-[var(--border-color)] max-h-[90vh] flex flex-col overflow-hidden shadow-2xl',
          maxWidth
        )}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--border-color)] shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[var(--text-primary)] truncate">{title}</h2>
            {description && <p className="text-xs text-[var(--text-muted)] mt-0.5">{description}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[36px] min-w-[36px] rounded-lg inline-flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-10 px-4">
    <div className="w-11 h-11 rounded-xl bg-[var(--bg-subtle)] text-[var(--text-muted)] flex items-center justify-center mb-3">
      {icon}
    </div>
    <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
    <p className="text-xs text-[var(--text-muted)] max-w-xs mt-1">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const SegmentedTabs: React.FC<{
  options: Array<{ value: string; label: string }>;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}> = ({ options, value, onChange, className }) => (
  <div className={cn('inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] overflow-x-auto max-w-full', className)}>
    {options.map((opt) => {
      const active = opt.value === value;
      return (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={cn(
            'px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer min-h-[32px]',
            active
              ? 'bg-[var(--bg-surface-solid)] text-[var(--text-primary)] border border-[var(--border-color)] shadow-sm'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          )}
        >
          {opt.label}
        </button>
      );
    })}
  </div>
);

export const Toast: React.FC<{ message: string | null; onDismiss: () => void }> = ({ message, onDismiss }) => {
  if (!message) return null;
  return (
    <div
      className="fixed bottom-20 lg:bottom-6 right-4 z-50 max-w-sm rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-3 text-sm font-medium flex items-center gap-3 shadow-xl border border-slate-700 dark:border-slate-300"
      role="status"
      aria-live="polite"
    >
      <span className="flex-1">{message}</span>
      <button
        onClick={onDismiss}
        aria-label="Dismiss message"
        className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
