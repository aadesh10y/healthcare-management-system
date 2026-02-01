import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import apiClient from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { Building2, User, Lock, Shield, LogIn, UserPlus, Mail, RefreshCw } from 'lucide-react';

const loginSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional(),
});

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [show2FA, setShow2FA] = useState(false);
  const [twoFAData, setTwoFAData] = useState(null);
  const [twoFACode, setTwoFACode] = useState('');
  const [resending, setResending] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data) => {
    console.log('Login form submitted with data:', data);
    setLoading(true);

    try {
      console.log('Sending login request to:', apiClient.defaults.baseURL + '/auth/login');
      const response = await apiClient.post('/auth/login', data);
      console.log('Login response:', response.data);

      // Check if 2FA setup is required (mandatory for staff)
      if (response.data.requires2FASetup) {
        navigate('/setup-2fa', {
          state: {
            userInfo: {
              userId: response.data.userId,
              username: response.data.username,
              email: response.data.email
            }
          }
        });
        setLoading(false);
        return;
      }

      if (response.data.requiresTwoFactor) {
        setTwoFAData({
          userId: response.data.userId,
          method: response.data.twoFactorMethod,
          username: response.data.username
        });
        setShow2FA(true);
        setLoading(false);
        return;
      }

      const { user, accessToken, refreshToken } = response.data.data;

      login(user, accessToken, refreshToken);

      if (response.data.mustChangePassword) {
        toast.success('Login successful! Please change your password.');
        navigate('/change-password');
      } else {
        toast.success(`Welcome back, ${user.fullName}!`);
        navigate('/dashboard');
      }

    } catch (error) {
      console.error('Login error:', error);
      // Error message is handled by API interceptor
      // Only show network error if no response at all
      if (!error.response) {
        toast.error('Network error. Please check if the backend server is running.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendEmailCode = async () => {
    setResending(true);
    try {
      await apiClient.post('/2fa/send-email-code', {
        userId: twoFAData.userId,
      });
      toast.success('Verification code resent to your email');
    } catch (error) {
      toast.error('Failed to resend code. Please try again.');
    } finally {
      setResending(false);
    }
  };

  const handle2FASubmit = async (e) => {
    e.preventDefault();

    if (!twoFACode || twoFACode.length !== 6) {
      toast.error('Please enter a valid 6-digit code');
      return;
    }

    setLoading(true);

    try {
      const response = await apiClient.post('/2fa/verify', {
        userId: twoFAData.userId,
        code: twoFACode,
        method: twoFAData.method
      });

      const { user, accessToken, refreshToken } = response.data.data;
      login(user, accessToken, refreshToken);

      toast.success(`Welcome back, ${user.fullName}!`);
      navigate('/dashboard');

    } catch (error) {
      console.error('2FA verification error:', error);
      setTwoFACode('');

      if (!error.response) {
        toast.error('Network error. Please check if the backend server is running.');
      } else if (!error.response.data?.error?.message) {
        toast.error('Invalid code. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-indigo-800 to-purple-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-3xl shadow-2xl p-8 border-4 border-indigo-900">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 mb-4">
              <Building2 className="w-16 h-16 text-indigo-700" strokeWidth={1.5} />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Healthcare Management</h1>
            <p className="text-gray-600 text-sm">{show2FA ? 'Two-Factor Authentication' : 'Secure Login Portal'}</p>
          </div>

          {/* 2FA Form */}
          {show2FA ? (
            <form onSubmit={handle2FASubmit} className="space-y-5">
              <div className="text-center mb-4">
                {twoFAData?.method === 'email' ? (
                  <Mail className="w-12 h-12 text-indigo-600 mx-auto mb-3" />
                ) : (
                  <Shield className="w-12 h-12 text-indigo-600 mx-auto mb-3" />
                )}
                <p className="text-gray-700 font-medium mb-2">Enter Verification Code</p>
                <p className="text-sm text-gray-600">
                  {twoFAData?.method === 'email'
                    ? 'A 6-digit code has been sent to your email'
                    : 'Enter the 6-digit code from your authenticator app'}
                </p>
              </div>

              <div>
                <div className="flex justify-center">
                  <input
                    type="text"
                    maxLength="6"
                    placeholder="000000"
                    value={twoFACode}
                    onChange={(e) => setTwoFACode(e.target.value.replace(/\D/g, ''))}
                    className="w-48 text-center text-2xl tracking-widest border border-gray-300 rounded-lg py-3 focus:ring-2 focus:ring-indigo-600 focus:border-transparent outline-none transition"
                    autoFocus
                  />
                </div>
              </div>

              {twoFAData?.method === 'email' && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={handleResendEmailCode}
                    disabled={resending}
                    className="inline-flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-700 font-medium disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${resending ? 'animate-spin' : ''}`} />
                    {resending ? 'Sending...' : "Didn't receive it? Resend Code"}
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || twoFACode.length !== 6}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Shield className="w-5 h-5" />
                {loading ? 'Verifying...' : 'Verify & Login'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShow2FA(false);
                  setTwoFAData(null);
                  setTwoFACode('');
                }}
                className="w-full text-indigo-600 hover:text-indigo-700 font-medium text-sm"
              >
                ← Back to Login
              </button>
            </form>
          ) : (
            /* Login Form */
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Username */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Enter username"
                  {...register('username')}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-transparent outline-none transition"
                />
              </div>
              {errors.username && (
                <p className="mt-1 text-sm text-red-600">{errors.username.message}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="password"
                  placeholder="Enter password"
                  {...register('password')}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-transparent outline-none transition"
                />
              </div>
              {errors.password && (
                <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
              )}
            </div>

            {/* Remember Me */}
            <div className="flex items-center">
              <input
                type="checkbox"
                id="rememberMe"
                {...register('rememberMe')}
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
              />
              <label htmlFor="rememberMe" className="ml-2 block text-sm text-gray-700">
                Remember me
              </label>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <LogIn className="w-5 h-5" />
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
          )}

          {/* Patient Section - Only show if not in 2FA mode */}
          {!show2FA && (
          <div className="mt-8">
            <hr className="mb-6" />

            <p className="text-center text-gray-600 text-sm mb-4">
              Are you a patient?
            </p>

            <Link to="/patient/login">
              <button className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-200">
                <LogIn className="w-5 h-5" />
                Patient Portal Login
              </button>
            </Link>

            <p className="text-center text-sm text-gray-600 mt-4">
              Access your medical records and health information
            </p>

            <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-xs text-blue-800 text-center">
                <strong>Need portal access?</strong> Your healthcare provider will send you login credentials via email when your access is activated.
              </p>
            </div>
          </div>
          )}

          {/* Security Notice */}
          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-gray-500">
            <Shield className="w-4 h-4" />
            <span>Protected by encryption and role-based access control</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
