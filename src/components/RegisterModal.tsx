import React, { useEffect, useState } from 'react';
import {
  X,
  UserPlus,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertTriangle,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';

export interface RegisteredProfile {
  fullName: string;
  email: string;
  provider: 'gmail' | 'facebook';
}

interface RegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRegisterSuccess: (profile: RegisteredProfile) => void;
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

export const RegisterModal: React.FC<RegisterModalProps> = ({
  isOpen,
  onClose,
  onRegisterSuccess,
}) => {
  const [activeProvider, setActiveProvider] = useState<'form' | 'gmail' | 'facebook'>('form');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveProvider('form');
      setFullName('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setErrorMessage(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const handleOpenSocial = (provider: 'gmail' | 'facebook') => {
    setErrorMessage(null);
    setActiveProvider(provider);
  };

  const handleSocialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();

    if (cleanName.length < 2) {
      setErrorMessage('សូមបញ្ចូលឈ្មោះគណនី (យ៉ាងតិច ២ តួអក្សរ)!');
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      setErrorMessage('សូមបញ្ចូលអ៊ីមែលឱ្យបានត្រឹមត្រូវ (ឧ. name@gmail.com)!');
      return;
    }

    onRegisterSuccess({
      fullName: cleanName,
      email: cleanEmail,
      provider: activeProvider === 'facebook' ? 'facebook' : 'gmail',
    });
    onClose();
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const cleanPass = password.trim();

    if (cleanName.length < 2) {
      setErrorMessage('សូមបញ្ចូលឈ្មោះពេញ (យ៉ាងតិច ២ តួអក្សរ)!');
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      setErrorMessage('សូមបញ្ចូលអ៊ីមែល Gmail ឱ្យបានត្រឹមត្រូវ (ឧ. name@gmail.com)!');
      return;
    }
    if (cleanPass.length < 6) {
      setErrorMessage('ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ!');
      return;
    }
    if (cleanPass !== confirmPassword.trim()) {
      setErrorMessage('ការផ្ទៀងផ្ទាត់ពាក្យសម្ងាត់មិនត្រូវគ្នាទេ!');
      return;
    }

    onRegisterSuccess({
      fullName: cleanName,
      email: cleanEmail,
      provider: 'gmail',
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card register-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="register-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-title-row">
            <UserPlus size={20} className="text-amber" />
            <div>
              <h3 id="register-modal-title">ចុះឈ្មោះគណនីថ្មី (Register)</h3>
              <p className="register-modal-sub">
                បង្កើតគណនី Khmer Storyboard Studio តាម Gmail ឬ Facebook
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn-icon-close"
            onClick={onClose}
            title="បិទ"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {errorMessage && (
            <div className="alert-error" role="alert">
              <AlertTriangle size={16} />
              <span>{errorMessage}</span>
            </div>
          )}

          {activeProvider === 'form' ? (
            <>
              <div className="social-auth-stack">
                <button
                  type="button"
                  className="btn-social-google"
                  onClick={() => handleOpenSocial('gmail')}
                >
                  <GoogleIcon />
                  <span>បន្តជាមួយ Gmail (Continue with Google)</span>
                </button>

                <button
                  type="button"
                  className="btn-social-facebook"
                  onClick={() => handleOpenSocial('facebook')}
                >
                  <FacebookIcon />
                  <span>បន្តជាមួយ Facebook (Continue with Facebook)</span>
                </button>
              </div>

              <div className="register-divider">
                <span>ឬ ចុះឈ្មោះដោយបំពេញទម្រង់ Gmail</span>
              </div>

              <form onSubmit={handleFormSubmit} className="register-form">
                <div className="form-group">
                  <label htmlFor="reg-fullname">ឈ្មោះពេញ (Full Name)</label>
                  <div className="register-input-wrap">
                    <User size={16} className="register-input-icon" />
                    <input
                      id="reg-fullname"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="ឧ. Sokha Dara"
                      autoComplete="name"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="reg-email">អ៊ីមែល Gmail (Gmail Address)</label>
                  <div className="register-input-wrap">
                    <Mail size={16} className="register-input-icon" />
                    <input
                      id="reg-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="example@gmail.com"
                      autoComplete="email"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="reg-password">ពាក្យសម្ងាត់ (Password)</label>
                  <div className="register-input-wrap">
                    <Lock size={16} className="register-input-icon" />
                    <input
                      id="reg-password"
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
                      className="register-eye-btn"
                      onClick={() => setShowPassword(!showPassword)}
                      title={showPassword ? 'លាក់ពាក្យសម្ងាត់' : 'បង្ហាញពាក្យសម្ងាត់'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="reg-confirm-password">ផ្ទៀងផ្ទាត់ពាក្យសម្ងាត់ (Confirm Password)</label>
                  <div className="register-input-wrap">
                    <Lock size={16} className="register-input-icon" />
                    <input
                      id="reg-confirm-password"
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

                <p className="register-ui-note">
                  Frontend UI mode: ទិន្នន័យត្រូវបានរក្សាទុកក្នុង Browser សម្រាប់ការបង្ហាញ UI ដោយមិនទាមទារ Server OAuth ទេ។
                </p>

                <div className="register-actions">
                  <button type="button" className="btn-secondary" onClick={onClose}>
                    បោះបង់
                  </button>
                  <button type="submit" className="btn-primary">
                    <CheckCircle2 size={16} />
                    <span>ចុះឈ្មោះ (Register)</span>
                  </button>
                </div>
              </form>
            </>
          ) : (
            <form onSubmit={handleSocialSubmit} className="register-form">
              <div className={`register-social-banner ${activeProvider}`}>
                {activeProvider === 'gmail' ? <GoogleIcon /> : <FacebookIcon />}
                <div>
                  <strong>
                    {activeProvider === 'gmail'
                      ? 'ចុះឈ្មោះតាម Google / Gmail'
                      : 'ចុះឈ្មោះតាម Facebook'}
                  </strong>
                  <span>
                    Frontend UI Preview — បញ្ចូលឈ្មោះ និងអ៊ីមែលរបស់អ្នកដើម្បីបង្ហាញ Profile
                  </span>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="social-name">ឈ្មោះបង្ហាញ (Display Name)</label>
                <div className="register-input-wrap">
                  <User size={16} className="register-input-icon" />
                  <input
                    id="social-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={
                      activeProvider === 'gmail' ? 'ឧ. Sendara Khmer' : 'ឧ. Sendara Studio'
                    }
                    autoFocus
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="social-email">
                  {activeProvider === 'gmail'
                    ? 'អ៊ីមែល Gmail (Google Email)'
                    : 'អ៊ីមែល Facebook (Facebook Email)'}
                </label>
                <div className="register-input-wrap">
                  <Mail size={16} className="register-input-icon" />
                  <input
                    id="social-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      activeProvider === 'gmail'
                        ? 'yourname@gmail.com'
                        : 'yourname@facebook.com'
                    }
                    required
                  />
                </div>
              </div>

              <div className="register-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setErrorMessage(null);
                    setActiveProvider('form');
                  }}
                >
                  <ArrowLeft size={15} />
                  <span>ត្រឡប់ក្រោយ</span>
                </button>
                <button
                  type="submit"
                  className={
                    activeProvider === 'facebook' ? 'btn-social-facebook-submit' : 'btn-primary'
                  }
                >
                  <CheckCircle2 size={16} />
                  <span>
                    {activeProvider === 'gmail'
                      ? 'បញ្ជាក់ការចុះឈ្មោះ Gmail'
                      : 'បញ្ជាក់ការចុះឈ្មោះ Facebook'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
