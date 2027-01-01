import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight } from 'lucide-react';

const ResetPasswordSuccess = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-secondary-50 dark:bg-secondary-950 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full card p-8 text-center space-y-6 animate-slide-up">
        <div className="inline-flex items-center justify-center w-14 h-14 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-2xl mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-secondary-900 dark:text-white">
            Password updated
          </h1>
          <p className="text-sm sm:text-base text-secondary-600 dark:text-secondary-400">
            Your CodeMandli password has been reset successfully. All previous sessions have been signed out for your security.
          </p>
        </div>

        <Link
          to="/login"
          replace
          className="btn btn-primary w-full inline-flex items-center justify-center gap-2"
        >
          Sign in with new password
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
};

export default ResetPasswordSuccess;
