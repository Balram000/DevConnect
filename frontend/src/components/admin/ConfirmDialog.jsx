import { AlertTriangle } from 'lucide-react';
import { Modal } from '../ui';

const ConfirmDialog = ({
  open,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  description = 'Are you sure you want to proceed? This action cannot be undone.',
  confirmLabel = 'Confirm',
  variant = 'danger',
  loading = false,
  children,
}) => (
  <Modal open={open} onClose={() => !loading && onClose()} title={title} icon={AlertTriangle} maxWidth="sm">
    <div className="space-y-4">
      <p className="text-sm text-secondary-600 dark:text-secondary-300 leading-relaxed">{description}</p>
      {children}
      <div className="flex justify-end gap-2.5 pt-2">
        <button type="button" onClick={onClose} disabled={loading} className="btn btn-secondary text-sm">
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`btn text-sm ${
            variant === 'danger'
              ? 'bg-rose-600 hover:bg-rose-700 text-white'
              : 'btn-primary'
          }`}
        >
          {loading ? 'Processing...' : confirmLabel}
        </button>
      </div>
    </div>
  </Modal>
);

export default ConfirmDialog;
