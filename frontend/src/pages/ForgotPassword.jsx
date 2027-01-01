import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../utils/api';
import toast from 'react-hot-toast';
import { Mail, ArrowLeft, ArrowRight, KeyRound, AlertCircle } from 'lucide-react';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ForgotPassword = () => {
  const [email, setEmail] = useState(() => sessionStorage.getItem('cm_reset_email') || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Please enter a valid email address');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email: trimmedEmail });
      const cooldown = res.data?.data?.resendCooldownSeconds || 60;
      sessionStorage.setItem('cm_reset_email', trimmedEmail);
      sessionStorage.removeItem('cm_reset_token');
      toast.success('If an account exists, a verification code has been sent.');
      navigate('/verify-reset-otp', {
        state: {
          email: trimmedEmail,
          resendCooldownSeconds: cooldown,
          requestedAt: Date.now(),
        },
      });
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to process your request. Please try again.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-secondary-50 dark:bg-secondary-950 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6 animate-slide-up">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-primary-600 dark:bg-primary-500 rounded-2xl shadow-soft mb-4">
            <KeyRound className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-secondary-900 dark:text-white">
            Forgot password?
          </h1>
          <p className="mt-2 text-sm sm:text-base text-secondary-600 dark:text-secondary-400">
            Enter your registered email and we&apos;ll send a 6-digit verification code.
          </p>
        </div>

        <div className="card p-7 sm:p-8">
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label
                htmlFor="forgot-email"
                className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5"
              >
                Email address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
                <input
                  id="forgot-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  autoFocus
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'forgot-email-error' : undefined}
                  className="input pl-10"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                />
              </div>
              {error && (
                <p
                  id="forgot-email-error"
                  role="alert"
                  className="mt-2 flex items-center gap-1.5 text-sm text-red-600 dark:text-red-400"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg
                    className="animate-spin h-4 w-4 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Sending code...
                </>
              ) : (
                <>
                  Send verification code
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="text-center pt-1">
              <Link
                to="/login"
                className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 inline-flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Sign In
              </Link>
            </div>
          </form>
        </div>

        <p className="text-center text-xs text-secondary-500 dark:text-secondary-500">
          For your security, the verification code expires after 5 minutes.
        </p>
      </div>
    </div>
  );
};

export default ForgotPassword;
