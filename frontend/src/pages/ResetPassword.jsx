import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../utils/api';
import toast from 'react-hot-toast';
import { Lock, Eye, EyeOff, ArrowLeft, ArrowRight, Check, X, AlertCircle } from 'lucide-react';

const PASSWORD_CHECKS = [
  { id: 'length', label: 'At least 8 characters', test: (pwd) => pwd.length >= 8 },
  { id: 'upper', label: 'One uppercase letter (A–Z)', test: (pwd) => /[A-Z]/.test(pwd) },
  { id: 'lower', label: 'One lowercase letter (a–z)', test: (pwd) => /[a-z]/.test(pwd) },
  { id: 'number', label: 'One number (0–9)', test: (pwd) => /\d/.test(pwd) },
  { id: 'special', label: 'One special character (!@#$...)', test: (pwd) => /[^A-Za-z0-9]/.test(pwd) },
];

const STRENGTH_META = [
  { label: '', color: 'bg-secondary-200 dark:bg-secondary-800', text: 'text-secondary-500' },
  { label: 'Very weak', color: 'bg-red-500', text: 'text-red-600 dark:text-red-400' },
  { label: 'Weak', color: 'bg-orange-500', text: 'text-orange-600 dark:text-orange-400' },
  { label: 'Fair', color: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-400' },
  { label: 'Good', color: 'bg-lime-500', text: 'text-lime-600 dark:text-lime-400' },
  { label: 'Strong', color: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400' },
];

const ResetPassword = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [resetToken] = useState(
    () => location.state?.resetToken || sessionStorage.getItem('cm_reset_token') || ''
  );
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const checkResults = useMemo(
    () => PASSWORD_CHECKS.map((check) => ({ ...check, passed: check.test(password) })),
    [password]
  );
  const score = useMemo(() => checkResults.filter((c) => c.passed).length, [checkResults]);
  const isStrong = score === PASSWORD_CHECKS.length;
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;
  const hasMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || !resetToken) return;

    if (!isStrong) {
      setError('Please meet all password strength requirements.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      await api.post('/auth/reset-password', {
        resetToken,
        password,
        confirmPassword,
      });
      sessionStorage.removeItem('cm_reset_token');
      sessionStorage.removeItem('cm_reset_email');
      toast.success('Password reset successfully!');
      navigate('/reset-password-success', { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to reset password. Please try again.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  if (!resetToken) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-secondary-50 dark:bg-secondary-950 py-12 px-4">
        <div className="max-w-md w-full card p-8 text-center space-y-5 animate-slide-up">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-2xl mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">
            Verification required
          </h1>
          <p className="text-sm text-secondary-600 dark:text-secondary-400">
            Please verify your 6-digit email code before setting a new password.
          </p>
          <Link to="/forgot-password" className="btn btn-primary w-full inline-flex items-center justify-center gap-2">
            Start password reset
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-secondary-50 dark:bg-secondary-950 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6 animate-slide-up">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-primary-600 dark:bg-primary-500 rounded-2xl shadow-soft mb-4">
            <Lock className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-secondary-900 dark:text-white">
            Set new password
          </h1>
          <p className="mt-2 text-sm sm:text-base text-secondary-600 dark:text-secondary-400">
            Choose a strong password to secure your CodeMandli account.
          </p>
        </div>

        <div className="card p-7 sm:p-8">
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label
                htmlFor="new-password"
                className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5"
              >
                New Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
                <input
                  id="new-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  className="input pl-10 pr-10"
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide new password' : 'Show new password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary-400 hover:text-secondary-600 dark:hover:text-secondary-200 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {password.length > 0 && (
                <div className="mt-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-secondary-500 dark:text-secondary-400">Password strength</span>
                    <span className={`font-semibold ${STRENGTH_META[score].text}`}>
                      {STRENGTH_META[score].label}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
                    {PASSWORD_CHECKS.map((item, idx) => (
                      <div
                        key={item.id}
                        className={`h-1.5 rounded-full transition-colors duration-200 ${
                          idx < score ? STRENGTH_META[score].color : 'bg-secondary-200 dark:bg-secondary-800'
                        }`}
                      />
                    ))}
                  </div>
                  <ul className="space-y-1 pt-1">
                    {checkResults.map((check) => (
                      <li
                        key={check.id}
                        className={`flex items-center gap-1.5 text-xs ${
                          check.passed
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-secondary-500 dark:text-secondary-400'
                        }`}
                      >
                        {check.passed ? (
                          <Check className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <X className="w-3.5 h-3.5 shrink-0 opacity-60" />
                        )}
                        <span>{check.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5"
              >
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
                <input
                  id="confirm-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  aria-invalid={hasMismatch}
                  className="input pl-10 pr-10"
                  placeholder="Re-enter your new password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (error) setError('');
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary-400 hover:text-secondary-600 dark:hover:text-secondary-200 transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {hasMismatch && (
                <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">Passwords do not match.</p>
              )}
              {passwordsMatch && (
                <p className="mt-1.5 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Passwords match
                </p>
              )}
            </div>

            {error && (
              <p
                role="alert"
                className="flex items-center gap-1.5 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl px-3.5 py-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </p>
            )}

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
                  Updating password...
                </>
              ) : (
                <>
                  Reset Password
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
      </div>
    </div>
  );
};

export default ResetPassword;
