import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Shield, Key, AlertCircle, CheckCircle, Smartphone, Mail, RefreshCw } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002/api';

export default function Setup2FA() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuthStore();

  const [setupData, setSetupData] = useState(null);
  const [selectedMethod, setSelectedMethod] = useState(null); // 'totp' or 'email'
  const [qrCodeData, setQRCodeData] = useState(null);
  const [emailData, setEmailData] = useState(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [backupCodes, setBackupCodes] = useState(null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [step, setStep] = useState('info'); // info, method, qrcode, email-verify, backup

  // Get user info from login redirect
  const userInfo = location.state?.userInfo;

  useEffect(() => {
    // If no user info, redirect to login
    if (!userInfo) {
      toast.error('Please login first');
      navigate('/login');
      return;
    }

    setSetupData({
      userId: userInfo.userId,
      username: userInfo.username,
      email: userInfo.email
    });
  }, [userInfo, navigate]);

  const handleStartSetup = () => {
    setStep('method');
  };

  const handleSelectTOTP = async () => {
    setSelectedMethod('totp');
    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/2fa/setup/mandatory`, {
        userId: setupData.userId,
        username: setupData.username
      });

      setQRCodeData(response.data.data);
      setStep('qrcode');
    } catch (error) {
      console.error('Failed to start TOTP setup:', error);
      toast.error(error.response?.data?.error?.message || 'Failed to start setup');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectEmail = async () => {
    setSelectedMethod('email');
    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/2fa/setup/mandatory-email`, {
        userId: setupData.userId,
        username: setupData.username
      });

      setEmailData(response.data.data);
      setStep('email-verify');
    } catch (error) {
      console.error('Failed to start email setup:', error);
      toast.error(error.response?.data?.error?.message || 'Failed to send verification email');
    } finally {
      setLoading(false);
    }
  };

  const handleResendEmailCode = async () => {
    setResending(true);
    try {
      await axios.post(`${API_BASE_URL}/2fa/setup/mandatory-email`, {
        userId: setupData.userId,
        username: setupData.username
      });
      toast.success('Verification code resent to your email');
    } catch (error) {
      toast.error('Failed to resend code. Please try again.');
    } finally {
      setResending(false);
    }
  };

  const handleVerify = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      toast.error('Please enter a valid 6-digit code');
      return;
    }

    setLoading(true);
    try {
      let response;

      if (selectedMethod === 'totp') {
        response = await axios.post(`${API_BASE_URL}/2fa/verify/mandatory`, {
          userId: setupData.userId,
          secret: qrCodeData.secret,
          code: verificationCode
        });
      } else {
        response = await axios.post(`${API_BASE_URL}/2fa/verify/mandatory-email`, {
          userId: setupData.userId,
          code: verificationCode
        });
      }

      setBackupCodes(response.data.data.backupCodes);
      setStep('backup');
      toast.success('2FA enabled successfully!');
    } catch (error) {
      console.error('Failed to verify code:', error);
      toast.error(error.response?.data?.error?.message || 'Invalid code. Please try again.');
      setVerificationCode('');
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async () => {
    setLoading(true);
    try {
      // Complete the setup and get full authentication tokens
      const response = await axios.post(`${API_BASE_URL}/2fa/complete-mandatory-setup`, {
        userId: setupData.userId
      });

      const { user, accessToken, refreshToken } = response.data.data;
      login(user, accessToken, refreshToken);

      toast.success('Welcome! Your account is now secure with 2FA.');
      navigate('/dashboard');
    } catch (error) {
      console.error('Failed to complete setup:', error);
      toast.error('Failed to complete setup. Please contact support.');
    } finally {
      setLoading(false);
    }
  };

  if (!setupData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-indigo-800 to-purple-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-indigo-800 to-purple-900 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="bg-white rounded-3xl shadow-2xl p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-indigo-100 rounded-full mb-4">
              <Shield className="w-12 h-12 text-indigo-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Two-Factor Authentication Required
            </h1>
            <p className="text-gray-600">
              For your security, all staff members must enable 2FA
            </p>
          </div>

          {/* Info Step */}
          {step === 'info' && (
            <div className="space-y-6">
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex gap-3">
                  <AlertCircle className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-yellow-900 mb-2">
                      Why is 2FA required?
                    </h3>
                    <ul className="text-sm text-yellow-800 space-y-1">
                      <li>• Protects patient data and sensitive information</li>
                      <li>• Prevents unauthorized access to your account</li>
                      <li>• Meets healthcare security compliance requirements</li>
                      <li>• Takes only 2 minutes to set up</li>
                    </ul>
                  </div>
                </div>
              </div>

              <button
                onClick={handleStartSetup}
                disabled={loading}
                className="w-full bg-indigo-600 text-white py-3 px-6 rounded-lg hover:bg-indigo-700 transition font-semibold disabled:opacity-50"
              >
                Start Setup
              </button>
            </div>
          )}

          {/* Method Selection Step */}
          {step === 'method' && (
            <div className="space-y-6">
              <div className="text-center mb-2">
                <h3 className="text-lg font-semibold text-gray-900">Choose your 2FA method</h3>
                <p className="text-sm text-gray-600 mt-1">Select how you'd like to verify your identity</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* TOTP Option */}
                <button
                  onClick={handleSelectTOTP}
                  disabled={loading}
                  className="flex flex-col items-center gap-3 p-6 border-2 border-gray-200 rounded-xl hover:border-indigo-500 hover:bg-indigo-50 transition disabled:opacity-50"
                >
                  <div className="w-14 h-14 bg-indigo-100 rounded-full flex items-center justify-center">
                    <Smartphone className="w-7 h-7 text-indigo-600" />
                  </div>
                  <div className="text-center">
                    <p className="font-semibold text-gray-900">Authenticator App</p>
                    <p className="text-xs text-gray-500 mt-1">
                      Google Authenticator, Authy, or similar
                    </p>
                  </div>
                </button>

                {/* Email Option */}
                <button
                  onClick={handleSelectEmail}
                  disabled={loading}
                  className="flex flex-col items-center gap-3 p-6 border-2 border-gray-200 rounded-xl hover:border-indigo-500 hover:bg-indigo-50 transition disabled:opacity-50"
                >
                  <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center">
                    <Mail className="w-7 h-7 text-green-600" />
                  </div>
                  <div className="text-center">
                    <p className="font-semibold text-gray-900">Email Verification</p>
                    <p className="text-xs text-gray-500 mt-1">
                      Receive a code via email each time you log in
                    </p>
                  </div>
                </button>
              </div>

              {loading && (
                <p className="text-center text-sm text-gray-500">Setting up...</p>
              )}

              <button
                type="button"
                onClick={() => setStep('info')}
                className="w-full text-indigo-600 hover:text-indigo-700 font-medium text-sm"
              >
                ← Back
              </button>
            </div>
          )}

          {/* QR Code Step (TOTP) */}
          {step === 'qrcode' && qrCodeData && (
            <div className="space-y-6">
              <div className="bg-gray-50 border rounded-lg p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Step 1: Scan QR Code</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Open your authenticator app and scan this QR code:
                </p>
                <div className="flex justify-center mb-4">
                  <img src={qrCodeData.qrCode} alt="QR Code" className="border p-4 bg-white rounded" />
                </div>
                <div className="bg-yellow-50 border border-yellow-200 rounded p-4">
                  <p className="text-sm font-medium text-yellow-900 mb-2">
                    Can't scan? Enter this code manually:
                  </p>
                  <code className="text-xs bg-white px-3 py-2 rounded border block break-all">
                    {qrCodeData.secret}
                  </code>
                </div>
              </div>

              <div className="bg-gray-50 border rounded-lg p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Step 2: Enter Verification Code</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Enter the 6-digit code from your authenticator app:
                </p>
                <div className="flex gap-4">
                  <input
                    type="text"
                    maxLength="6"
                    placeholder="000000"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                    className="flex-1 text-center text-2xl tracking-widest border rounded-lg py-3 focus:ring-2 focus:ring-indigo-600 focus:border-transparent outline-none"
                    autoFocus
                  />
                  <button
                    onClick={handleVerify}
                    disabled={loading || verificationCode.length !== 6}
                    className="bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700 transition font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Verifying...' : 'Verify'}
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => { setStep('method'); setQRCodeData(null); setVerificationCode(''); }}
                className="w-full text-indigo-600 hover:text-indigo-700 font-medium text-sm"
              >
                ← Choose a different method
              </button>
            </div>
          )}

          {/* Email Verification Step */}
          {step === 'email-verify' && (
            <div className="space-y-6">
              <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
                <Mail className="w-12 h-12 text-green-600 mx-auto mb-3" />
                <h3 className="font-semibold text-green-900 mb-2">Check your email</h3>
                <p className="text-sm text-green-800">
                  We've sent a 6-digit verification code to your email
                  {emailData?.email && (
                    <span className="font-medium"> ({emailData.email})</span>
                  )}
                </p>
              </div>

              <div className="bg-gray-50 border rounded-lg p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Enter Verification Code</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Enter the 6-digit code from your email:
                </p>
                <div className="flex gap-4">
                  <input
                    type="text"
                    maxLength="6"
                    placeholder="000000"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                    className="flex-1 text-center text-2xl tracking-widest border rounded-lg py-3 focus:ring-2 focus:ring-indigo-600 focus:border-transparent outline-none"
                    autoFocus
                  />
                  <button
                    onClick={handleVerify}
                    disabled={loading || verificationCode.length !== 6}
                    className="bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700 transition font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Verifying...' : 'Verify'}
                  </button>
                </div>

                <div className="text-center mt-4">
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
              </div>

              <button
                type="button"
                onClick={() => { setStep('method'); setEmailData(null); setVerificationCode(''); }}
                className="w-full text-indigo-600 hover:text-indigo-700 font-medium text-sm"
              >
                ← Choose a different method
              </button>
            </div>
          )}

          {/* Backup Codes Step */}
          {step === 'backup' && backupCodes && (
            <div className="space-y-6">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex gap-3">
                  <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-green-900 mb-1">
                      2FA Enabled Successfully!
                    </h3>
                    <p className="text-sm text-green-800">
                      Your account is now protected with {selectedMethod === 'email' ? 'email' : 'authenticator app'} two-factor authentication.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-6">
                <h3 className="font-semibold text-red-900 mb-3 flex items-center gap-2">
                  <Key className="w-5 h-5" />
                  Save Your Backup Codes
                </h3>
                <p className="text-sm text-red-800 mb-4">
                  <strong>Important:</strong> Save these backup codes in a secure location.
                  You can use them to access your account if you lose access to your {selectedMethod === 'email' ? 'email' : 'phone'}.
                  Each code can only be used once.
                </p>
                <div className="grid grid-cols-2 gap-2 font-mono text-sm mb-4">
                  {backupCodes.map((code, index) => (
                    <div key={index} className="bg-white p-3 rounded border text-center font-semibold">
                      {code}
                    </div>
                  ))}
                </div>
                <p className="text-xs text-red-700">
                  Tip: Save these in a password manager or print them and store securely.
                </p>
              </div>

              <button
                onClick={handleComplete}
                disabled={loading}
                className="w-full bg-indigo-600 text-white py-3 px-6 rounded-lg hover:bg-indigo-700 transition font-semibold disabled:opacity-50"
              >
                {loading ? 'Completing...' : "I've Saved My Backup Codes - Continue"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
