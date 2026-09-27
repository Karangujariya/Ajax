import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trash2, AlertTriangle, X, Lock, Check } from 'lucide-react';
import { Language } from '../types/erp';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  title?: string;
  message?: string;
  itemName?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isPinLocked?: boolean;
  adminPin?: string;
  masterPin?: string;
  lang?: Language;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  isOpen,
  title,
  message,
  itemName,
  confirmLabel,
  cancelLabel,
  isPinLocked = false,
  adminPin,
  masterPin,
  lang = 'en',
  onConfirm,
  onClose,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const effectivePin = masterPin || adminPin || '1234';

  useEffect(() => {
    if (isOpen) {
      setPinInput('');
      setPinError(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const defaultTitle =
    lang === 'gu'
      ? 'કાઢી નાખવાની પુષ્ટિ કરો'
      : lang === 'hi'
      ? 'हटाने की पुष्टि करें'
      : 'Confirm Deletion';

  const defaultMessage =
    lang === 'gu'
      ? 'શું તમે ખરેખર આ રેકોર્ડ કાયમ માટે કાઢી નાખવા માંગો છો? આ ક્રિયા પૂર્વવત્ કરી શકાતી નથી.'
      : lang === 'hi'
      ? 'क्या आप वाकई इस रिकॉर्ड को स्थायी रूप से हटाना चाहते हैं? यह क्रिया वापस नहीं ली जा सकती।'
      : 'Are you sure you want to permanently delete this record? This action cannot be undone.';

  const defaultConfirm =
    lang === 'gu' ? 'હા, કાઢી નાખો' : lang === 'hi' ? 'हाँ, हटाएं' : 'Yes, Delete';

  const defaultCancel =
    lang === 'gu' ? 'રદ કરો' : lang === 'hi' ? 'रद्द करें' : 'Cancel';

  const handleConfirmAction = () => {
    if (isPinLocked) {
      if (pinInput !== effectivePin) {
        setPinError(true);
        return;
      }
    }
    onConfirm();
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto bg-slate-950/70 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.15 }}
          className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 overflow-hidden text-slate-900 dark:text-white"
        >
          {/* Header icon & close */}
          <div className="flex items-start justify-between">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center border border-rose-200 dark:border-rose-900/50 shadow-inner">
              <Trash2 className="w-6 h-6" />
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Text Content */}
          <div className="mt-4 space-y-2">
            <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
              {title || defaultTitle}
            </h3>
            {itemName && (
              <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-xs font-mono font-bold text-slate-800 dark:text-slate-200 break-all">
                {itemName}
              </div>
            )}
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {message || defaultMessage}
            </p>
          </div>

          {/* Admin PIN Lock check */}
          {isPinLocked && (
            <div className="mt-4 p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-400">
                <Lock className="w-4 h-4" />
                <span>
                  {lang === 'gu'
                    ? 'એડમિન લૉક સક્રિય છે - સુરક્ષા PIN દાખલ કરો'
                    : lang === 'hi'
                    ? 'एडमिन लॉक सक्रिय है - सुरक्षा पिन दर्ज करें'
                    : 'Admin Lock Active - Enter Security PIN'}
                </span>
              </div>
              <input
                type="password"
                maxLength={8}
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setPinError(false);
                }}
                placeholder={
                  lang === 'gu'
                    ? 'સુરક્ષા PIN (ડિફોલ્ટ 1234)'
                    : lang === 'hi'
                    ? 'सुरक्षा पिन (डिफ़ॉल्ट 1234)'
                    : 'Security PIN (Default 1234)'
                }
                className={`w-full px-3 py-2 rounded-xl text-center text-sm font-mono tracking-widest font-bold bg-white dark:bg-slate-900 border ${
                  pinError
                    ? 'border-rose-500 ring-2 ring-rose-500/20 text-rose-600'
                    : 'border-amber-300 dark:border-amber-800 text-slate-900 dark:text-white'
                } focus:outline-none`}
              />
              {pinError && (
                <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {lang === 'gu'
                    ? 'ખોટો PIN. કૃપા કરીને ફરી પ્રયાસ કરો.'
                    : lang === 'hi'
                    ? 'गलत पिन। कृपया पुन: प्रयास करें।'
                    : 'Incorrect PIN. Please try again.'}
                </p>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition active:scale-95 text-center"
            >
              {cancelLabel || defaultCancel}
            </button>
            <button
              type="button"
              onClick={handleConfirmAction}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition shadow-lg shadow-rose-600/30 active:scale-95 text-center flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              <span>{confirmLabel || defaultConfirm}</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
