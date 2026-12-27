import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api, { getErrorMessage } from '../utils/api';
import { CheckCircle, XCircle, Sparkles } from 'lucide-react';

const VerifyEmail = () => {
  const { token } = useParams();
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('Verifying your email address...');

  useEffect(() => {
    const verify = async () => {
      try {
        const res = await api.post(`/auth/verify-email/${token}`);
        setStatus('success');
        setMessage(res.data?.message || 'Email verified successfully!');
      } catch (error) {
        setStatus('error');
        setMessage(getErrorMessage(error, 'Invalid or expired verification link'));
      }
    };
    verify();
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-secondary-50 dark:bg-secondary-950 py-12 px-4">
      <div className="max-w-md w-full card p-8 text-center space-y-5 animate-slide-up">
        <div className="inline-flex items-center justify-center w-14 h-14 bg-primary-600 dark:bg-primary-500 rounded-2xl shadow-soft mx-auto">
          {status === 'success' ? (
            <CheckCircle className="w-7 h-7 text-white" />
          ) : status === 'error' ? (
            <XCircle className="w-7 h-7 text-white" />
          ) : (
            <Sparkles className="w-7 h-7 text-white animate-pulse" />
          )}
        </div>
        <h2 className="text-2xl font-bold text-secondary-900 dark:text-white">
          {status === 'success' ? 'Email Verified' : status === 'error' ? 'Verification Failed' : 'Verifying Email'}
        </h2>
        <p className="text-secondary-600 dark:text-secondary-400">{message}</p>
        <Link to="/login" className="btn btn-primary inline-flex w-full justify-center">
          Continue to Sign In
        </Link>
      </div>
    </div>
  );
};

export default VerifyEmail;
