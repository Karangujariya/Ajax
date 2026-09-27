import React, { useState, useEffect } from 'react';
import { auth } from '../lib/firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, User } from 'firebase/auth';
import { Loader2, LogIn, Construction } from 'lucide-react';

export const AuthGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.error("Auth error:", err);
      setError(err.message || 'Failed to sign in');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-6 text-slate-200">
        <Loader2 className="w-10 h-10 animate-spin text-orange-500 mb-4" />
        <p className="text-sm font-bold tracking-widest uppercase text-slate-400">Loading Master Machinery...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-6 text-slate-200">
        <div className="bg-slate-800 border border-slate-700/50 p-8 rounded-3xl max-w-sm w-full text-center shadow-2xl shadow-black/40">
          <div className="w-16 h-16 bg-gradient-to-br from-orange-400 to-orange-600 rounded-2xl mx-auto flex items-center justify-center mb-6 shadow-lg shadow-orange-500/20">
            <Construction className="w-8 h-8 text-white" />
          </div>
          
          <h1 className="text-2xl font-black tracking-tight text-white mb-2">Master Machinery</h1>
          <p className="text-sm text-slate-400 mb-8 font-medium">
            Authorized Personnel Only
          </p>

          {error && (
            <div className="mb-6 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold text-left">
              {error}
            </div>
          )}

          <button
            onClick={handleSignIn}
            className="w-full flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-900 py-3 px-4 rounded-xl font-extrabold transition active:scale-95"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign in with Google</span>
          </button>
          
          <p className="text-xs text-slate-500 mt-6 font-medium max-w-[250px] mx-auto leading-relaxed">
            Please log in with your Google Workspace or authorized email address.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
