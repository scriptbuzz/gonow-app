
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { User } from '../types';
import LanguageSwitcher from './LanguageSwitcher';
import { Lock, Mail, Phone, LogIn, AlertCircle, Eye, EyeOff, Scale } from 'lucide-react';
import TermsModal from './TermsModal';

interface LoginPageProps {
  users: User[];
  onLogin: (user: User) => void;
}

const LoginPage: React.FC<LoginPageProps> = ({ users, onLogin }) => {
  const { t } = useTranslation();
  const [identifier, setIdentifier] = useState(''); // Email or Phone
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Find user by email OR phone number
    const user = users.find(u =>
      (u.email.toLowerCase() === identifier.toLowerCase() || u.phoneNumber === identifier) &&
      u.password === password
    );

    if (user) {
      onLogin(user);
    } else {
      setError(t('login.invalidCredentials'));
    }
  };

  // Demo helper to pre-fill credentials
  const demoLogin = (email: string) => {
    setIdentifier(email);
    setPassword('password123');
  };

  return (
    <div className="min-h-screen bg-brand flex items-center justify-center p-4 font-sans relative">
      <div className="absolute top-4 right-4 md:top-6 md:right-6">
        <LanguageSwitcher />
      </div>
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="bg-brand p-8 text-center">
          <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm">
            <Lock className="text-white" size={32} />
          </div>
          <h1 className="display-title text-white mb-2">{t('appTitle')}</h1>
          <p className="text-indigo-100">{t('login.subtitle')}</p>
          <p className="text-indigo-200 text-xs mt-2">v0.1.0</p>
        </div>

        <div className="p-8">
          <form onSubmit={handleLogin} className="space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm flex items-start gap-2">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">{t('login.emailOrPhone')}</label>
              <div className="relative">
                <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none text-gray-400">
                  <Mail size={18} />
                </div>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className={`relative w-full pl-10 pr-4 py-3 rounded-xl border ${error ? 'border-red-300 bg-red-50' : 'border-gray-200'} focus:ring-2 focus:ring-indigo-100 focus:border-brand-hover outline-none transition-all`}
                  placeholder={t('login.emailPlaceholder')}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">{t('login.password')}</label>
              <div className="relative">
                <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none text-gray-400">
                  <Lock size={18} />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`block w-full ps-10 pe-10 py-3 rounded-xl border ${error ? 'border-red-300 bg-red-50' : 'border-gray-200'} focus:ring-2 focus:ring-indigo-100 focus:border-brand-hover outline-none transition-all`}
                  placeholder={t('login.passwordPlaceholder')}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 end-0 pe-3 flex items-center text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-brand text-white py-3 rounded-xl font-bold hover:bg-brand-hover transition-all shadow-lg shadow-indigo-100 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <LogIn size={18} />
              {t('login.signIn')}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-gray-100">
            <p className="text-xs text-center text-gray-500 mb-4 uppercase tracking-wider">{t('login.demoTitle')}</p>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => demoLogin('manager@yourcompany.com')} className="text-xs py-1.5 px-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded text-gray-600 transition-colors">
                {t('login.loginAsManager')}
              </button>
              <button onClick={() => demoLogin('khalil@yourcompany.com')} className="text-xs py-1.5 px-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded text-gray-600 transition-colors">
                {t('login.loginAsEmployee')}
              </button>
            </div>
          </div>
        </div>
        </div>
        <div className="bg-gray-50 p-4 border-t border-gray-100 text-center">
            <button 
                onClick={() => setShowTerms(true)}
                className="text-xs text-indigo-400 hover:text-indigo-600 font-medium transition-colors flex items-center justify-center gap-1.5 mx-auto"
            >
                <Scale size={12} />
                {t('aboutPage.terms.title')}
            </button>
        </div>
      </div>
      <TermsModal isOpen={showTerms} onClose={() => setShowTerms(false)} />
    </div >
  );
};

export default LoginPage;
