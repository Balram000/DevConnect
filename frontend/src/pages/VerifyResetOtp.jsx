import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../utils/api';
import toast from 'react-hot-toast';
import { ShieldCheck, ArrowLeft, ArrowRight, RefreshCw, AlertCircle, Clock } from 'lucide-react';

const OTP_LENGTH = 6;
const OTP_EXPIRY_SECONDS = 5 * 60;

const formatTime = (seconds) => {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const VerifyResetOtp = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const inputRefs = useRef([]);

  const initialEmail = location.state?.email || sessionStorage.getItem('cm_reset_email') || '';
  const initialCooldown = location.state?.resendCooldownSeconds ?? 60;

  const [email] = useState(initialEmail);
  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(''));
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [resendCountdown, setResendCountdown] = useState(initialCooldown);
  const [expiryCountdown, setExpiryCountdown] = useState(OTP_EXPIRY_SECONDS);

  useEffect(() => {
    if (!email) return undefined;
    const timer = setInterval(() => {
      setResendCountdown((prev) => (prev > 0 ? prev - 1 : 0));
      setExpiryCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [email]);

  useEffect(() => {
    if (email && inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, [email]);

  const handleDigitChange = (index, value) => {
    const cleaned = value.replace(/\D/g, '');
    if (!cleaned) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    // Handle multi-digit input (e.g. mobile SMS autofill)
    if (cleaned.length > 1) {
      const next = [...digits];
      const chars = cleaned.slice(0, OTP_LENGTH).split('');
      chars.forEach((char, offset) => {
        if (index + offset < OTP_LENGTH) {
          next[index + offset] = char;
        }
      });
      setDigits(next);
      if (error) setError('');
      const focusIndex = Math.min(index + chars.length, OTP_LENGTH - 1);
      inputRefs.current[focusIndex]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);
    if (error) setError('');

    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    const next = Array(OTP_LENGTH).fill('');
    pasted.split('').forEach((char, i) => {
      next[i] = char;
    });
    setDigits(next);
    if (error) setError('');
    const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIndex]?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || !email) return;

    const otp = digits.join('');
    if (!/^\d{6}$/.test(otp)) {
      setError('Please enter the complete 6-digit verification code.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/verify-reset-otp', { email, otp });
      const resetToken = res.data?.data?.resetToken;
      if (!resetToken) {
        throw new Error('Reset authorization missing from response.');
      }
      sessionStorage.setItem('cm_reset_token', resetToken);
      toast.success('Verification code confirmed!');
      navigate('/reset-password', { state: { resetToken } });
    } catch (err) {
      const msg = getErrorMessage(err, 'Invalid or expired verification code');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resending || resendCountdown > 0 || !email) return;
    setResending(true);
    setError('');
    try {
      const res = await api.post('/auth/resend-reset-otp', { email });
      const cooldown = res.data?.data?.resendCooldownSeconds || 60;
      setResendCountdown(cooldown);
      setExpiryCountdown(OTP_EXPIRY_SECONDS);
      setDigits(Array(OTP_LENGTH).fill(''));
      inputRefs.current[0]?.focus();
      toast.success('If an account exists, a new verification code has been sent.');
    } catch (err) {
      const msg = getErrorMessage(err, 'Unable to resend verification code right now.');
      setError(msg);
      toast.error(msg);
    } finally {
      setResending(false);
    }
  };

  if (!email) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-secondary-50 dark:bg-secondary-950 py-12 px-4">
        <div className="max-w-md w-full card p-8 text-center space-y-5 animate-slide-up">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-2xl mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">Start password reset</h1>
          <p className="text-sm text-secondary-600 dark:text-secondary-400">
            Please enter your email address first to receive a 6-digit verification code.
          </p>
          <Link to="/forgot-password" className="btn btn-primary w-full inline-flex items-center justify-center gap-2">
            Go to Forgot Password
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
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-secondary-900 dark:text-white">
            Verify your code
          </h1>
          <p className="mt-2 text-sm sm:text-base text-secondary-600 dark:text-secondary-400">
            Enter the 6-digit code sent to{' '}
            <span className="font-semibold text-secondary-900 dark:text-white break-all">{email}</span>
          </p>
        </div>

        <div className="card p-7 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="sr-only" htmlFor="otp-0">
                6-digit verification code
              </label>
              <div
                className="flex items-center justify-between gap-2 sm:gap-3"
                onPaste={handlePaste}
                role="group"
                aria-label="6-digit verification code"
              >
                {digits.map((digit, index) => (
                  <input
                    key={index}
                    id={`otp-${index}`}
                    ref={(el) => {
                      inputRefs.current[index] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={index === 0 ? 'one-time-code' : 'off'}
                    maxLength={OTP_LENGTH}
                    aria-label={`Digit ${index + 1}`}
                    aria-invalid={Boolean(error)}
                    value={digit}
                    onChange={(e) => handleDigitChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    className="input h-12 sm:h-14 w-11 sm:w-12 text-center text-lg sm:text-xl font-mono font-bold px-0"
                  />
                ))}
              </div>

              <div className="mt-3 flex items-center justify-center gap-1.5 text-xs font-medium text-secondary-500 dark:text-secondary-400">
                <Clock className="w-3.5 h-3.5" />
                {expiryCountdown > 0 ? (
                  <span>Code expires in {formatTime(expiryCountdown)}</span>
                ) : (
                  <span className="text-red-600 dark:text-red-400">Code expired. Please request a new one.</span>
                )}
              </div>

              {error && (
                <p
                  role="alert"
                  className="mt-3 flex items-center justify-center gap-1.5 text-sm text-red-600 dark:text-red-400 text-center"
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
                  Verifying...
                </>
              ) : (
                <>
                  Verify code
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="pt-4 border-t border-secondary-200 dark:border-secondary-800 space-y-3 text-center">
              <button
                type="button"
                onClick={handleResend}
                disabled={resending || resendCountdown > 0}
                className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 disabled:text-secondary-400 dark:disabled:text-secondary-600 disabled:cursor-not-allowed inline-flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${resending ? 'animate-spin' : ''}`} />
                {resendCountdown > 0
                  ? `Resend code in ${resendCountdown}s`
                  : resending
                  ? 'Sending new code...'
                  : 'Resend verification code'}
              </button>

              <div className="flex items-center justify-center gap-4 text-sm">
                <Link
                  to="/forgot-password"
                  className="text-secondary-600 dark:text-secondary-400 hover:text-secondary-900 dark:hover:text-white transition-colors"
                >
                  Change email
                </Link>
                <span className="text-secondary-300 dark:text-secondary-700">•</span>
                <Link
                  to="/login"
                  className="text-primary-600 dark:text-primary-400 hover:text-primary-700 inline-flex items-center gap-1 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Sign In
                </Link>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default VerifyResetOtp;
