import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Info,
  Loader2,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export type FormTone =
  | 'emerald'
  | 'teal'
  | 'blue'
  | 'sky'
  | 'indigo'
  | 'violet'
  | 'orange'
  | 'pink'
  | 'slate';

const TONE_MAP: Record<
  FormTone,
  { card: string; iconBg: string; border: string; accentText: string; badge: string }
> = {
  emerald: {
    card: 'from-emerald-500/[0.06] via-[var(--bg-surface)] to-teal-500/[0.04]',
    iconBg: 'from-emerald-500 to-teal-500 shadow-emerald-500/25',
    border: 'border-emerald-500/20 hover:border-emerald-500/35',
    accentText: 'text-emerald-700 dark:text-emerald-300',
    badge: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  },
  teal: {
    card: 'from-teal-500/[0.06] via-[var(--bg-surface)] to-cyan-500/[0.04]',
    iconBg: 'from-teal-500 to-cyan-500 shadow-teal-500/25',
    border: 'border-teal-500/20 hover:border-teal-500/35',
    accentText: 'text-teal-700 dark:text-teal-300',
    badge: 'bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/25',
  },
  blue: {
    card: 'from-blue-500/[0.06] via-[var(--bg-surface)] to-cyan-500/[0.04]',
    iconBg: 'from-blue-600 to-cyan-500 shadow-blue-500/25',
    border: 'border-blue-500/20 hover:border-blue-500/35',
    accentText: 'text-blue-700 dark:text-blue-300',
    badge: 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/25',
  },
  sky: {
    card: 'from-sky-500/[0.06] via-[var(--bg-surface)] to-blue-500/[0.04]',
    iconBg: 'from-sky-500 to-blue-500 shadow-sky-500/25',
    border: 'border-sky-500/20 hover:border-sky-500/35',
    accentText: 'text-sky-700 dark:text-sky-300',
    badge: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25',
  },
  indigo: {
    card: 'from-indigo-500/[0.06] via-[var(--bg-surface)] to-blue-500/[0.04]',
    iconBg: 'from-indigo-500 to-violet-500 shadow-indigo-500/25',
    border: 'border-indigo-500/20 hover:border-indigo-500/35',
    accentText: 'text-indigo-700 dark:text-indigo-300',
    badge: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/25',
  },
  violet: {
    card: 'from-violet-500/[0.06] via-[var(--bg-surface)] to-indigo-500/[0.04]',
    iconBg: 'from-violet-500 to-fuchsia-500 shadow-violet-500/25',
    border: 'border-violet-500/20 hover:border-violet-500/35',
    accentText: 'text-violet-700 dark:text-violet-300',
    badge: 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/25',
  },
  orange: {
    card: 'from-orange-500/[0.06] via-[var(--bg-surface)] to-amber-500/[0.04]',
    iconBg: 'from-orange-500 to-rose-500 shadow-orange-500/25',
    border: 'border-orange-500/20 hover:border-orange-500/35',
    accentText: 'text-orange-700 dark:text-orange-300',
    badge: 'bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/25',
  },
  pink: {
    card: 'from-pink-500/[0.06] via-[var(--bg-surface)] to-rose-500/[0.04]',
    iconBg: 'from-pink-500 to-rose-500 shadow-pink-500/25',
    border: 'border-pink-500/20 hover:border-pink-500/35',
    accentText: 'text-pink-700 dark:text-pink-300',
    badge: 'bg-pink-500/12 text-pink-700 dark:text-pink-300 border-pink-500/25',
  },
  slate: {
    card: 'from-slate-500/[0.04] via-[var(--bg-surface)] to-teal-500/[0.03]',
    iconBg: 'from-slate-600 to-slate-800 dark:from-slate-500 dark:to-teal-600 shadow-slate-500/20',
    border: 'border-[var(--border-color)] hover:border-[var(--border-strong)]',
    accentText: 'text-[var(--text-secondary)]',
    badge: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-color)]',
  },
};

export interface FormCardProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode;
  title?: string;
  description?: string;
  badge?: React.ReactNode;
  tone?: FormTone;
  padded?: boolean;
}

export const FormCard: React.FC<FormCardProps> = ({
  icon,
  title,
  description,
  badge,
  tone = 'emerald',
  padded = true,
  className,
  children,
  ...props
}) => {
  const styles = TONE_MAP[tone];
  return (
    <div
      className={cn(
        'rounded-3xl bg-gradient-to-br border shadow-[0_12px_32px_-20px_rgba(15,23,42,0.22)] dark:shadow-[0_14px_34px_-18px_rgba(0,0,0,0.55)] transition-colors duration-200',
        styles.card,
        styles.border,
        padded && 'p-5 sm:p-6',
        className
      )}
      {...props}
    >
      {(title || icon || badge) && (
        <div className="flex items-start justify-between gap-3 pb-4 mb-5 border-b border-[var(--border-color)]/80">
          <div className="flex items-start gap-3.5 min-w-0">
            {icon && (
              <div
                className={cn(
                  'w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br text-white flex items-center justify-center shrink-0 shadow-lg',
                  styles.iconBg
                )}
              >
                {icon}
              </div>
            )}
            <div className="min-w-0 pt-0.5">
              {title && (
                <h3 className="text-base font-bold tracking-tight text-[var(--text-primary)] leading-snug">
                  {title}
                </h3>
              )}
              {description && (
                <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
                  {description}
                </p>
              )}
            </div>
          </div>
          {badge && (
            <div
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-semibold font-mono-num shrink-0',
                styles.badge
              )}
            >
              {badge}
            </div>
          )}
        </div>
      )}
      {children}
    </div>
  );
};

export const FormSection: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description?: string;
  className?: string;
  children: React.ReactNode;
}> = ({ icon, title, description, className, children }) => (
  <div className={cn('space-y-3.5', className)}>
    <div className="flex items-start gap-2 pt-1">
      {icon && <span className="text-[var(--accent)] mt-0.5 shrink-0">{icon}</span>}
      <div className="min-w-0">
        <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          {title}
        </h4>
        {description && <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{description}</p>}
      </div>
    </div>
    {children}
  </div>
);

export interface FormFieldProps {
  htmlFor?: string;
  label: string;
  required?: boolean;
  optional?: boolean;
  badge?: React.ReactNode;
  hint?: string;
  error?: string | null;
  className?: string;
  children: React.ReactNode;
}

export const FormField: React.FC<FormFieldProps> = ({
  htmlFor,
  label,
  required,
  optional,
  badge,
  hint,
  error,
  className,
  children,
}) => (
  <div className={cn('space-y-1.5', className)}>
    <div className="flex items-center justify-between gap-2 min-h-[18px]">
      <label
        htmlFor={htmlFor}
        className="text-xs font-semibold text-[var(--text-secondary)] inline-flex items-center gap-1"
      >
        <span>{label}</span>
        {required && <span className="text-rose-500" aria-hidden="true">*</span>}
        {optional && (
          <span className="text-[10px] font-normal text-[var(--text-muted)]">(optional)</span>
        )}
      </label>
      {badge && (
        <span className="text-[10px] font-medium font-mono-num text-[var(--text-muted)] shrink-0">
          {badge}
        </span>
      )}
    </div>
    {children}
    {error ? (
      <p className="flex items-center gap-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{error}</span>
      </p>
    ) : hint ? (
      <p className="text-[11px] text-[var(--text-muted)] leading-snug">{hint}</p>
    ) : null}
  </div>
);

export interface FieldInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  leftIcon?: React.ReactNode;
  unit?: string;
  hasError?: boolean;
  numeric?: boolean;
}

export const FieldInput = React.forwardRef<HTMLInputElement, FieldInputProps>(
  ({ leftIcon, unit, hasError, numeric, type = 'text', className, ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = type === 'password';
    const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;
    const isNum = numeric || type === 'number';

    return (
      <div className="relative group flex items-center">
        {leftIcon && (
          <span
            className={cn(
              'pointer-events-none absolute left-3.5 flex items-center justify-center text-[var(--text-muted)] transition-colors duration-200 group-focus-within:text-[var(--accent)]',
              hasError && 'text-rose-500 group-focus-within:text-rose-500'
            )}
          >
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          type={resolvedType}
          className={cn(
            'w-full min-h-[44px] rounded-xl border bg-[var(--bg-surface-solid)] dark:bg-slate-900/75 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/75 transition-all duration-200',
            'border-[var(--border-strong)]/80 hover:border-[var(--accent)]/55',
            'focus:outline-none focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/15',
            'disabled:opacity-60 disabled:cursor-not-allowed',
            leftIcon ? 'pl-10' : 'pl-3.5',
            unit ? 'pr-16' : isPassword ? 'pr-11' : 'pr-3.5',
            isNum && 'font-mono-num',
            hasError &&
              'border-rose-400 dark:border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/15',
            className
          )}
          {...props}
        />
        {unit && !isPassword && (
          <span className="pointer-events-none absolute right-2.5 inline-flex items-center justify-center rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-color)] px-2 py-0.5 text-[11px] font-semibold font-mono-num text-[var(--text-secondary)]">
            {unit}
          </span>
        )}
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Hide passphrase' : 'Show passphrase'}
            className="absolute right-2 p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
    );
  }
);
FieldInput.displayName = 'FieldInput';

export interface FieldSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  leftIcon?: React.ReactNode;
  hasError?: boolean;
}

export const FieldSelect = React.forwardRef<HTMLSelectElement, FieldSelectProps>(
  ({ leftIcon, hasError, className, children, ...props }, ref) => (
    <div className="relative group flex items-center">
      {leftIcon && (
        <span className="pointer-events-none absolute left-3.5 flex items-center justify-center text-[var(--text-muted)] transition-colors duration-200 group-focus-within:text-[var(--accent)]">
          {leftIcon}
        </span>
      )}
      <select
        ref={ref}
        className={cn(
          'w-full min-h-[44px] appearance-none rounded-xl border bg-[var(--bg-surface-solid)] dark:bg-slate-900/75 text-sm text-[var(--text-primary)] transition-all duration-200 cursor-pointer',
          'border-[var(--border-strong)]/80 hover:border-[var(--accent)]/55',
          'focus:outline-none focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/15',
          'disabled:opacity-60 disabled:cursor-not-allowed',
          leftIcon ? 'pl-10' : 'pl-3.5',
          'pr-10',
          hasError && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15',
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3.5 w-4 h-4 text-[var(--text-muted)] group-focus-within:text-[var(--accent)] transition-colors" />
    </div>
  )
);
FieldSelect.displayName = 'FieldSelect';

export interface FieldTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const FieldTextarea = React.forwardRef<HTMLTextAreaElement, FieldTextareaProps>(
  ({ hasError, className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'w-full min-h-[84px] rounded-xl border bg-[var(--bg-surface-solid)] dark:bg-slate-900/75 px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/75 transition-all duration-200 resize-y',
        'border-[var(--border-strong)]/80 hover:border-[var(--accent)]/55',
        'focus:outline-none focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/15',
        hasError && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15',
        className
      )}
      {...props}
    />
  )
);
FieldTextarea.displayName = 'FieldTextarea';

export const FormToggle: React.FC<{
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  className?: string;
}> = ({ checked, onChange, label, description, className }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={cn(
      'w-full flex items-center justify-between gap-3 py-2.5 px-3 rounded-2xl border transition-all duration-200 text-left cursor-pointer',
      checked
        ? 'bg-[var(--accent-soft)]/50 border-[var(--accent)]/35'
        : 'bg-[var(--bg-surface-solid)]/60 border-[var(--border-color)] hover:border-[var(--border-strong)]',
      className
    )}
  >
    <div className="min-w-0">
      <div className="text-xs sm:text-sm font-medium text-[var(--text-primary)]">{label}</div>
      {description && <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{description}</div>}
    </div>
    <span
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors duration-200',
        checked ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500' : 'bg-slate-300 dark:bg-slate-700'
      )}
    >
      <span
        className={cn(
          'inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200',
          checked ? 'translate-x-5' : 'translate-x-0'
        )}
      />
    </span>
  </button>
);

export const FormAlert: React.FC<{
  variant: 'error' | 'success' | 'info' | 'warning';
  children: React.ReactNode;
  className?: string;
}> = ({ variant, children, className }) => {
  const styles = {
    error: 'bg-rose-50 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/70 text-rose-800 dark:text-rose-200',
    success:
      'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-200',
    warning:
      'bg-amber-50 dark:bg-amber-950/45 border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200',
    info: 'bg-sky-50 dark:bg-sky-950/45 border-sky-200 dark:border-sky-800/70 text-sky-900 dark:text-sky-200',
  };
  const Icon =
    variant === 'success' ? CheckCircle2 : variant === 'info' ? Info : AlertCircle;
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs leading-relaxed',
        styles[variant],
        className
      )}
    >
      <Icon className="w-4 h-4 shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
};

export interface SubmitButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  saved?: boolean;
  savedLabel?: string;
  loadingLabel?: string;
  icon?: React.ReactNode;
  fullWidthMobile?: boolean;
  fullWidth?: boolean;
  variant?: 'brand' | 'secondary' | 'danger';
}

export const SubmitButton: React.FC<SubmitButtonProps> = ({
  loading = false,
  saved = false,
  savedLabel = 'Saved!',
  loadingLabel = 'Saving…',
  icon,
  fullWidthMobile = true,
  fullWidth = false,
  variant = 'brand',
  disabled,
  className,
  children,
  type = 'submit',
  ...props
}) => {
  const isDisabled = disabled || loading;
  return (
    <button
      type={type}
      disabled={isDisabled}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl px-5 min-h-[44px] text-sm font-semibold transition-all duration-200 whitespace-nowrap cursor-pointer',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-500',
        'active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed disabled:active:scale-100',
        variant === 'brand' &&
          !saved &&
          'bg-gradient-to-r from-emerald-600 via-teal-500 to-blue-600 text-white shadow-[0_10px_22px_-10px_rgba(13,148,104,0.6)] hover:brightness-110 hover:shadow-[0_14px_28px_-10px_rgba(14,165,233,0.65)] hover:-translate-y-[1px]',
        variant === 'brand' &&
          saved &&
          'bg-gradient-to-r from-emerald-500 to-green-500 text-white shadow-[0_10px_22px_-10px_rgba(16,185,129,0.6)]',
        variant === 'secondary' &&
          'bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/60',
        variant === 'danger' &&
          'bg-gradient-to-r from-rose-600 to-orange-500 text-white hover:brightness-110',
        fullWidth ? 'w-full' : fullWidthMobile ? 'w-full sm:w-auto' : '',
        className
      )}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          <span>{loadingLabel}</span>
        </>
      ) : saved ? (
        <>
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedLabel}</span>
        </>
      ) : (
        <>
          {icon && <span className="shrink-0">{icon}</span>}
          <span>{children}</span>
        </>
      )}
    </button>
  );
};
