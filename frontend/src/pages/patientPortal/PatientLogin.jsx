import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Heart, Lock, User } from 'lucide-react';
import apiClient from '../../api/client';
import Button from '../../components/common/Button';
import { usePatientAuthStore } from '../../store/patientAuthStore';
import toast from 'react-hot-toast';

const loginSchema = z.object({
  portalUsername: z.string().min(1, 'Username is required'),
  portalPassword: z.string().min(1, 'Password is required'),
});

const PatientLogin = () => {
  const navigate = useNavigate();
  const { login, setTempToken } = usePatientAuthStore();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const loginMutation = useMutation({
    mutationFn: async (data) => {
      const response = await apiClient.post('/patient-portal/login', data);
      return response.data;
    },
    retry: false,
    onSuccess: (data) => {
      // Store patient auth data using the store
      login(data.data.patient, data.data.accessToken, data.data.refreshToken);

      toast.success('Login successful!');
      navigate('/patient/dashboard');
    },
    onError: (error) => {
      const errorCode = error.response?.data?.error?.code;
      const errorMessage = error.response?.data?.error?.message;

      // Check if password change is required
      if (errorCode === 'PASSWORD_CHANGE_REQUIRED') {
        const tempToken = error.response?.data?.error?.tempToken;

        if (tempToken) {
          // Store temporary token for password change using the store
          setTempToken(tempToken);

          // Show info message
          toast.success('Please change your password to continue', {
            duration: 4000,
          });

          // Redirect to password change page
          navigate('/patient/change-password');
        } else {
          toast.error('Password change required. Please try again.');
        }
      } else {
        toast.error(errorMessage || 'Login failed');
      }
    },
  });

  const onSubmit = (data) => {
    loginMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Logo and Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-600 rounded-full mb-4">
            <Heart className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Patient Portal</h1>
          <p className="text-gray-600">Access your medical records and health information</p>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-xl shadow-lg p-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-6">Sign In</h2>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  {...register('portalUsername')}
                  className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                    errors.portalUsername ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter your username"
                />
              </div>
              {errors.portalUsername && (
                <p className="text-sm text-red-600 mt-1">{errors.portalUsername.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="password"
                  {...register('portalPassword')}
                  className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                    errors.portalPassword ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter your password"
                />
              </div>
              {errors.portalPassword && (
                <p className="text-sm text-red-600 mt-1">{errors.portalPassword.message}</p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-200 text-center">
            <Link to="/login" className="text-sm text-gray-600 hover:text-gray-900">
              Staff Login
            </Link>
          </div>
        </div>

        {/* Info Card */}
        <div className="mt-6 bg-blue-50 rounded-lg p-4 border border-blue-200">
          <h3 className="font-semibold text-blue-900 mb-2">Need portal access?</h3>
          <p className="text-sm text-blue-800">
            Your healthcare provider will send you your login credentials via email when your portal access is activated.
            Please contact your healthcare provider if you haven't received your credentials.
          </p>
        </div>
      </div>
    </div>
  );
};

export default PatientLogin;
