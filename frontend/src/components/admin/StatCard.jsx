import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

const COLOR_MAP = {
  indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
  blue: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
  rose: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

const StatCard = ({ label, value, icon: Icon, color = 'indigo', growthPct = null, hint = '' }) => {
  const hasGrowth = typeof growthPct === 'number' && !Number.isNaN(growthPct);

  return (
    <div className="card p-5 transition-colors hover:border-indigo-300 dark:hover:border-indigo-500/40">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-secondary-500 dark:text-secondary-400">
            {label}
          </p>
          <p className="text-2xl sm:text-3xl font-bold tracking-tight text-secondary-900 dark:text-white mt-2">
            {value ?? 0}
          </p>
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl shrink-0 ${COLOR_MAP[color] || COLOR_MAP.indigo}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      {(hasGrowth || hint) && (
        <div className="mt-3 flex items-center gap-2 text-xs">
          {hasGrowth && (
            <span
              className={`inline-flex items-center gap-0.5 font-semibold ${
                growthPct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {growthPct >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
              {growthPct > 0 ? `+${growthPct}%` : `${growthPct}%`} vs prev period
            </span>
          )}
          {!hasGrowth && hint && (
            <span className="text-secondary-500 dark:text-secondary-400">{hint}</span>
          )}
        </div>
      )}
    </div>
  );
};

export default StatCard;
