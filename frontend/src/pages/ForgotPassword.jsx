import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../utils/api';
import toast from 'react-hot-toast';
import { Mail, ArrowLeft, Sparkles, ArrowRight } from 'lucide-react';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [devResetToken, setDevResetToken] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setSubmitted(true);
      if (res.data?.data?.resetToken) {
        setDevResetToken(res.data.data.resetToken);
      }
      toast.success('Reset instructions sent if account exists');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to process request'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-secondary-50 dark:bg-secondary-950 py-12 px-4">
      <div className="max-w-md w-full space-y-6 animate-slide-up">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-primary-600 dark:bg-primary-500 rounded-2xl shadow-soft mb-4">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-secondary-900 dark:text-white">Forgot password?</h2>
          <p className="mt-2 text-secondary-600 dark:text-secondary-400">Enter your email to receive a password reset link</p>
        </div>

        <div className="card p-7 sm:p-8">
          {submitted ? (
            <div className="text-center space-y-4">
              <p className="text-secondary-700 dark:text-secondary-300">
                If an account exists for <span className="font-semibold text-secondary-900 dark:text-white">{email}</span>, password reset instructions have been sent.
              </p>
              {devResetToken && (
                <div className="p-4 rounded-xl bg-primary-50 dark:bg-primary-950/50 border border-primary-200 dark:border-primary-800 text-sm text-left">
                  <p className="font-semibold text-primary-800 dark:text-primary-300 mb-1">Development Reset Link:</p>
                  <Link
                    to={`/reset-password/${devResetToken}`}
                    className="text-primary-600 dark:text-primary-400 underline break-all"
                  >
                    Click here to reset password
                  </Link>
                </div>
              )}
              <Link to="/login" className="btn btn-primary w-full inline-flex items-center justify-center gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
                  <input
                    id="email"
                    type="email"
                    required
                    className="input pl-10"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full flex items-center justify-center gap-2"
              >
                {loading ? 'Sending...' : 'Send Reset Link'}
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center">
                <Link to="/login" className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 inline-flex items-center gap-1">
                  <ArrowLeft className="w-4 h-4" />
                  Back to Sign In
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
