import React, { useState } from 'react';
import {
  Film,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  KeyRound,
  ArrowLeft,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import {
  continueWithSocial,
  getRecentAccounts,
  isValidEmail,
  loginWithEmail,
  registerAccount,
  requestPasswordReset,
  resetAccountPassword,
  type AuthUser,
} from '../api/auth';

interface AuthScreenProps {
  onAuthSuccess: (user: AuthUser, message?: string) => void;
}

const GoogleIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.3-2.04 3.01l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.49 0-.72-.06-1.41-.19-2.08H12z"
    />
    <path
      fill="#34A853"
      d="M12 22c2.75 0 5.06-.91 6.75-2.46l-3.3-2.56c-.91.61-2.08.98-3.45.98-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64C4.57 19.74 8.01 22 12 22z"
    />
    <path
      fill="#FBBC05"
      d="M6.3 13.76A5.99 5.99 0 0 1 5.98 12c0-.61.11-1.2.32-1.76V7.6H2.89A9.98 9.98 0 0 0 2 12c0 1.61.39 3.13 1.07 4.4l3.23-2.64z"
    />
    <path
      fill="#4285F4"
      d="M12 6.04c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.05 2.99 14.74 2 12 2 8.01 2 4.57 4.26 2.89 7.6l3.41 2.64c.8-2.41 3.05-4.2 5.7-4.2z"
    />
  </svg>
);

const FacebookIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#FFFFFF"
      d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.87.24-1.46 1.5-1.46h1.6V4.95c-.28-.04-1.23-.12-2.34-.12-2.32 0-3.9 1.42-3.9 4.02V11H7.7v3h2.66v8h3.14z"
    />
  </svg>
);

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthSuccess }) => {
  const [view, setView] = useState<'login' | 'register' | 'social' | 'forgot'>('login');
  const [socialProvider, setSocialProvider] = useState<'gmail' | 'facebook'>('gmail');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Forgot password state
  const [resetReady, setResetReady] = useState(false);
  const [resetMode, setResetMode] = useState<'server' | 'offline'>('server');
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const recentAccounts = getRecentAccounts();

  const switchMainTab = (next: 'login' | 'register') => {
    setErrorMessage(null);
    setPassword('');
    setConfirmPassword('');
    setView(next);
  };

  const openSocialFlow = (provider: 'gmail' | 'facebook') => {
    setErrorMessage(null);
    setSocialProvider(provider);
    setView('social');
  };

  const openForgotFlow = () => {
    setErrorMessage(null);
    setResetReady(false);
    setResetNotice(null);
    setResetCode('');
    setNewPassword('');
    setConfirmNewPassword('');
    setView('forgot');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!isValidEmail(email) || !password.trim()) {
      setErrorMessage('សូមបញ្ចូលអ៊ីមែល Gmail និងពាក្យសម្ងាត់ឱ្យបានត្រឹមត្រូវ!');
      return;
    }

    setIsLoading(true);
    try {
      const res = await loginWithEmail(email, password);
      if (res.success && res.user) {
        onAuthSuccess(res.user, res.message);
      } else {
        setErrorMessage(res.error || 'អ៊ីមែល ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវទេ!');
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'មានបញ្ហាបច្ចេកទេសក្នុងការ Login');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (fullName.trim().length < 2) {
      setErrorMessage('សូមបញ្ចូលឈ្មោះពេញ (យ៉ាងតិច ២ តួអក្សរ)!');
      return;
    }
    if (!isValidEmail(email)) {
      setErrorMessage('សូមបញ្ចូលអ៊ីមែល Gmail ឱ្យបានត្រឹមត្រូវ!');
      return;
    }
    if (password.trim().length < 6) {
      setErrorMessage('ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ!');
      return;
    }
    if (password.trim() !== confirmPassword.trim()) {
      setErrorMessage('ការផ្ទៀងផ្ទាត់ពាក្យសម្ងាត់មិនត្រូវគ្នាទេ!');
      return;
    }

    setIsLoading(true);
    try {
      const res = await registerAccount(fullName, email, password, 'gmail');
      if (res.success && res.user) {
        onAuthSuccess(res.user, res.message);
      } else {
        setErrorMessage(res.error || 'មិនអាចចុះឈ្មោះបានទេ!');
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'មានបញ្ហាក្នុងការចុះឈ្មោះ');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSocialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (fullName.trim().length < 2) {
      setErrorMessage('សូមបញ្ចូលឈ្មោះគណនី (យ៉ាងតិច ២ តួអក្សរ)!');
      return;
    }
    if (!isValidEmail(email)) {
      setErrorMessage('សូមបញ្ចូលអ៊ីមែលឱ្យបានត្រឹមត្រូវ!');
      return;
    }

    setIsLoading(true);
    try {
      const res = await continueWithSocial(fullName, email, socialProvider);
      if (res.success && res.user) {
        onAuthSuccess(res.user, res.message);
      } else {
        setErrorMessage(res.error || 'មិនអាចភ្ជាប់គណនីបានទេ!');
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'មានបញ្ហាក្នុងការភ្ជាប់គណនី');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickSocialLogin = async (acct: AuthUser) => {
    setErrorMessage(null);
    if (acct.authMethod !== 'social') {
      setEmail(acct.email);
      setPassword('');
      setView('login');
      return;
    }
    setIsLoading(true);
    try {
      const res = await continueWithSocial(acct.fullName, acct.email, acct.provider);
      if (res.success && res.user) {
        onAuthSuccess(res.user, res.message);
      } else {
        setErrorMessage(res.error || 'មិនអាចចូលប្រើប្រាស់បានទេ!');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!isValidEmail(email)) {
      setErrorMessage('សូមបញ្ចូលអ៊ីមែលដែលបានចុះឈ្មោះ!');
      return;
    }

    setIsLoading(true);
    try {
      const res = await requestPasswordReset(email);
      setResetMode(res.mode);
      if (res.success) {
        setResetReady(true);
        setResetNotice(res.message || null);
      } else {
        setErrorMessage(res.error || 'មិនអាចស្នើសុំកំណត់ពាក្យសម្ងាត់ថ្មីបានទេ!');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (resetMode === 'server' && !resetCode.trim()) {
      setErrorMessage('សូមបញ្ចូលលេខកូដផ្ទៀងផ្ទាត់ ៦ ខ្ទង់ពី Server Console!');
      return;
    }
    if (newPassword.trim().length < 6) {
      setErrorMessage('ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងតិច ៦ តួអក្សរ!');
      return;
    }
    if (newPassword.trim() !== confirmNewPassword.trim()) {
      setErrorMessage('ការផ្ទៀងផ្ទាត់ពាក្យសម្ងាត់ថ្មីមិនត្រូវគ្នាទេ!');
      return;
    }

    setIsLoading(true);
    try {
      const res = await resetAccountPassword(email, resetCode, newPassword, resetMode);
      if (res.success && res.user) {
        onAuthSuccess(res.user, res.message);
      } else {
        setErrorMessage(res.error || 'មិនអាចកំណត់ពាក្យសម្ងាត់ថ្មីបានទេ!');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-root-container">
      <div className="auth-card-wrapper">
        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-brand-icon">
              <Film size={30} />
            </div>
            <h1>Khmer Storyboard Studio</h1>
            <p className="auth-subtitle">
              ប្រព័ន្ធគ្រប់គ្រង និងផលិត Storyboard វីដេអូ AI បែបកម្ពុជា
            </p>
          </div>

          {(view === 'login' || view === 'register') && (
            <div className="auth-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={view === 'login'}
                className={`auth-tab-btn ${view === 'login' ? 'active' : ''}`}
                onClick={() => switchMainTab('login')}
              >
                <LogIn size={15} />
                <span>ចូលប្រើប្រាស់ (Login)</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === 'register'}
                className={`auth-tab-btn ${view === 'register' ? 'active' : ''}`}
                onClick={() => switchMainTab('register')}
              >
                <UserPlus size={15} />
                <span>ចុះឈ្មោះថ្មី (Register)</span>
              </button>
            </div>
          )}

          {errorMessage && (
            <div className="auth-error-banner" role="alert">
              <span>⚠️ {errorMessage}</span>
            </div>
          )}

          {(view === 'login' || view === 'register') && (
            <>
              <div className="auth-social-stack">
                <button
                  type="button"
                  className="auth-btn-google"
                  onClick={() => openSocialFlow('gmail')}
                  disabled={isLoading}
                >
                  <GoogleIcon />
                  <span>បន្តជាមួយ Gmail (Continue with Google)</span>
                </button>
                <button
                  type="button"
                  className="auth-btn-facebook"
                  onClick={() => openSocialFlow('facebook')}
                  disabled={isLoading}
                >
                  <FacebookIcon />
                  <span>បន្តជាមួយ Facebook (Continue with Facebook)</span>
                </button>
              </div>

              {recentAccounts.length > 0 && view === 'login' && (
                <div className="auth-recent-box">
                  <span className="auth-recent-label">គណនីធ្លាប់ចូលប្រើប្រាស់៖</span>
                  <div className="auth-recent-chips">
                    {recentAccounts.map((acct) => (
                      <button
                        key={acct.email}
                        type="button"
                        className="auth-recent-chip"
                        onClick={() => handleQuickSocialLogin(acct)}
                        disabled={isLoading}
                        title={`ចូលប្រើប្រាស់ជា ${acct.fullName} (${acct.email})`}
                      >
                        <span className={`auth-chip-dot ${acct.provider}`} />
                        <span>{acct.fullName}</span>
                        <small>{acct.provider === 'facebook' ? 'FB' : 'Gmail'}</small>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="auth-divider">
                <span>
                  {view === 'login'
                    ? 'ឬ Login ដោយប្រើអ៊ីមែល Gmail'
                    : 'ឬ ចុះឈ្មោះដោយបំពេញទម្រង់ Gmail'}
                </span>
              </div>
            </>
          )}

          {view === 'login' && (
            <form onSubmit={handleLoginSubmit} className="auth-form">
              <div className="auth-field">
                <label htmlFor="auth-login-email">អ៊ីមែល (Gmail / Email)</label>
                <div className="auth-input-wrap">
                  <Mail size={17} className="auth-input-icon" />
                  <input
                    id="auth-login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@gmail.com"
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <div className="auth-label-row">
                  <label htmlFor="auth-login-password">ពាក្យសម្ងាត់ (Password)</label>
                  <button
                    type="button"
                    className="auth-link-btn"
                    onClick={openForgotFlow}
                    disabled={isLoading}
                  >
                    ភ្លេចពាក្យសម្ងាត់?
                  </button>
                </div>
                <div className="auth-input-wrap">
                  <Lock size={17} className="auth-input-icon" />
                  <input
                    id="auth-login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="បញ្ចូលពាក្យសម្ងាត់..."
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="auth-eye-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    title={showPassword ? 'លាក់ពាក្យសម្ងាត់' : 'បង្ហាញពាក្យសម្ងាត់'}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="auth-submit-btn" disabled={isLoading}>
                {isLoading ? (
                  <span>កំពុងផ្ទៀងផ្ទាត់...</span>
                ) : (
                  <>
                    <LogIn size={18} />
                    <span>Login ចូលប្រើប្រាស់</span>
                  </>
                )}
              </button>

              <p className="auth-switch-hint">
                មិនទាន់មានគណនីមែនទេ?{' '}
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={() => switchMainTab('register')}
                >
                  ចុះឈ្មោះថ្មីនៅទីនេះ
                </button>
              </p>
            </form>
          )}

          {view === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="auth-form">
              <div className="auth-field">
                <label htmlFor="auth-reg-name">ឈ្មោះពេញ (Full Name)</label>
                <div className="auth-input-wrap">
                  <User size={17} className="auth-input-icon" />
                  <input
                    id="auth-reg-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="ឧ. Sokha Dara"
                    autoComplete="name"
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="auth-reg-email">អ៊ីមែល Gmail (Gmail Address)</label>
                <div className="auth-input-wrap">
                  <Mail size={17} className="auth-input-icon" />
                  <input
                    id="auth-reg-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@gmail.com"
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="auth-reg-password">ពាក្យសម្ងាត់ (Password)</label>
                <div className="auth-input-wrap">
                  <Lock size={17} className="auth-input-icon" />
                  <input
                    id="auth-reg-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="យ៉ាងតិច ៦ តួអក្សរ..."
                    autoComplete="new-password"
                    minLength={6}
                    required
                  />
                  <button
                    type="button"
                    className="auth-eye-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    title={showPassword ? 'លាក់ពាក្យសម្ងាត់' : 'បង្ហាញពាក្យសម្ងាត់'}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="auth-reg-confirm">ផ្ទៀងផ្ទាត់ពាក្យសម្ងាត់ (Confirm Password)</label>
                <div className="auth-input-wrap">
                  <Lock size={17} className="auth-input-icon" />
                  <input
                    id="auth-reg-confirm"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="បញ្ចូលពាក្យសម្ងាត់ម្តងទៀត..."
                    autoComplete="new-password"
                    minLength={6}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="auth-submit-btn" disabled={isLoading}>
                {isLoading ? (
                  <span>កំពុងបង្កើតគណនី...</span>
                ) : (
                  <>
                    <UserPlus size={18} />
                    <span>ចុះឈ្មោះ & ចូលប្រើប្រាស់</span>
                  </>
                )}
              </button>

              <p className="auth-switch-hint">
                មានគណនីរួចហើយមែនទេ?{' '}
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={() => switchMainTab('login')}
                >
                  Login នៅទីនេះ
                </button>
              </p>
            </form>
          )}

          {view === 'social' && (
            <form onSubmit={handleSocialSubmit} className="auth-form">
              <div className={`auth-social-banner ${socialProvider}`}>
                {socialProvider === 'gmail' ? <GoogleIcon /> : <FacebookIcon />}
                <div>
                  <strong>
                    {socialProvider === 'gmail'
                      ? 'ចុះឈ្មោះ / ចូលប្រើតាម Google (Gmail)'
                      : 'ចុះឈ្មោះ / ចូលប្រើតាម Facebook'}
                  </strong>
                  <span>បញ្ចូលឈ្មោះ និងអ៊ីមែលគណនីរបស់អ្នក ដើម្បីចូលប្រើប្រាស់ភ្លាមៗ</span>
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="auth-social-name">ឈ្មោះគណនី (Display Name)</label>
                <div className="auth-input-wrap">
                  <User size={17} className="auth-input-icon" />
                  <input
                    id="auth-social-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={
                      socialProvider === 'gmail' ? 'ឧ. Sendara Khmer' : 'ឧ. Sendara Studio'
                    }
                    autoFocus
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="auth-social-email">
                  {socialProvider === 'gmail'
                    ? 'អ៊ីមែល Gmail'
                    : 'អ៊ីមែល Facebook / Gmail'}
                </label>
                <div className="auth-input-wrap">
                  <Mail size={17} className="auth-input-icon" />
                  <input
                    id="auth-social-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="yourname@gmail.com"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className={
                  socialProvider === 'facebook' ? 'auth-submit-btn facebook' : 'auth-submit-btn'
                }
                disabled={isLoading}
              >
                <CheckCircle2 size={18} />
                <span>
                  {isLoading
                    ? 'កំពុងភ្ជាប់...'
                    : socialProvider === 'gmail'
                      ? 'ចូលប្រើប្រាស់តាម Gmail'
                      : 'ចូលប្រើប្រាស់តាម Facebook'}
                </span>
              </button>

              <button
                type="button"
                className="auth-back-btn"
                onClick={() => switchMainTab('login')}
                disabled={isLoading}
              >
                <ArrowLeft size={15} />
                <span>ត្រឡប់ទៅ Login វិញ</span>
              </button>
            </form>
          )}

          {view === 'forgot' && (
            <form
              onSubmit={resetReady ? handleConfirmReset : handleRequestReset}
              className="auth-form"
            >
              <div className="auth-reset-pill">
                <KeyRound size={15} />
                <span>កំណត់ពាក្យសម្ងាត់ថ្មី (Reset Password)</span>
              </div>

              {resetNotice && (
                <div className="auth-notice-box">
                  <p>{resetNotice}</p>
                  {resetMode === 'server' && (
                    <button
                      type="button"
                      className="auth-resend-btn"
                      onClick={(e) => handleRequestReset(e as unknown as React.FormEvent)}
                      disabled={isLoading}
                    >
                      <RefreshCw size={13} />
                      <span>ស្នើសុំលេខកូដថ្មី</span>
                    </button>
                  )}
                </div>
              )}

              <div className="auth-field">
                <label htmlFor="auth-forgot-email">អ៊ីមែលគណនី (Email)</label>
                <div className="auth-input-wrap">
                  <Mail size={17} className="auth-input-icon" />
                  <input
                    id="auth-forgot-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@gmail.com"
                    disabled={resetReady}
                    autoFocus
                    required
                  />
                </div>
              </div>

              {resetReady && (
                <>
                  {resetMode === 'server' && (
                    <div className="auth-field">
                      <label htmlFor="auth-reset-code">លេខកូដផ្ទៀងផ្ទាត់ ៦ ខ្ទង់ (Reset Code)</label>
                      <div className="auth-input-wrap">
                        <KeyRound size={17} className="auth-input-icon" />
                        <input
                          id="auth-reset-code"
                          type="text"
                          value={resetCode}
                          onChange={(e) => setResetCode(e.target.value)}
                          placeholder="បញ្ចូលលេខកូដ ៦ ខ្ទង់ពី Server Console..."
                          autoFocus
                          required
                        />
                      </div>
                    </div>
                  )}

                  <div className="auth-field">
                    <label htmlFor="auth-new-pass">ពាក្យសម្ងាត់ថ្មី (New Password)</label>
                    <div className="auth-input-wrap">
                      <Lock size={17} className="auth-input-icon" />
                      <input
                        id="auth-new-pass"
                        type={showPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="យ៉ាងតិច ៦ តួអក្សរ..."
                        minLength={6}
                        required
                      />
                      <button
                        type="button"
                        className="auth-eye-btn"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                  </div>

                  <div className="auth-field">
                    <label htmlFor="auth-confirm-new-pass">ផ្ទៀងផ្ទាត់ពាក្យសម្ងាត់ថ្មី</label>
                    <div className="auth-input-wrap">
                      <Lock size={17} className="auth-input-icon" />
                      <input
                        id="auth-confirm-new-pass"
                        type={showPassword ? 'text' : 'password'}
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        placeholder="បញ្ចូលពាក្យសម្ងាត់ថ្មីម្តងទៀត..."
                        minLength={6}
                        required
                      />
                    </div>
                  </div>
                </>
              )}

              <button type="submit" className="auth-submit-btn" disabled={isLoading}>
                <CheckCircle2 size={18} />
                <span>
                  {isLoading
                    ? 'កំពុងដំណើរការ...'
                    : resetReady
                      ? 'កំណត់ពាក្យសម្ងាត់ថ្មី & ចូលប្រើប្រាស់'
                      : 'បន្ត (Reset Password)'}
                </span>
              </button>

              <button
                type="button"
                className="auth-back-btn"
                onClick={() => switchMainTab('login')}
                disabled={isLoading}
              >
                <ArrowLeft size={15} />
                <span>ត្រឡប់ទៅ Login វិញ</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
