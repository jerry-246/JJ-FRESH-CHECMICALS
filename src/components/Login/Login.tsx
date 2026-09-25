import React, { useState } from 'react';
import {
  ShoppingCart,
  Eye,
  EyeOff,
  AlertCircle,
  Moon,
  Sun,
  HelpCircle,
  X,
  KeyRound,
  Check,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { api } from '../../services/api';
import { reportError, notifySuccess } from '../../utils/errorBus';
import { initTheme, toggleTheme, ThemeMode } from '../../utils/theme';
import { DEFAULT_SECURITY_QUESTION } from '../../data/seedData';

export const Login: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState<ThemeMode>(() => initTheme());
  const { login, settings } = useStore();

  const [showForgot, setShowForgot] = useState(false);
  const [forgotStep, setForgotStep] = useState<'identity' | 'question'>('identity');
  const [forgotIdent, setForgotIdent] = useState('');
  const [forgotQuestion, setForgotQuestion] = useState(DEFAULT_SECURITY_QUESTION);
  const [forgotAnswer, setForgotAnswer] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotDone, setForgotDone] = useState(false);
  const [showForgotNew, setShowForgotNew] = useState(false);
  const [showForgotConfirm, setShowForgotConfirm] = useState(false);

  const handleToggleDarkMode = () => {
    const next = toggleTheme(isDarkMode);
    setIsDarkMode(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanUsername = username.trim();
    if (!cleanUsername || !password) {
      setError('Please enter your username and password.');
      return;
    }

    setIsLoading(true);

    try {
      const success = await login(cleanUsername, password);
      if (!success) {
        setError('Invalid username or password. Please check your credentials.');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      const isKnown = /No account found|deactivated|Incorrect password|Invalid username|wrong answer|contact your administrator/i.test(message);
      setError(
        isKnown
          ? message
          : 'Unable to sign in right now. Please check your connection and try again.'
      );
      reportError(err, 'Login');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCloseForgot = () => {
    setShowForgot(false);
    setForgotStep('identity');
    setForgotIdent('');
    setForgotAnswer('');
    setForgotNewPassword('');
    setForgotConfirmPassword('');
    setForgotError('');
    setForgotDone(false);
  };

  const handleFindAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    const ident = forgotIdent.trim();
    if (!ident) {
      setForgotError('Enter your username or email.');
      return;
    }
    setForgotLoading(true);
    try {
      const question = await api.getSecurityQuestion(ident);
      setForgotQuestion(question);
      setForgotStep('question');
    } catch (err) {
      if (err instanceof Error) {
        setForgotError(err.message);
      } else {
        setForgotError('Unable to look up that account. Please try again.');
        reportError(err, 'Password reset');
      }
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');

    const answer = forgotAnswer.trim();
    if (!answer) {
      setForgotError('Please answer the security question.');
      return;
    }
    if (forgotNewPassword.length < 4) {
      setForgotError('New password must be at least 4 characters long.');
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setForgotError('New passwords do not match.');
      return;
    }

    setForgotLoading(true);
    try {
      const ok = await api.resetPassword(forgotIdent.trim(), answer, forgotNewPassword);
      if (!ok) {
        setForgotError('Security answer is incorrect. Please try again.');
        return;
      }
      setForgotDone(true);
      notifySuccess('Password reset successful. You can now sign in.', 'Password Reset');
    } catch (err) {
      if (err instanceof Error) {
        setForgotError(err.message);
      } else {
        setForgotError('Unable to reset the password right now. Please try again.');
        reportError(err, 'Password reset');
      }
    } finally {
      setForgotLoading(false);
    }
  };

  const businessName = settings.businessName || 'JJ Fresh Chemicals';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Dark mode toggle */}
        <div className="flex justify-end mb-2">
          <button
            onClick={handleToggleDarkMode}
            className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors text-slate-200"
            title={isDarkMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDarkMode === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>

        {/* Logo and Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-emerald-500 rounded-2xl mb-4 shadow-lg shadow-emerald-500/30 overflow-hidden">
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt="logo" className="w-full h-full object-cover" />
            ) : (
              <ShoppingCart size={40} className="text-white" />
            )}
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">{businessName}</h1>
          <p className="text-slate-400">Multi-Branch POS & Inventory System</p>
        </div>

        {/* Login Form */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-8">
          <h2 className="text-2xl font-semibold text-slate-800 dark:text-white mb-6 text-center">
            Welcome Back
          </h2>

          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-red-600 dark:text-red-400">
              <AlertCircle size={18} />
              <span className="text-sm">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all text-slate-800 dark:text-white"
                placeholder="Enter your username"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all text-slate-800 dark:text-white pr-12"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-300 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          {/* Forgot Password Help */}
          <div className="mt-6 text-center space-y-1">
            <button
              type="button"
              onClick={() => {
                setForgotStep('identity');
                setForgotError('');
                setForgotDone(false);
                setShowForgot(true);
              }}
              className="inline-flex items-center gap-1.5 text-sm text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              <HelpCircle size={16} />
              Forgot your password?
            </button>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Still stuck? Contact your administrator
            </p>
          </div>
        </div>

        {/* Forgot Password Modal */}
        {showForgot && (
          <div className="fixed inset-0 bg-black/60 z-50 overflow-y-auto flex items-start justify-center p-4">
            <div className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-md my-auto shadow-2xl">
              <div className="p-6 border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg flex items-center justify-center">
                      <KeyRound size={20} className="text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-slate-800 dark:text-white">Reset Password</h3>
                      <p className="text-xs text-slate-500">Recover your access without email</p>
                    </div>
                  </div>
                  <button
                    onClick={handleCloseForgot}
                    className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
                  >
                    <X size={20} className="text-slate-400" />
                  </button>
                </div>
              </div>

              {forgotDone ? (
                <div className="p-8 text-center">
                  <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Check size={32} className="text-green-600" />
                  </div>
                  <h4 className="text-lg font-semibold text-slate-800 dark:text-white mb-2">Password Reset!</h4>
                  <p className="text-sm text-slate-500">You can now sign in with your new password.</p>
                  <button
                    onClick={handleCloseForgot}
                    className="mt-6 px-6 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-lg transition-colors"
                  >
                    Back to Sign In
                  </button>
                </div>
              ) : forgotStep === 'identity' ? (
                <form onSubmit={handleFindAccount} className="p-6 space-y-4">
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Enter your username or email to verify your identity.
                  </p>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Username or Email *
                    </label>
                    <input
                      type="text"
                      value={forgotIdent}
                      onChange={(e) => setForgotIdent(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none text-slate-800 dark:text-white"
                      placeholder="e.g. jerry"
                    />
                  </div>
                  {forgotError && (
                    <div className="p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-red-600 dark:text-red-400">
                      <AlertCircle size={18} />
                      <span className="text-sm">{forgotError}</span>
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-300 text-white font-medium rounded-lg transition-colors"
                  >
                    {forgotLoading ? 'Checking...' : 'Continue'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetPassword} className="p-6 space-y-4">
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                    <p className="text-sm text-blue-700 dark:text-blue-400">
                      <strong>Security question:</strong> {forgotQuestion}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Answer *
                    </label>
                    <input
                      type="text"
                      value={forgotAnswer}
                      onChange={(e) => setForgotAnswer(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none text-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      New Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showForgotNew ? 'text' : 'password'}
                        value={forgotNewPassword}
                        onChange={(e) => setForgotNewPassword(e.target.value)}
                        className="w-full px-4 py-2.5 pr-10 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none text-slate-800 dark:text-white"
                        placeholder="Min 4 characters"
                      />
                      <button
                        type="button"
                        onClick={() => setShowForgotNew(!showForgotNew)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                      >
                        {showForgotNew ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Confirm New Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showForgotConfirm ? 'text' : 'password'}
                        value={forgotConfirmPassword}
                        onChange={(e) => setForgotConfirmPassword(e.target.value)}
                        className="w-full px-4 py-2.5 pr-10 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none text-slate-800 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowForgotConfirm(!showForgotConfirm)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                      >
                        {showForgotConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                  {forgotError && (
                    <div className="p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-red-600 dark:text-red-400">
                      <AlertCircle size={18} />
                      <span className="text-sm">{forgotError}</span>
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-300 text-white font-medium rounded-lg transition-colors"
                  >
                    {forgotLoading ? 'Resetting...' : 'Reset Password'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotStep('identity');
                      setForgotError('');
                    }}
                    className="w-full text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    Back
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <p className="text-center text-slate-500 text-sm mt-6">
          © 2024 {businessName}. All rights reserved.
        </p>
      </div>
    </div>
  );
};