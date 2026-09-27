import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Download, X } from 'lucide-react';

interface Props {
  className?: string;
  lang?: 'en' | 'gu' | 'hi';
}

export const PWAInstallButton: React.FC<Props> = ({ className = "", lang = "en" }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const t = (en: string, gu: string) => lang === 'gu' ? gu : en;

  // If already running as an installed PWA, hide the button
  if (isInstalled) {
    return null;
  }

  // Chromium / Android / Desktop flow
  if (isInstallable) {
    return (
      <button
        onClick={install}
        className={`flex items-center gap-2 rounded bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-orange-700 active:scale-95 transition ${className}`}
      >
        <Download className="w-4 h-4" />
        {t('Install App', 'એપ્લિકેશન ઇન્સ્ટોલ કરો')}
      </button>
    );
  }

  // iOS Safari flow
  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center gap-2 rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 ${className}`}
        >
          <Download className="w-4 h-4" />
          {t('Install on iOS', 'iOS પર ઇન્સ્ટોલ કરો')}
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl relative animate-in zoom-in-95 duration-200">
              <button onClick={() => setShowIOSGuide(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
              <h3 className="text-lg font-black text-slate-900 tracking-tight uppercase">
                {t('Install on iPhone / iPad', 'iPhone / iPad પર ઇન્સ્ટોલ કરો')}
              </h3>
              <p className="mt-3 text-sm text-slate-700 leading-relaxed font-medium">
                {t('1. Tap the ', '૧. Safari માં ')} 
                <strong className="text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">{t('Share', 'Share')}</strong> 
                {t(' button in Safari toolbar.', ' બટન પર ટેપ કરો.')}<br /><br />
                {t('2. Scroll down and tap ', '૨. નીચે સ્ક્રોલ કરો અને ')} 
                <strong className="text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded border border-orange-200">{t('Add to Home Screen', 'Add to Home Screen')}</strong> 
                {t('.', ' પર ટેપ કરો.')}
              </p>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full rounded-lg bg-slate-900 py-3 text-sm font-bold text-white hover:bg-black transition active:scale-95"
              >
                {t('Close Guide', 'બંધ કરો')}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
