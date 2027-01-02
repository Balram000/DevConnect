import { ChevronLeft, ChevronRight } from 'lucide-react';

const Pagination = ({ page = 1, totalPages = 1, total = 0, onPageChange }) => {
  if (totalPages <= 1 && total === 0) return null;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-secondary-200 dark:border-white/[0.08]">
      <p className="text-xs text-secondary-500 dark:text-secondary-400">
        Page <span className="font-semibold text-secondary-800 dark:text-secondary-200">{page}</span> of{' '}
        <span className="font-semibold text-secondary-800 dark:text-secondary-200">{Math.max(1, totalPages)}</span>
        {total > 0 && ` • ${total} total records`}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="btn btn-secondary text-xs py-1.5 px-3 disabled:opacity-40"
        >
          <ChevronLeft className="w-4 h-4 mr-1" /> Previous
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="btn btn-secondary text-xs py-1.5 px-3 disabled:opacity-40"
        >
          Next <ChevronRight className="w-4 h-4 ml-1" />
        </button>
      </div>
    </div>
  );
};

export default Pagination;
