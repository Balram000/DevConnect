import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

const PIE_COLORS = ['#4f46e5', '#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-secondary-200 dark:border-white/10 bg-white dark:bg-[#111522] px-3 py-2 shadow-lg text-xs">
      {label && <p className="font-semibold text-secondary-900 dark:text-white mb-1">{label}</p>}
      {payload.map((entry, idx) => (
        <p key={idx} className="flex items-center gap-2 text-secondary-600 dark:text-secondary-300">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color || '#4f46e5' }} />
          <span>{entry.name}:</span>
          <span className="font-semibold text-secondary-900 dark:text-white">{entry.value}</span>
        </p>
      ))}
    </div>
  );
};

const AnalyticsChart = ({
  title,
  subtitle,
  type = 'area',
  data = [],
  series = [],
  nameKey = 'date',
  valueKey = 'count',
  height = 250,
  emptyMessage = 'No telemetry recorded for this period yet.',
}) => {
  const hasData = Array.isArray(data) && data.length > 0;

  return (
    <div className="card p-5 flex flex-col">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-secondary-900 dark:text-white">{title}</h3>
        {subtitle && <p className="text-xs text-secondary-500 dark:text-secondary-400 mt-0.5">{subtitle}</p>}
      </div>

      {!hasData ? (
        <div
          className="flex items-center justify-center text-xs text-secondary-400 dark:text-secondary-500 rounded-xl border border-dashed border-secondary-200 dark:border-white/10"
          style={{ height }}
        >
          {emptyMessage}
        </div>
      ) : (
        <div style={{ width: '100%', height }}>
          <ResponsiveContainer width="100%" height="100%">
            {type === 'pie' ? (
              <PieChart>
                <Pie
                  data={data}
                  dataKey={valueKey}
                  nameKey={nameKey}
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {data.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            ) : type === 'bar' ? (
              <BarChart data={data} margin={{ top: 5, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                <XAxis dataKey={nameKey} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                {series.length > 0 ? (
                  series.map((s, idx) => (
                    <Bar
                      key={s.key}
                      dataKey={s.key}
                      name={s.label}
                      fill={s.color || PIE_COLORS[idx % PIE_COLORS.length]}
                      radius={[6, 6, 0, 0]}
                    />
                  ))
                ) : (
                  <Bar dataKey={valueKey} name="Count" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                )}
              </BarChart>
            ) : (
              <AreaChart data={data} margin={{ top: 5, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  {(series.length > 0 ? series : [{ key: valueKey, color: '#4f46e5' }]).map((s, idx) => (
                    <linearGradient key={s.key} id={`grad-${s.key}-${idx}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={s.color || '#4f46e5'} stopOpacity={0.28} />
                      <stop offset="95%" stopColor={s.color || '#4f46e5'} stopOpacity={0} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                <XAxis dataKey={nameKey} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                {series.length > 1 && <Legend wrapperStyle={{ fontSize: '12px' }} />}
                {(series.length > 0 ? series : [{ key: valueKey, label: 'Count', color: '#4f46e5' }]).map((s, idx) => (
                  <Area
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.label || s.key}
                    stroke={s.color || PIE_COLORS[idx % PIE_COLORS.length]}
                    strokeWidth={2}
                    fill={`url(#grad-${s.key}-${idx})`}
                  />
                ))}
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default AnalyticsChart;
