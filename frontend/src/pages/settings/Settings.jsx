import { useState, useEffect } from 'react';
import { Shield, Key, Lock, Clock, AlertTriangle, CheckCircle, RefreshCw, Smartphone, Mail, ArrowRightLeft } from 'lucide-react';
import axios from 'axios';
import { useAuthStore } from '../../store/authStore';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002/api';

export default function Settings() {
  const { accessToken, hasRole } = useAuthStore();
  const [activeTab, setActiveTab] = useState('security');
  const [loading, setLoading] = useState(false);
  const [securitySettings, setSecuritySettings] = useState(null);
  const [twoFAStatus, setTwoFAStatus] = useState(null);
  const [systemSettings, setSystemSettings] = useState(null);
  const [showQRCode, setShowQRCode] = useState(false);
  const [showEmailSetup, setShowEmailSetup] = useState(false);
  const [qrCodeData, setQRCodeData] = useState(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [backupCodes, setBackupCodes] = useState(null);
  const [emailSending, setEmailSending] = useState(false);
  const [showSwitch, setShowSwitch] = useState(false);
  const [switchData, setSwitchData] = useState(null);
  const [switchCode, setSwitchCode] = useState('');
  const [switchLoading, setSwitchLoading] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);

      const [securityRes, twoFARes] = await Promise.all([
        axios.get(`${API_BASE_URL}/settings/security`, {
          headers: { Authorization: `Bearer ${accessToken}` }
        }),
        axios.get(`${API_BASE_URL}/settings/2fa/status`, {
          headers: { Authorization: `Bearer ${accessToken}` }
        })
      ]);

      setSecuritySettings(securityRes.data.data);
      setTwoFAStatus(twoFARes.data.data);

      // Try to get system settings (admin only)
      try {
        const systemRes = await axios.get(`${API_BASE_URL}/settings/system`, {
          headers: { Authorization: `Bearer ${accessToken}` }
        });
        setSystemSettings(systemRes.data.data);
      } catch (err) {
        // Not admin, that's okay
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSetup2FA = async () => {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/2fa/setup/totp`,
        {},
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      setQRCodeData(response.data.data);
      setShowQRCode(true);
    } catch (error) {
      console.error('Failed to setup 2FA:', error);
      alert('Failed to setup 2FA. Please try again.');
    }
  };

  const handleSetupEmail2FA = async () => {
    setEmailSending(true);
    try {
      await axios.post(
        `${API_BASE_URL}/2fa/setup/email`,
        {},
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      setShowEmailSetup(true);
      setShowQRCode(false);
    } catch (error) {
      console.error('Failed to setup email 2FA:', error);
      alert(error.response?.data?.error?.message || 'Failed to send verification email.');
    } finally {
      setEmailSending(false);
    }
  };

  const handleResendEmailCode = async () => {
    setEmailSending(true);
    try {
      await axios.post(
        `${API_BASE_URL}/2fa/setup/email`,
        {},
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      alert('Verification code resent to your email.');
    } catch (error) {
      alert('Failed to resend code.');
    } finally {
      setEmailSending(false);
    }
  };

  const handleVerify2FA = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      alert('Please enter a valid 6-digit code');
      return;
    }

    try {
      const endpoint = showEmailSetup ? '/2fa/verify/email' : '/2fa/verify/totp';
      const body = showEmailSetup
        ? { code: verificationCode }
        : { secret: qrCodeData.secret, code: verificationCode };

      const response = await axios.post(
        `${API_BASE_URL}${endpoint}`,
        body,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      setBackupCodes(response.data.data.backupCodes);
      setShowQRCode(false);
      setShowEmailSetup(false);
      setVerificationCode('');
      await loadSettings();
      alert('2FA enabled successfully! Please save your backup codes.');
    } catch (error) {
      console.error('Failed to verify 2FA:', error);
      alert(error.response?.data?.error?.message || 'Invalid code. Please try again.');
    }
  };

  const handleDisable2FA = async () => {
    const password = prompt('Enter your password to disable 2FA:');
    if (!password) return;

    try {
      await axios.post(
        `${API_BASE_URL}/2fa/disable`,
        { password },
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      await loadSettings();
      alert('2FA disabled successfully');
    } catch (error) {
      console.error('Failed to disable 2FA:', error);
      alert(error.response?.data?.error?.message || 'Failed to disable 2FA');
    }
  };

  const handleRegenerateBackupCodes = async () => {
    const password = prompt('Enter your password to regenerate backup codes:');
    if (!password) return;

    try {
      const response = await axios.post(
        `${API_BASE_URL}/settings/2fa/regenerate-backup-codes`,
        { password },
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      setBackupCodes(response.data.data.backupCodes);
      alert('Backup codes regenerated! Please save them securely.');
    } catch (error) {
      console.error('Failed to regenerate backup codes:', error);
      alert(error.response?.data?.error?.message || 'Failed to regenerate backup codes');
    }
  };

  const handleSwitchInitiate = async (targetMethod) => {
    setSwitchLoading(true);
    try {
      const response = await axios.post(
        `${API_BASE_URL}/2fa/switch/initiate`,
        { targetMethod },
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      setSwitchData(response.data.data);
      setShowSwitch(true);
      setSwitchCode('');
    } catch (error) {
      console.error('Failed to initiate switch:', error);
      alert(error.response?.data?.error?.message || 'Failed to initiate 2FA switch.');
    } finally {
      setSwitchLoading(false);
    }
  };

  const handleSwitchResendEmail = async () => {
    setSwitchLoading(true);
    try {
      await axios.post(
        `${API_BASE_URL}/2fa/switch/initiate`,
        { targetMethod: 'email' },
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      alert('Verification code resent to your email.');
    } catch (error) {
      alert('Failed to resend code.');
    } finally {
      setSwitchLoading(false);
    }
  };

  const handleSwitchVerify = async () => {
    if (!switchCode || switchCode.length !== 6) {
      alert('Please enter a valid 6-digit code');
      return;
    }

    setSwitchLoading(true);
    try {
      await axios.post(
        `${API_BASE_URL}/2fa/switch/verify`,
        {
          targetMethod: switchData.method,
          code: switchCode,
          secret: switchData.secret || undefined,
        },
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      setShowSwitch(false);
      setSwitchData(null);
      setSwitchCode('');
      await loadSettings();
      alert(`2FA switched to ${switchData.method === 'totp' ? 'Authenticator App' : 'Email'} successfully!`);
    } catch (error) {
      console.error('Failed to verify switch:', error);
      alert(error.response?.data?.error?.message || 'Invalid code. Please try again.');
      setSwitchCode('');
    } finally {
      setSwitchLoading(false);
    }
  };

  if (loading && !securitySettings) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-blue-600" />
          <p className="text-gray-600">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600">Manage your account security and preferences</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('security')}
            className={`${
              activeTab === 'security'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2`}
          >
            <Shield className="w-4 h-4" />
            Security
          </button>
          <button
            onClick={() => setActiveTab('2fa')}
            className={`${
              activeTab === '2fa'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2`}
          >
            <Key className="w-4 h-4" />
            Two-Factor Authentication
          </button>
          {systemSettings && (
            <button
              onClick={() => setActiveTab('system')}
              className={`${
                activeTab === 'system'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2`}
            >
              <Lock className="w-4 h-4" />
              System Settings
            </button>
          )}
        </nav>
      </div>

      {/* Security Tab */}
      {activeTab === 'security' && securitySettings && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-blue-600" />
              Account Security Status
            </h2>

            <div className="grid md:grid-cols-2 gap-4">
              {/* 2FA Status */}
              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Two-Factor Authentication</span>
                  {securitySettings.twoFactorEnabled ? (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-yellow-500" />
                  )}
                </div>
                <p className="text-sm text-gray-600">
                  {securitySettings.twoFactorEnabled ? (
                    <span className="text-green-600 font-medium">
                      Enabled ({securitySettings.twoFactorMethod?.toUpperCase()})
                    </span>
                  ) : (
                    <span className="text-yellow-600 font-medium">Not Enabled</span>
                  )}
                </p>
              </div>

              {/* Password Status */}
              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Password Status</span>
                  {!securitySettings.passwordExpired ? (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-red-500" />
                  )}
                </div>
                <p className="text-sm text-gray-600">
                  {securitySettings.passwordExpired ? (
                    <span className="text-red-600 font-medium">Expired</span>
                  ) : (
                    <span className="text-green-600 font-medium">Valid</span>
                  )}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Expires: {new Date(securitySettings.passwordExpiresAt).toLocaleDateString()}
                </p>
              </div>

              {/* Account Lock Status */}
              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Account Status</span>
                  {!securitySettings.accountLocked ? (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-red-500" />
                  )}
                </div>
                <p className="text-sm text-gray-600">
                  {securitySettings.accountLocked ? (
                    <span className="text-red-600 font-medium">
                      Locked until {new Date(securitySettings.accountLockedUntil).toLocaleString()}
                    </span>
                  ) : (
                    <span className="text-green-600 font-medium">Active</span>
                  )}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Failed login attempts: {securitySettings.failedLoginAttempts}/5
                </p>
              </div>

              {/* Last Login */}
              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Last Login</span>
                  <Clock className="w-5 h-5 text-gray-400" />
                </div>
                <p className="text-sm text-gray-600">
                  {securitySettings.lastLogin
                    ? new Date(securitySettings.lastLogin).toLocaleString()
                    : 'Never'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2FA Tab */}
      {activeTab === '2fa' && twoFAStatus && (
        <div className="space-y-6">
          {!twoFAStatus.enabled ? (
            // 2FA Not Enabled - Show Setup
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold mb-4">Enable Two-Factor Authentication</h2>
              <p className="text-gray-600 mb-6">
                Add an extra layer of security to your account. Choose your preferred method:
              </p>

              {!showQRCode && !showEmailSetup ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <button
                    onClick={handleSetup2FA}
                    className="flex flex-col items-center gap-3 p-6 border-2 border-gray-200 rounded-xl hover:border-blue-500 hover:bg-blue-50 transition"
                  >
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                      <Smartphone className="w-6 h-6 text-blue-600" />
                    </div>
                    <div className="text-center">
                      <p className="font-semibold text-gray-900">Authenticator App</p>
                      <p className="text-xs text-gray-500 mt-1">Google Authenticator, Authy, etc.</p>
                    </div>
                  </button>

                  <button
                    onClick={handleSetupEmail2FA}
                    disabled={emailSending}
                    className="flex flex-col items-center gap-3 p-6 border-2 border-gray-200 rounded-xl hover:border-green-500 hover:bg-green-50 transition disabled:opacity-50"
                  >
                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                      <Mail className="w-6 h-6 text-green-600" />
                    </div>
                    <div className="text-center">
                      <p className="font-semibold text-gray-900">
                        {emailSending ? 'Sending...' : 'Email Verification'}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">Receive a code via email at login</p>
                    </div>
                  </button>
                </div>
              ) : showQRCode ? (
                <div className="space-y-4">
                  <div className="border rounded-lg p-6 bg-gray-50">
                    <h3 className="font-semibold mb-4">Step 1: Scan QR Code</h3>
                    <p className="text-sm text-gray-600 mb-4">
                      Scan this QR code with your authenticator app (Google Authenticator, Authy, Microsoft Authenticator)
                    </p>
                    <div className="flex justify-center mb-4">
                      <img src={qrCodeData.qrCode} alt="QR Code" className="border p-4 bg-white" />
                    </div>
                    <div className="bg-yellow-50 border border-yellow-200 rounded p-4">
                      <p className="text-sm font-medium text-yellow-800 mb-2">Manual Entry Code:</p>
                      <code className="text-xs bg-white px-2 py-1 rounded border">{qrCodeData.secret}</code>
                    </div>
                  </div>

                  <div className="border rounded-lg p-6">
                    <h3 className="font-semibold mb-4">Step 2: Verify Code</h3>
                    <p className="text-sm text-gray-600 mb-4">
                      Enter the 6-digit code from your authenticator app
                    </p>
                    <div className="flex gap-4">
                      <input
                        type="text"
                        maxLength="6"
                        placeholder="000000"
                        value={verificationCode}
                        onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                        className="flex-1 border rounded px-4 py-2 text-center text-2xl tracking-widest"
                      />
                      <button
                        onClick={handleVerify2FA}
                        className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700"
                      >
                        Verify & Enable
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={() => { setShowQRCode(false); setQRCodeData(null); setVerificationCode(''); }}
                    className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                  >
                    ← Choose a different method
                  </button>
                </div>
              ) : showEmailSetup ? (
                <div className="space-y-4">
                  <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
                    <Mail className="w-10 h-10 text-green-600 mx-auto mb-3" />
                    <h3 className="font-semibold text-green-900 mb-2">Check your email</h3>
                    <p className="text-sm text-green-800">
                      A 6-digit verification code has been sent to your email address.
                    </p>
                  </div>

                  <div className="border rounded-lg p-6">
                    <h3 className="font-semibold mb-4">Enter Verification Code</h3>
                    <p className="text-sm text-gray-600 mb-4">
                      Enter the 6-digit code from your email
                    </p>
                    <div className="flex gap-4">
                      <input
                        type="text"
                        maxLength="6"
                        placeholder="000000"
                        value={verificationCode}
                        onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                        className="flex-1 border rounded px-4 py-2 text-center text-2xl tracking-widest"
                      />
                      <button
                        onClick={handleVerify2FA}
                        className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700"
                      >
                        Verify & Enable
                      </button>
                    </div>
                    <div className="text-center mt-3">
                      <button
                        onClick={handleResendEmailCode}
                        disabled={emailSending}
                        className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 font-medium disabled:opacity-50"
                      >
                        <RefreshCw className={`w-4 h-4 ${emailSending ? 'animate-spin' : ''}`} />
                        {emailSending ? 'Sending...' : 'Resend Code'}
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={() => { setShowEmailSetup(false); setVerificationCode(''); }}
                    className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                  >
                    ← Choose a different method
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            // 2FA Enabled - Show Management
            <div className="space-y-6">
              <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                <div className="flex items-start gap-4">
                  <CheckCircle className="w-6 h-6 text-green-600 mt-1" />
                  <div className="flex-1">
                    <h3 className="font-semibold text-green-900 mb-2">2FA is Enabled</h3>
                    <p className="text-sm text-green-800">
                      Your account is protected with {twoFAStatus.method === 'email' ? 'Email' : 'Authenticator App (TOTP)'} two-factor authentication.
                    </p>
                    <p className="text-sm text-green-700 mt-2">
                      Backup codes available: {twoFAStatus.backupCodesCount}/10
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="font-semibold mb-4">Manage 2FA</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">Backup Codes</p>
                      <p className="text-sm text-gray-600">
                        Regenerate your backup recovery codes
                      </p>
                    </div>
                    <button
                      onClick={handleRegenerateBackupCodes}
                      className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 flex items-center gap-2"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Regenerate
                    </button>
                  </div>

                  {/* Switch 2FA Method */}
                  {!showSwitch ? (
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <p className="font-medium">Switch 2FA Method</p>
                        <p className="text-sm text-gray-600">
                          Currently using: {twoFAStatus.method === 'email' ? 'Email' : 'Authenticator App'}. Switch to {twoFAStatus.method === 'email' ? 'Authenticator App' : 'Email'}.
                        </p>
                      </div>
                      <button
                        onClick={() => handleSwitchInitiate(twoFAStatus.method === 'email' ? 'totp' : 'email')}
                        disabled={switchLoading}
                        className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 flex items-center gap-2 disabled:opacity-50"
                      >
                        <ArrowRightLeft className="w-4 h-4" />
                        {switchLoading ? 'Loading...' : 'Switch'}
                      </button>
                    </div>
                  ) : (
                    <div className="border rounded-lg p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold">
                          Switch to {switchData?.method === 'totp' ? 'Authenticator App' : 'Email'}
                        </h4>
                        <button
                          onClick={() => { setShowSwitch(false); setSwitchData(null); setSwitchCode(''); }}
                          className="text-sm text-gray-500 hover:text-gray-700"
                        >
                          Cancel
                        </button>
                      </div>

                      {switchData?.method === 'totp' && switchData?.qrCode && (
                        <div className="bg-gray-50 rounded-lg p-4">
                          <p className="text-sm text-gray-600 mb-3">
                            Scan this QR code with your authenticator app:
                          </p>
                          <div className="flex justify-center mb-3">
                            <img src={switchData.qrCode} alt="QR Code" className="border p-3 bg-white rounded" />
                          </div>
                          <div className="bg-yellow-50 border border-yellow-200 rounded p-3">
                            <p className="text-xs font-medium text-yellow-800 mb-1">Manual Entry:</p>
                            <code className="text-xs bg-white px-2 py-1 rounded border break-all">{switchData.secret}</code>
                          </div>
                        </div>
                      )}

                      {switchData?.method === 'email' && (
                        <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                          <Mail className="w-8 h-8 text-green-600 mx-auto mb-2" />
                          <p className="text-sm text-green-800">
                            A verification code has been sent to your email
                            {switchData.email && <span className="font-medium"> ({switchData.email})</span>}
                          </p>
                        </div>
                      )}

                      <div>
                        <p className="text-sm text-gray-600 mb-2">
                          Enter the 6-digit code from your {switchData?.method === 'totp' ? 'authenticator app' : 'email'}:
                        </p>
                        <div className="flex gap-3">
                          <input
                            type="text"
                            maxLength="6"
                            placeholder="000000"
                            value={switchCode}
                            onChange={(e) => setSwitchCode(e.target.value.replace(/\D/g, ''))}
                            className="flex-1 border rounded px-4 py-2 text-center text-2xl tracking-widest"
                            autoFocus
                          />
                          <button
                            onClick={handleSwitchVerify}
                            disabled={switchLoading || switchCode.length !== 6}
                            className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50"
                          >
                            {switchLoading ? 'Verifying...' : 'Verify & Switch'}
                          </button>
                        </div>
                        {switchData?.method === 'email' && (
                          <div className="text-center mt-2">
                            <button
                              onClick={handleSwitchResendEmail}
                              disabled={switchLoading}
                              className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 disabled:opacity-50"
                            >
                              <RefreshCw className={`w-3 h-3 ${switchLoading ? 'animate-spin' : ''}`} />
                              Resend Code
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {hasRole('Admin') ? (
                    <div className="flex items-center justify-between p-4 border rounded-lg border-red-200 bg-red-50">
                      <div>
                        <p className="font-medium text-red-900">Disable 2FA</p>
                        <p className="text-sm text-red-700">
                          Remove two-factor authentication from your account
                        </p>
                      </div>
                      <button
                        onClick={handleDisable2FA}
                        className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
                      >
                        Disable
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 p-4 border rounded-lg border-blue-200 bg-blue-50">
                      <Shield className="w-5 h-5 text-blue-600 flex-shrink-0" />
                      <p className="text-sm text-blue-800">
                        2FA is mandatory for all staff members and cannot be disabled.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Display Backup Codes Modal */}
          {backupCodes && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-lg p-6 max-w-md w-full">
                <h3 className="text-lg font-semibold mb-4">Save Your Backup Codes</h3>
                <div className="bg-yellow-50 border border-yellow-200 rounded p-4 mb-4">
                  <p className="text-sm text-yellow-800 mb-2">
                    ⚠️ Save these codes in a secure location. Each code can only be used once.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 mb-4 font-mono text-sm">
                  {backupCodes.map((code, index) => (
                    <div key={index} className="bg-gray-100 p-2 rounded text-center">
                      {code}
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => setBackupCodes(null)}
                  className="w-full bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                >
                  I've Saved These Codes
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* System Settings Tab (Admin Only) */}
      {activeTab === 'system' && systemSettings && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Password Policy</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="border rounded p-4">
                <p className="text-sm text-gray-600">Password Expiry</p>
                <p className="text-2xl font-bold">{systemSettings.passwordPolicy.expiryDays} days</p>
              </div>
              <div className="border rounded p-4">
                <p className="text-sm text-gray-600">Password History</p>
                <p className="text-2xl font-bold">{systemSettings.passwordPolicy.historyCount} passwords</p>
              </div>
              <div className="border rounded p-4">
                <p className="text-sm text-gray-600">Max Login Attempts</p>
                <p className="text-2xl font-bold">{systemSettings.passwordPolicy.maxLoginAttempts} attempts</p>
              </div>
              <div className="border rounded p-4">
                <p className="text-sm text-gray-600">Account Lock Duration</p>
                <p className="text-2xl font-bold">{systemSettings.passwordPolicy.lockDurationMinutes} minutes</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Two-Factor Authentication Settings</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="border rounded p-4">
                <p className="text-sm text-gray-600">Issuer</p>
                <p className="text-lg font-medium">{systemSettings.twoFactor.issuer}</p>
              </div>
              <div className="border rounded p-4">
                <p className="text-sm text-gray-600">Code Expiry</p>
                <p className="text-lg font-medium">{systemSettings.twoFactor.codeExpiryMinutes} minutes</p>
              </div>
              <div className="border rounded p-4">
                <p className="text-sm text-gray-600">Backup Codes Count</p>
                <p className="text-lg font-medium">{systemSettings.twoFactor.backupCodesCount} codes</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">JWT Settings</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="border rounded p-4">
                <p className="text-sm text-gray-600">Access Token Expiry</p>
                <p className="text-lg font-medium">{systemSettings.jwt.accessExpiry}</p>
              </div>
              <div className="border rounded p-4">
                <p className="text-sm text-gray-600">Refresh Token Expiry</p>
                <p className="text-lg font-medium">{systemSettings.jwt.refreshExpiry}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

