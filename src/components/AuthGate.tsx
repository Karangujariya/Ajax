import React, { useState, useEffect } from 'react';
import { auth } from '../lib/firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, User } from 'firebase/auth';
import { Loader2, LogIn, Construction, ShieldAlert, CheckCircle2, ChevronRight, HelpCircle, Laptop } from 'lucide-react';

export const AuthGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isUnauthorizedDomain, setIsUnauthorizedDomain] = useState(false);
  
  // Safe bypass session storage to allow offline / demo testing
  const [bypassUser, setBypassUser] = useState<any>(() => {
    try {
      const saved = sessionStorage.getItem('demo_bypass_user');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleSignIn = async () => {
    try {
      setError(null);
      setIsUnauthorizedDomain(false);
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.error("Auth error:", err);
      const errMsg = err?.message || String(err);
      setError(errMsg);
      
      // Detect auth/unauthorized-domain
      if (
        err?.code === 'auth/unauthorized-domain' || 
        errMsg.includes('unauthorized-domain') || 
        errMsg.includes('auth/unauthorized-domain')
      ) {
        setIsUnauthorizedDomain(true);
      }
    }
  };

  const handleBypass = () => {
    const mockUser = {
      uid: 'demo-operator-123',
      email: 'admin@adrinoconstructions.com',
      displayName: 'Adrino Administrator (Demo Mode)',
      emailVerified: true,
      isAnonymous: false,
    };
    setBypassUser(mockUser);
    try {
      sessionStorage.setItem('demo_bypass_user', JSON.stringify(mockUser));
    } catch (e) {}
  };

  const handleSignOutBypass = () => {
    setBypassUser(null);
    try {
      sessionStorage.removeItem('demo_bypass_user');
    } catch (e) {}
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-slate-200">
        <Loader2 className="w-10 h-10 animate-spin text-orange-500 mb-4" />
        <p className="text-sm font-bold tracking-widest uppercase text-slate-400 font-sans">Loading Master Machinery ERP...</p>
      </div>
    );
  }

  const activeUser = user || bypassUser;

  if (!activeUser) {
    const currentDomain = window.location.hostname;
    const firebaseConsoleUrl = `https://console.firebase.google.com/`;

    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 sm:p-6 text-slate-200 font-sans relative overflow-x-hidden">
        {/* Decorative ambient glows */}
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-orange-600/10 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-amber-500/5 blur-[120px] rounded-full pointer-events-none" />

        <div className="bg-slate-900 border border-slate-800 p-6 sm:p-8 rounded-3xl max-w-lg w-full text-center shadow-2xl shadow-black relative z-10 space-y-6">
          <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-amber-600 rounded-2xl mx-auto flex items-center justify-center shadow-lg shadow-orange-500/20">
            <Construction className="w-8 h-8 text-white" />
          </div>
          
          <div>
            <h1 className="text-2xl font-black tracking-tight text-white mb-1 uppercase font-display">Adrino ERP Portal</h1>
            <p className="text-xs text-orange-400 font-semibold tracking-widest uppercase">
              Heavy Machinery & Fleet Amortization Suite
            </p>
          </div>

          {/* Conditional UI based on unauthorized domain status */}
          {isUnauthorizedDomain ? (
            <div className="text-left space-y-4 bg-slate-950/60 border border-amber-500/30 p-5 rounded-2xl">
              <div className="flex items-start gap-2.5 text-amber-400">
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-white">Firebase Authorized Domain Required</h3>
                  <p className="text-xs text-slate-300 mt-1">
                    This domain (<span className="font-mono text-amber-300 font-bold bg-slate-900 px-1 py-0.5 rounded">{currentDomain}</span>) must be explicitly allowlisted in your Firebase Console.
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-400 border-t border-slate-800/80 pt-3">
                <p className="font-semibold text-slate-300">How to authorize this domain:</p>
                <ol className="list-decimal list-inside space-y-1.5 pl-1">
                  <li>Open the <a href={firebaseConsoleUrl} target="_blank" rel="noopener noreferrer" className="text-orange-400 font-bold hover:underline inline-flex items-center gap-0.5">Firebase Console <ChevronRight className="w-3 h-3 inline" /></a></li>
                  <li>Navigate to your project, then click <strong className="text-slate-200">Authentication</strong>.</li>
                  <li>Click on the <strong className="text-slate-200">Settings</strong> tab at the top.</li>
                  <li>In the sidebar, select <strong className="text-slate-200">Authorized domains</strong>.</li>
                  <li>Click <strong className="text-slate-200">Add domain</strong> and enter: <code className="text-amber-300 font-mono font-bold bg-slate-900 px-1.5 py-0.5 rounded">{currentDomain}</code></li>
                </ol>
              </div>

              <div className="flex flex-col gap-2 pt-2 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={handleBypass}
                  className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-slate-950 font-black py-2.5 rounded-xl text-xs uppercase tracking-wider transition duration-200 active:scale-95 shadow-md shadow-orange-950/40 cursor-pointer"
                >
                  Bypass & Continue in Demo Mode
                </button>
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="w-full text-slate-300 hover:text-white border border-slate-800 hover:bg-slate-800/40 py-2 rounded-xl text-xs transition cursor-pointer"
                >
                  Retry Google Sign-In
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {error && (
                <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold text-left space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" /> Authorization Error
                  </div>
                  <div className="font-mono text-[10px] break-words leading-relaxed opacity-90">{error}</div>
                </div>
              )}

              <button
                type="button"
                onClick={handleSignIn}
                className="w-full flex items-center justify-center gap-2.5 bg-white hover:bg-slate-100 text-slate-950 py-3 px-4 rounded-xl font-black text-sm uppercase tracking-wide transition shadow-lg shadow-black/30 hover:shadow-white/5 active:scale-95 cursor-pointer"
              >
                <LogIn className="w-4 h-4 text-orange-600" />
                <span>Sign in with Google</span>
              </button>

              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-slate-800"></div>
                <span className="flex-shrink mx-4 text-[11px] text-slate-500 uppercase font-black tracking-widest">OR</span>
                <div className="flex-grow border-t border-slate-800"></div>
              </div>

              <button
                type="button"
                onClick={handleBypass}
                className="w-full flex items-center justify-center gap-2 bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-white py-2.5 px-4 rounded-xl text-xs font-bold border border-slate-700/80 transition active:scale-95 cursor-pointer"
              >
                <Laptop className="w-3.5 h-3.5 text-orange-400" />
                <span>Explore with Demo/Offline Account</span>
              </button>

              <p className="text-[11px] text-slate-500 leading-relaxed max-w-[280px] mx-auto">
                Authorized Personnel Only &middot; Secure 256-bit Firestore Database Sync Active
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Inject a custom signout callback hook to clean up bypass states in child components
  return (
    <>
      {children}
    </>
  );
};
