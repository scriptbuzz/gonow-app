
import React, { useState } from 'react';
import { User } from '../types';
import { Lock, Mail, Phone, LogIn, AlertCircle, Eye, EyeOff } from 'lucide-react';

interface LoginPageProps {
  users: User[];
  onLogin: (user: User) => void;
}

const LoginPage: React.FC<LoginPageProps> = ({ users, onLogin }) => {
  const [identifier, setIdentifier] = useState(''); // Email or Phone
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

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
      setError('Invalid credentials. Please check your email/phone and password.');
    }
  };

  // Demo helper to pre-fill credentials
  const demoLogin = (email: string) => {
    setIdentifier(email);
    setPassword('password123');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 font-sans">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="bg-indigo-600 p-8 text-center">
          <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm">
            <Lock className="text-white" size={32} />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">GoNow Planner</h1>
          <p className="text-indigo-100">Secure Task Management for Teams</p>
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
              <label className="block text-sm font-medium text-gray-700">Email or Phone Number</label>
              <div className="relative">
                <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none text-gray-400">
                  <Mail size={18} />
                </div>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="block w-full ps-10 pe-3 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                  placeholder="name@company.com or 555-0123"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none text-gray-400">
                  <Lock size={18} />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full ps-10 pe-10 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                  placeholder="••••••••"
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
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-lg font-medium transition-all shadow-lg shadow-indigo-200 hover:shadow-xl"
            >
              <LogIn size={18} />
              Sign In
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-gray-100">
            <p className="text-xs text-center text-gray-500 mb-4 uppercase tracking-wider">Demo Credentials (Password: password123)</p>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => demoLogin('rabee@company.com')} className="text-xs py-1.5 px-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded text-gray-600 transition-colors">
                Login as Manager
              </button>
              <button onClick={() => demoLogin('mohammed@company.com')} className="text-xs py-1.5 px-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded text-gray-600 transition-colors">
                Login as Employee
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
