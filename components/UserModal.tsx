
import React, { useState, useEffect } from 'react';
import { X, User as UserIcon, Shield, Mail, Phone, Lock } from 'lucide-react';
import { User, Role } from '../types';
import ConfirmationModal, { ModalVariant } from './ConfirmationModal';

interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (user: Omit<User, 'id'> | User) => void;
  existingUser?: User | null;
}

import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';

const UserModal: React.FC<UserModalProps> = ({ isOpen, onClose, onSave, existingUser }) => {
  const { t } = useTranslation();
  const { userRole } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [role, setRole] = useState<Role>(Role.EMPLOYEE);
  const [password, setPassword] = useState('');

  // Confirmation State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    variant: ModalVariant;
    onConfirm: () => void;
  }>({ isOpen: false, title: '', message: '', variant: 'warning', onConfirm: () => { } });

  useEffect(() => {
    if (isOpen) {
      if (existingUser) {
        setName(existingUser.name);
        setEmail(existingUser.email);
        setPhoneNumber(existingUser.phoneNumber || '');
        setRole(existingUser.role);
        setPassword(existingUser.password || '');
      } else {
        setName('');
        setEmail('');
        setPhoneNumber('');
        setRole(Role.EMPLOYEE);
        setPassword('password123'); // Default for new users
      }
    }
  }, [isOpen, existingUser]);

  const hasUnsavedChanges = () => {
    if (existingUser) {
      if (name !== existingUser.name) return true;
      if (email !== existingUser.email) return true;
      if (phoneNumber !== (existingUser.phoneNumber || '')) return true;
      if (role !== existingUser.role) return true;
      // Password usually empty when editing unless changed
      // But we initialized it to existingUser.password || ''
      if (password !== (existingUser.password || '')) return true;
    } else {
      if (name !== '') return true;
      if (email !== '') return true;
      if (phoneNumber !== '') return true;
      if (role !== Role.EMPLOYEE) return true;
      if (password !== 'password123') return true;
    }
    return false;
  };

  const handleClose = () => {
    if (hasUnsavedChanges()) {
      setConfirmModal({
        isOpen: true,
        title: t('common.unsavedChanges'),
        message: t('common.confirmDiscard'),
        variant: 'warning',
        onConfirm: () => {
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
          onClose();
        }
      });
    } else {
      onClose();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const userData = {
      name,
      email,
      phoneNumber,
      role,
      password,
      ...(existingUser && { id: existingUser.id })
    };

    onSave(userData as any);
    onClose();
  };

  if (!isOpen) return null;

  const roleOptions = [
    { r: Role.ADMINISTRATOR, label: t('team.administrator'), desc: t('userModal.administratorDesc') },
    { r: Role.MANAGER, label: t('team.manager'), desc: t('userModal.managerDesc') },
    { r: Role.EMPLOYEE, label: t('team.employee'), desc: t('userModal.employeeDesc') },
    { r: Role.VIEWER, label: t('team.viewer'), desc: t('userModal.viewerDesc') },
    { r: Role.PENDING, label: t('team.pending'), desc: t('userModal.pendingDesc') },
  ].filter(option => {
    // Only Administrators can create/assign Administrator role
    if (option.r === Role.ADMINISTRATOR && userRole !== Role.ADMINISTRATOR) {
      return false;
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 backdrop-blur-sm md:p-4">
      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        variant={confirmModal.variant}
        confirmLabel={t('common.discard')}
      />
      <div className="bg-white w-full h-full md:h-auto md:max-h-[90vh] md:max-w-md md:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-slide-up-mobile md:animate-fade-in">
        <div className="flex justify-between items-center p-4 md:p-6 border-b border-gray-100 shrink-0 bg-gray-50/50">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {existingUser ? t('userModal.editMember') : t('userModal.addMember')}
            </h2>
            <p className="text-xs text-gray-500 mt-1">{t('userModal.fillInfo', 'Manage team member access and profile')}</p>
          </div>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-all p-2">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 md:p-6 space-y-6 overflow-y-auto flex-1">
          {/* Name Input */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 flex items-center gap-1">
              <UserIcon size={14} /> {t('userModal.fullName')}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder={t('userModal.fullNamePlaceholder')}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all text-sm"
            />
          </div>

          {/* Email Input */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 flex items-center gap-1">
              <Mail size={14} /> {t('userModal.email')}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('userModal.emailPlaceholder')}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all text-sm"
            />
          </div>

          {/* Phone Input */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 flex items-center gap-1">
              <Phone size={14} /> {t('userModal.phone')}
            </label>
            <input
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder={t('userModal.phonePlaceholder')}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all text-sm"
            />
            <p className="text-[10px] text-gray-400">{t('userModal.phoneFormat')}</p>
          </div>

          {/* Password Input */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 flex items-center gap-1">
              <Lock size={14} /> {existingUser ? t('userModal.resetPassword') : t('userModal.password')}
            </label>
            <input
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('userModal.passwordPlaceholder')}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all font-mono text-sm"
            />
          </div>

          {/* Role Selection */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 flex items-center gap-1">
              <Shield size={14} /> {t('userModal.role')}
            </label>
            <div className="grid grid-cols-1 gap-2">
              {roleOptions.map((option) => (
                <button
                  key={option.r}
                  type="button"
                  onClick={() => setRole(option.r)}
                  className={`flex items-center p-3 rounded-xl border text-left transition-all ${role === option.r
                    ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500 shadow-md shadow-indigo-100'
                    : 'border-gray-100 hover:bg-gray-50'
                    }`}
                >
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center me-3 ${role === option.r ? 'border-indigo-600' : 'border-gray-200'
                    }`}>
                    {role === option.r && <div className="w-2.5 h-2.5 rounded-full bg-indigo-600" />}
                  </div>
                  <div>
                    <div className={`text-sm font-bold ${role === option.r ? 'text-indigo-900' : 'text-gray-900'}`}>
                      {option.label}
                    </div>
                    <div className="text-xs text-gray-500">{option.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-4 flex gap-3 shrink-0 pb-safe border-t border-gray-50">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-medium hover:bg-gray-50 transition-colors"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 text-white font-bold hover:from-indigo-700 hover:to-indigo-800 shadow-lg shadow-indigo-100 transition-all active:scale-95"
            >
              {existingUser ? t('userModal.saveChanges') : t('team.addMember')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UserModal;
