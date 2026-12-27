import { AlertCircle, RefreshCw } from 'lucide-react';

const ErrorState = ({ title = 'Something went wrong', message, onRetry }) => (
  <div className="card p-10 text-center space-y-4">
    <div className="w-14 h-14 bg-red-50 dark:bg-red-950/50 rounded-2xl flex items-center justify-center mx-auto">
      <AlertCircle className="w-7 h-7 text-red-500" />
    </div>
    <div>
      <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">{title}</h2>
      {message && <p className="text-sm text-secondary-500 dark:text-secondary-400 mt-1">{message}</p>}
    </div>
    {onRetry && (
      <button onClick={onRetry} className="btn btn-primary inline-flex items-center gap-2">
        <RefreshCw className="w-4 h-4" />
        Retry
      </button>
    )}
  </div>
);

export default ErrorState;
