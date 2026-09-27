import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Lock, Eye, EyeOff, User, ArrowRight, ShieldCheck, Zap, Globe, Sparkles } from 'lucide-react';
import { Language } from '../types/erp';

interface Props {
  onLogin: () => void;
}

export const LoginPage: React.FC<Props> = ({ onLogin }) => {
  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('admin@adrinoconstructions.com');
  const [password, setPassword] = useState('••••••••••••');
  const [rememberMe, setRememberMe] = useState(true);
  const [lang, setLang] = useState<Language>('gu');

  // Signup form state
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);

  const handleSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin();
  };

  const handleSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin();
  };

  const labels = {
    gu: {
      appName: 'અદ્રિનો કન્સ્ટ્રક્શન્સ',
      subtitle: 'હેવી ફ્લીટ અને મશીનરી ERP',
      signInTab: 'સાઇન ઇન',
      signUpTab: 'ખાતું બનાવો',
      signInTitle: 'સાઇન ઇન',
      signInSub: 'તમારા કાફલા અને ખાતાવહીમાં પ્રવેશ કરો',
      signUpTitle: 'નવું ખાતું',
      signUpSub: 'સાઇટ ઓપરેટર અથવા પાર્ટનર તરીકે નોંધણી',
      emailLabel: 'ઇમેઇલ / એડમિન યુઝરનેમ',
      passwordLabel: 'પાસવર્ડ / માસ્ટર પિન',
      remember: 'યાદ રાખો',
      resetPin: 'પિન રીસેટ?',
      signInBtn: 'ERP માં પ્રવેશ કરો',
      quickSignIn: 'ઝડપી એડમિન સાઇન ઇન (૧-ટેપ)',
      needAccount: 'ઓપરેટર ખાતું જોઈએ છે?',
      alreadyAccount: 'પહેલેથી નોંધાયેલ છો?',
      nameLabel: 'પૂરું નામ / ઓપરેટર ID',
      confirmPinLabel: 'પિન કન્ફર્મ કરો',
      registerBtn: 'નોંધણી કરી સાઇન ઇન કરો',
      secure: 'સુરક્ષિત',
    },
    hi: {
      appName: 'अद्रिनो कंस्ट्रक्शन्स',
      subtitle: 'फ्लीट व मशीनरी ईआरपी',
      signInTab: 'साइन इन',
      signUpTab: 'नया खाता',
      signInTitle: 'साइन इन',
      signInSub: 'फ्लीट टेलीमेट्री व रोकड़ बही में प्रवेश करें',
      signUpTitle: 'खाता बनाएं',
      signUpSub: 'साइट ऑपरेटर या पार्टनर के रूप में पंजीकरण',
      emailLabel: 'ईमेल / एडमिन यूज़रनेम',
      passwordLabel: 'पासवर्ड / मास्टर पिन',
      remember: 'याद रखें',
      resetPin: 'पिन भूल गए?',
      signInBtn: 'ईआरपी में लॉगिन करें',
      quickSignIn: 'त्वरित एडमिन लॉगिन (1-टैप)',
      needAccount: 'नया ऑपरेटर खाता चाहिए?',
      alreadyAccount: 'पहले से पंजीकृत हैं?',
      nameLabel: 'पूरा नाम / ऑपरेटर ID',
      confirmPinLabel: 'पिन पुष्टि करें',
      registerBtn: 'पंजीकरण कर लॉगिन करें',
      secure: 'सुरक्षित',
    },
    en: {
      appName: 'Adrino Constructions',
      subtitle: 'Heavy Fleet & Machinery ERP',
      signInTab: 'Sign In',
      signUpTab: 'Sign Up',
      signInTitle: 'Sign In',
      signInSub: 'Access your fleet telemetry and master ledger',
      signUpTitle: 'Create Account',
      signUpSub: 'Register as site operator or partner',
      emailLabel: 'Email / Admin Username',
      passwordLabel: 'Password / Master PIN',
      remember: 'Remember credentials',
      resetPin: 'Reset PIN?',
      signInBtn: 'Sign In to ERP',
      quickSignIn: 'Quick Admin Sign In (1-Tap Access)',
      needAccount: 'Need an operator account?',
      alreadyAccount: 'Already registered?',
      nameLabel: 'Full Name / Operator ID',
      confirmPinLabel: 'Confirm PIN',
      registerBtn: 'Register & Sign In',
      secure: 'Secure',
    },
  }[lang];

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center justify-start sm:justify-center relative overflow-y-auto overflow-x-hidden bg-slate-950 text-white font-sans selection:bg-orange-500/30 py-4 sm:py-8 px-3.5 sm:px-6">
      {/* Background with abstract dark / orange / gold glows */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-orange-600/15 blur-[120px] rounded-full mix-blend-screen" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-amber-500/10 blur-[120px] rounded-full mix-blend-screen" />
        <div className="absolute top-[30%] right-[25%] w-[35%] h-[35%] bg-yellow-500/5 blur-[100px] rounded-full" />
        
        {/* Subtle geometric lines */}
        <svg className="absolute inset-0 w-full h-full opacity-15" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="adrinoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f97316" stopOpacity="0.3" />
              <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.1" />
              <stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M 0 100 Q 400 300 800 0" fill="none" stroke="url(#adrinoGrad)" strokeWidth="2" />
          <path d="M -200 400 Q 400 600 1200 200" fill="none" stroke="url(#adrinoGrad)" strokeWidth="3" />
          <path d="M 200 800 Q 800 900 1400 500" fill="none" stroke="url(#adrinoGrad)" strokeWidth="1.5" />
        </svg>
      </div>

      {/* Language Quick Switcher */}
      <div className="z-20 w-full max-w-[420px] flex justify-end mb-2">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-900/80 border border-slate-800 text-xs shadow-md backdrop-blur-md">
          <Globe className="w-3.5 h-3.5 text-slate-400 ml-1 mr-0.5" />
          {(['gu', 'hi', 'en'] as Language[]).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all ${
                lang === l
                  ? 'bg-orange-500 text-white shadow-sm shadow-orange-950'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              {l === 'gu' ? 'ગુજરાતી' : l === 'hi' ? 'हिंदी' : 'EN'}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Wrapper - Safe padding, never cut off on mobile view */}
      <div className="w-full max-w-[420px] mx-auto z-10 my-1 sm:my-auto flex flex-col items-center">
        {/* Brand Header */}
        <div className="mb-3 sm:mb-5 text-center flex flex-col items-center shrink-0">
          <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white p-1 border-2 border-orange-500/40 shadow-xl shadow-orange-500/20 mb-2 flex items-center justify-center">
            <img 
              src="/adrino-logo.jpeg" 
              alt="Adrino Constructions Logo" 
              className="w-full h-full object-contain rounded-xl"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/adrino-mixer-logo.svg';
              }}
            />
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white uppercase font-display">
            {labels.appName}
          </h1>
          <p className="text-[11px] font-semibold text-orange-400 uppercase tracking-widest mt-0.5">
            {labels.subtitle}
          </p>
        </div>

        {/* Auth Card - Auto Height, High-Res Glassmorphic Container with Segmented Tab */}
        <div className="w-full bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-2xl sm:rounded-3xl shadow-2xl shadow-black/80 overflow-hidden relative">
          {/* Top subtle highlight gradient */}
          <div className="h-1 w-full bg-gradient-to-r from-orange-600 via-amber-500 to-yellow-400" />

          {/* Segmented Tab Bar */}
          <div className="p-3 sm:p-4 pb-0">
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-950/70 border border-slate-800/80">
              <button
                type="button"
                onClick={() => setActiveTab('signin')}
                className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === 'signin'
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 shadow-md font-extrabold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>{labels.signInTab}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('signup')}
                className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === 'signup'
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 shadow-md font-extrabold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>{labels.signUpTab}</span>
              </button>
            </div>
          </div>

          {/* Forms with AnimatePresence */}
          <div className="p-5 sm:p-7 pt-4">
            <AnimatePresence mode="wait">
              {activeTab === 'signin' ? (
                <motion.form
                  key="signin"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleSignInSubmit}
                  className="space-y-4"
                >
                  <div className="flex items-center justify-between pb-1">
                    <div>
                      <h2 className="text-xl sm:text-2xl font-black text-white">
                        {labels.signInTitle}
                      </h2>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {labels.signInSub}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-orange-500/10 border border-orange-500/30 text-orange-400 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shrink-0">
                      <ShieldCheck className="w-3 h-3" /> {labels.secure}
                    </span>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1 ml-1">
                        {labels.emailLabel}
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input 
                          type="text" 
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="admin@adrino.com"
                          className="w-full bg-slate-950/60 border border-slate-800 rounded-xl py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/40 transition-all min-h-[44px]"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1 ml-1">
                        {labels.passwordLabel}
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input 
                          type={showPassword ? 'text' : 'password'} 
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••••••"
                          className="w-full bg-slate-950/60 border border-slate-800 rounded-xl py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/40 transition-all min-h-[44px]"
                          required
                        />
                        <button 
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1.5 transition-colors"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-0.5">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input 
                          type="checkbox" 
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-700 bg-slate-950 accent-orange-500 cursor-pointer" 
                        />
                        <span className="text-xs text-slate-300">{labels.remember}</span>
                      </label>
                      <button 
                        type="button" 
                        onClick={onLogin} 
                        className="text-xs text-orange-400 hover:underline cursor-pointer"
                      >
                        {labels.resetPin}
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 space-y-2.5">
                    <button 
                      type="submit"
                      className="w-full bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 hover:from-orange-400 hover:to-yellow-400 text-slate-950 font-black py-3 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 transition-all active:scale-[0.98] min-h-[46px] text-sm uppercase tracking-wide cursor-pointer"
                    >
                      <span>{labels.signInBtn}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    {/* 1-Tap Quick Demo Sign In */}
                    <button 
                      type="button"
                      onClick={onLogin}
                      className="w-full py-2.5 px-3 bg-slate-800/80 hover:bg-slate-800 text-slate-200 text-xs font-bold rounded-xl border border-slate-700/80 flex items-center justify-center gap-2 transition active:scale-98 min-h-[44px] cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5 text-orange-400 fill-orange-400" />
                      <span>{labels.quickSignIn}</span>
                    </button>

                    <div className="text-center pt-1">
                      <p className="text-xs text-slate-400">
                        {labels.needAccount}{' '}
                        <button 
                          type="button" 
                          onClick={() => setActiveTab('signup')} 
                          className="text-orange-400 font-bold hover:underline cursor-pointer"
                        >
                          {labels.signUpTab}
                        </button>
                      </p>
                    </div>
                  </div>
                </motion.form>
              ) : (
                <motion.form
                  key="signup"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleSignUpSubmit}
                  className="space-y-3.5"
                >
                  <div className="pb-1">
                    <h2 className="text-xl sm:text-2xl font-black text-white">
                      {labels.signUpTitle}
                    </h2>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {labels.signUpSub}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1 ml-1">
                        {labels.nameLabel}
                      </label>
                      <div className="relative">
                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input 
                          type="text" 
                          value={signupName}
                          onChange={(e) => setSignupName(e.target.value)}
                          placeholder="e.g. Ramesh Patel"
                          className="w-full bg-slate-950/60 border border-slate-800 rounded-xl py-2 pl-10 pr-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/40 transition-all min-h-[44px]"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1 ml-1">
                        {labels.emailLabel}
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input 
                          type="email" 
                          value={signupEmail}
                          onChange={(e) => setSignupEmail(e.target.value)}
                          placeholder="operator@adrino.com"
                          className="w-full bg-slate-950/60 border border-slate-800 rounded-xl py-2 pl-10 pr-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/40 transition-all min-h-[44px]"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1 ml-1 truncate">
                          {labels.passwordLabel}
                        </label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                          <input 
                            type={showSignupPassword ? 'text' : 'password'} 
                            value={signupPassword}
                            onChange={(e) => setSignupPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full bg-slate-950/60 border border-slate-800 rounded-xl py-2 pl-8 pr-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/40 transition-all min-h-[44px]"
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1 ml-1 truncate">
                          {labels.confirmPinLabel}
                        </label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                          <input 
                            type={showSignupPassword ? 'text' : 'password'} 
                            value={signupConfirmPassword}
                            onChange={(e) => setSignupConfirmPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full bg-slate-950/60 border border-slate-800 rounded-xl py-2 pl-8 pr-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/40 transition-all min-h-[44px]"
                            required
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 space-y-2.5">
                    <button 
                      type="submit"
                      className="w-full bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 hover:from-orange-400 hover:to-yellow-400 text-slate-950 font-black py-3 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 transition-all active:scale-[0.98] min-h-[46px] text-sm uppercase tracking-wide cursor-pointer"
                    >
                      <span>{labels.registerBtn}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <div className="text-center pt-1">
                      <p className="text-xs text-slate-400">
                        {labels.alreadyAccount}{' '}
                        <button 
                          type="button" 
                          onClick={() => setActiveTab('signin')} 
                          className="text-orange-400 font-bold hover:underline cursor-pointer"
                        >
                          {labels.signInTab}
                        </button>
                      </p>
                    </div>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Footer copyright */}
        <div className="mt-4 sm:mt-6 text-center text-[11px] text-slate-500 shrink-0">
          <span>Adrino Constructions ERP &copy; {new Date().getFullYear()} &middot; Secured by Firebase</span>
        </div>
      </div>
    </div>
  );
};
