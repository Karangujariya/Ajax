import React, { useRef, useState } from 'react';
import { CompanySettings, Language, ERPState } from '../types/erp';
import { getTranslation } from '../utils/translations';
import {
  Shield,
  ShieldAlert,
  Download,
  Upload,
  Sparkles,
  Search,
  UserCheck,
  X
} from 'lucide-react';

interface Props {
  settings: CompanySettings;
  lang: Language;
  onLanguageChange: (lang: Language) => void;
  onOpenBranding: () => void;
  onExportJSON: () => void;
  onImportJSON: (importedData: ERPState) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenAdvisor: () => void;
}

export const Navbar: React.FC<Props> = ({
  settings,
  lang,
  onLanguageChange,
  onOpenBranding,
  onExportJSON,
  onImportJSON,
  searchQuery,
  onSearchChange,
  onOpenAdvisor,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showMobileSearch, setShowMobileSearch] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (json && json.machines && json.ledger) {
          onImportJSON(json);
        } else {
          alert('Invalid ERP backup file structure.');
        }
      } catch (err) {
        alert('Failed to parse backup JSON file.');
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <header className="sticky top-0 z-40 bg-slate-900 border-b border-slate-700/90 shrink-0 shadow-md print:hidden text-slate-100">
      <div className="h-16 px-3 sm:px-6 flex items-center justify-between gap-2">
        {/* Brand Identity */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {settings.logoUrl ? (
            <img
              src={settings.logoUrl}
              alt="Owner Logo"
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg object-contain bg-white p-0.5 border border-slate-700 shadow-sm shrink-0"
            />
          ) : (
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-blue-600 rounded-lg flex items-center justify-center font-black text-white text-base sm:text-xl tracking-tighter italic shadow-sm shadow-blue-900/30 shrink-0">
              A4
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-white font-bold leading-tight uppercase tracking-wide sm:tracking-widest text-xs sm:text-sm flex items-center gap-1 sm:gap-1.5 truncate">
              <span className="truncate">{settings.companyName || 'ARGO 4000'}</span>
              <span className="hidden xs:inline-block text-[9px] px-1.5 py-0.2 rounded bg-blue-500/20 text-blue-300 font-mono font-bold tracking-normal border border-blue-500/30 shrink-0">
                PRO
              </span>
            </h1>
            <p className="text-blue-400 text-[9px] sm:text-[10px] uppercase font-semibold tracking-wide truncate max-w-[130px] xs:max-w-[200px] sm:max-w-none">
              {settings.tagline || 'Fleet ERP'}
            </p>
          </div>
        </div>

        {/* Center: Search & Telemetry (Desktop) */}
        <div className="hidden md:flex items-center gap-5 flex-1 max-w-xl mx-4 lg:mx-6">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={getTranslation(lang, 'searchPlaceholder')}
              className="w-full bg-slate-950/80 border border-slate-700/80 rounded-lg pl-9 pr-8 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs p-1"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 text-slate-400 text-xs uppercase font-medium shrink-0">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[11px] font-semibold text-slate-300">Online</span>
            </span>
          </div>
        </div>

        {/* Right Action Utilities & User Identity */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Mobile Search Toggle Button */}
          <button
            onClick={() => setShowMobileSearch(!showMobileSearch)}
            className="md:hidden p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white border border-slate-700 active:scale-95 transition"
            title="Search ERP"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Gemini AI Advisor Trigger */}
          <button
            onClick={onOpenAdvisor}
            className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md shadow-blue-900/20 transition active:scale-95 shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Gemini AI</span>
            <span className="sm:hidden text-[10px]">AI</span>
          </button>

          {/* Backup / Restore (Desktop) */}
          <div className="hidden lg:flex items-center gap-1 bg-slate-950 border border-slate-700 rounded-lg p-0.5">
            <button
              onClick={onExportJSON}
              title="Download Full ERP Backup (JSON)"
              className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800 transition"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              title="Restore ERP Data from JSON Backup"
              className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800 transition"
            >
              <Upload className="w-3.5 h-3.5" />
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".json"
              className="hidden"
            />
          </div>

          {/* Combined Admin Security & Profile Button */}
          <button
            onClick={onOpenBranding}
            title={
              settings.isPinLocked
                ? 'Admin Profile & Security (PIN Locked) • Click to open settings'
                : 'Admin Profile & Security (Secured) • Click to open settings'
            }
            className={`flex items-center gap-2 sm:gap-2.5 pl-1.5 sm:pl-2.5 pr-2 sm:pr-3 py-1 sm:py-1.5 rounded-xl border transition group shrink-0 active:scale-95 shadow-xs ${
              settings.isPinLocked
                ? 'bg-rose-950/30 border-rose-800/80 hover:bg-rose-900/40 text-rose-200'
                : 'bg-slate-950/80 border-slate-700/80 hover:bg-slate-800 hover:border-slate-600 text-slate-200'
            }`}
          >
            <div className="relative">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center border transition ${
                  settings.isPinLocked
                    ? 'bg-rose-900/50 border-rose-700 text-rose-300'
                    : 'bg-slate-800 border-slate-700 text-slate-300 group-hover:text-blue-400 group-hover:border-slate-600'
                }`}
              >
                <UserCheck className="w-4 h-4" />
              </div>
              <div
                className={`w-3.5 h-3.5 rounded-full flex items-center justify-center absolute -top-1 -right-1 border-2 border-slate-900 shadow-xs ${
                  settings.isPinLocked ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white'
                }`}
                title={settings.isPinLocked ? 'Locked' : 'Secured'}
              >
                {settings.isPinLocked ? (
                  <ShieldAlert className="w-2 h-2" />
                ) : (
                  <Shield className="w-2 h-2" />
                )}
              </div>
            </div>

            <div className="text-left hidden xl:block">
              <p className="text-white text-xs font-bold group-hover:text-blue-400 transition leading-tight truncate max-w-[130px]">
                {settings.ownerName || 'Karan Kumar'}
              </p>
              <div className="flex items-center gap-1 text-[10px]">
                <span className="text-slate-400 font-medium">Fleet Owner</span>
                <span className="text-slate-600">•</span>
                <span
                  className={`font-semibold ${
                    settings.isPinLocked ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {settings.isPinLocked ? getTranslation(lang, 'locked') : getTranslation(lang, 'unlocked')}
                </span>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Expandable Mobile Search Bar */}
      {showMobileSearch && (
        <div className="md:hidden px-3 py-2 bg-slate-950 border-t border-slate-800 animate-in slide-in-from-top-2 duration-150">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={getTranslation(lang, 'searchPlaceholder')}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-9 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
            <button
              onClick={() => {
                onSearchChange('');
                setShowMobileSearch(false);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
