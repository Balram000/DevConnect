import { EmptyState, Skeleton } from '../ui';

const DataTable = ({
  columns = [],
  data = [],
  loading = false,
  emptyIcon,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  rowKey = '_id',
}) => {
  if (loading) {
    return (
      <div className="space-y-2.5 py-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-14 rounded-xl" />
        ))}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-secondary-200 dark:border-white/[0.08] text-[11px] font-semibold uppercase tracking-wider text-secondary-500 dark:text-secondary-400">
            {columns.map((col) => (
              <th key={col.key} className={`py-3 px-3 ${col.align === 'right' ? 'text-right' : ''}`}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-secondary-100 dark:divide-white/[0.05] text-sm">
          {data.map((row, idx) => (
            <tr
              key={row[rowKey] || idx}
              className="hover:bg-secondary-50/70 dark:hover:bg-white/[0.02] transition-colors"
            >
              {columns.map((col) => (
                <td key={col.key} className={`py-3.5 px-3 align-middle ${col.align === 'right' ? 'text-right' : ''}`}>
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default DataTable;
