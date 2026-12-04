import React from 'react';
import type { Lang } from '../types';

interface BenchmarkBarsProps {
  gaming: number;
  productivity: number;
  rendering: number;
  lang: Lang;
  compact?: boolean;
}

export const BenchmarkBars: React.FC<BenchmarkBarsProps> = ({
  gaming,
  productivity,
  rendering,
  lang,
  compact = false,
}) => {
  const metrics = [
    {
      label: lang === 'ar' ? 'الألعاب' : 'Gaming',
      score: gaming,
    },
    {
      label: lang === 'ar' ? 'الشغل' : 'Productivity / Work',
      score: productivity,
    },
    {
      label: lang === 'ar' ? 'الرندر' : '3D Rendering',
      score: rendering,
    },
  ];

  const getTier = (score: number) => {
    if (score >= 75) {
      return {
        barClass: 'bg-emerald-500',
        textClass: 'text-emerald-600 dark:text-emerald-400',
        label: lang === 'ar' ? 'ممتاز' : 'Excellent',
      };
    }
    if (score >= 45) {
      return {
        barClass: 'bg-amber-500',
        textClass: 'text-amber-600 dark:text-amber-400',
        label: lang === 'ar' ? 'متوسط' : 'Average',
      };
    }
    return {
      barClass: 'bg-red-500',
      textClass: 'text-red-600 dark:text-red-400',
      label: lang === 'ar' ? 'ضعيف' : 'Weak',
    };
  };

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      {metrics.map((m) => {
        const tier = getTier(m.score);
        return (
          <div key={m.label}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">{m.label}</span>
              <span className={`font-mono-num font-semibold ${tier.textClass}`}>
                {m.score}/100 · {tier.label}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-sm bg-slate-200 dark:bg-[#1E2530]">
              <div
                className={`h-full rounded-sm transition-all duration-300 ${tier.barClass}`}
                style={{ width: `${Math.max(0, Math.min(100, m.score))}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
