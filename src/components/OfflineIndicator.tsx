import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

interface Props {
  lang?: 'en' | 'gu' | 'hi';
}

export const OfflineIndicator: React.FC<Props> = ({ lang = 'en' }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  const msg = lang === 'gu' 
    ? 'તમે ઓફલાઈન છો — કેશ્ડ ડેટા વાપરવામાં આવી રહ્યો છે.' 
    : 'Offline Mode — Cached data is being used.';

  return (
    <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2.5 rounded-full bg-rose-600/95 backdrop-blur shadow-[0_4px_12px_rgba(225,29,72,0.3)] border border-rose-500 pl-2 pr-4 py-1.5 text-xs font-semibold text-white animate-in slide-in-from-bottom-5">
      <div className="bg-rose-500 rounded-full p-1.5 shadow-inner">
        <WifiOff className="w-3.5 h-3.5" />
      </div>
      <span className="tracking-wide">{msg}</span>
    </div>
  );
};
