import { CalendarDays } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_NAME } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  to?: string;
  inverted?: boolean;
  subtitle?: string;
  className?: string;
}

export function BrandLogo({ to = '/', inverted = false, subtitle, className }: BrandLogoProps) {
  return (
    <Link to={to} className={cn('inline-flex items-center gap-2.5 group', className)}>
      <span
        className={cn(
          'flex h-9 w-9 items-center justify-center rounded-lg shadow-xs transition-transform group-hover:scale-[1.02]',
          inverted ? 'bg-indigo-500 text-white' : 'bg-indigo-700 text-white',
        )}
      >
        <CalendarDays className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="flex flex-col leading-tight">
        <span
          className={cn(
            'text-base font-bold tracking-tight',
            inverted ? 'text-white' : 'text-slate-900',
          )}
        >
          {APP_NAME}
        </span>
        {subtitle && (
          <span
            className={cn(
              'text-[11px] font-medium',
              inverted ? 'text-slate-400' : 'text-slate-500',
            )}
          >
            {subtitle}
          </span>
        )}
      </span>
    </Link>
  );
}
