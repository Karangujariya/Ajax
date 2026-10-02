import React, { useRef, useState } from 'react';
import { CompanySettings, Language, ERPState } from '../types/erp';
import { getTranslation } from '../utils/translations';
import {
  Download,
  Upload,
  Search,
  X,
  Cloud,
  Menu,
  Settings,
} from 'lucide-react';
import { PrintableCompanyLogo } from './PrintableCompanyLogo';
import { AdrinoVectorLogo } from './AdrinoVectorLogo';
import { PWAInstallButton } from './PWAInstallButton';
import { GlobalSearchOverlay } from './GlobalSearchOverlay';

interface Props {
  settings: CompanySettings;
  lang: Language;
  onLanguageChange: (lang: Language) => void;
  onOpenBranding: () => void;
  onExportJSON: () => void;
  onImportJSON: (importedData: ERPState) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenDrawer?: () => void;
  isSyncing?: boolean;
  data: ERPState;
  onNavigateTab: (tabId: string) => void;
  activeTab?: string;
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
  onOpenDrawer,
  isSyncing,
  data,
  onNavigateTab,
  activeTab = 'overview',
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showMobileSearch, setShowMobileSearch] = useState(false);

  const getScreenTitle = (tab: string, currentLang: Language) => {
    switch (tab) {
      case 'overview':
        return currentLang === 'gu' ? 'કમાન્ડ સેન્ટર' : currentLang === 'hi' ? 'डैशबोर्ड' : 'Dashboard';
      case 'fleet':
        return currentLang === 'gu' ? 'મશીનરી કાફલો' : currentLang === 'hi' ? 'मशीनरी फ्लीट' : 'Fleet Assets';
      case 'ledger':
        return currentLang === 'gu' ? 'માસ્ટર કેશ ફ્લો / ખાતાવહી' : currentLang === 'hi' ? 'मास्टर रोकड़ बही / कैश फ्लो' : 'Master Cash Flow & Ledger';
      case 'partnership':
      case '50_50_partnership':
      case 'partnership_ledger':
        return currentLang === 'gu' ? '૫૦/૫૦ ભાગીદારી' : currentLang === 'hi' ? '50/50 साझेदारी' : '50/50 Partnership';
      case 'contracts':
        return currentLang === 'gu' ? 'કરાર અને બિલિંગ' : currentLang === 'hi' ? 'अनुबंध व चालान' : 'Contracts & Invoices';
      case 'vault':
        return currentLang === 'gu' ? 'દસ્તાવેજ વોલ્ટ' : currentLang === 'hi' ? 'दस्तावेज़ वॉल्ट' : 'Document Vault';
      case 'maintenance':
        return currentLang === 'gu' ? 'રિપેરિંગ અને પાર્ટ્સ' : currentLang === 'hi' ? 'रखरखाव व स्पेयर' : 'Maintenance & Spares';
      case 'payroll':
        return currentLang === 'gu' ? 'કર્મચારી અને વેતન' : currentLang === 'hi' ? 'स्टाफ वेतन' : 'Staff Payroll';
      case 'budgeting':
        return currentLang === 'gu' ? 'પ્રોજેક્ટ બજેટિંગ' : currentLang === 'hi' ? 'परियोजना बजट' : 'Project Budgeting';
      case 'emi_ledger':
      case 'loans_equity':
        return currentLang === 'gu' ? 'મશીનરી લોન અને EMI હબ' : currentLang === 'hi' ? 'मशीनरी ऋण व EMI' : 'Machinery Loans & EMI Hub';
      case 'settings':
        return currentLang === 'gu' ? 'કંપની સેટિંગ્સ' : currentLang === 'hi' ? 'कंपनी सेटिंग्स' : 'Enterprise Settings';
      default:
        return currentLang === 'gu' ? 'કમાન્ડ સેન્ટર' : currentLang === 'hi' ? 'डैशबोर्ड' : 'Command Center';
    }
  };

  const cycleLanguage = () => {
    const nextLang: Record<Language, Language> = {
      en: 'gu',
      gu: 'hi',
      hi: 'en',
    };
    onLanguageChange(nextLang[lang] || 'en');
  };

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
    <header className="sticky top-0 z-40 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0 shadow-sm print:hidden transition-colors">
      <div className="h-16 px-3 sm:px-5 flex items-center justify-between gap-3">
        
        {/* Left: Brand Identity & Active Screen Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={onOpenBranding}
            className="flex items-center gap-2 text-left active:scale-95 transition shrink-0"
            title="Company Branding & Profile"
          >
            <PrintableCompanyLogo
              logoUrl={settings.logoUrl}
              alt="Logo"
              className="w-9 h-9 rounded-xl bg-white dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700 shadow-xs shrink-0"
              fallbackVariant="badge"
            />
          </button>
          
          <div className="min-w-0">
            <h1 className="text-sm font-extrabold text-slate-900 dark:text-white leading-tight truncate">
              {getScreenTitle(activeTab, lang)}
            </h1>
            <p className="text-[10px] font-bold text-orange-500 uppercase tracking-widest truncate leading-none mt-0.5">
              {settings.companyName || 'Adrino'}
            </p>
          </div>
        </div>

        {/* Right: Consolidated Single Menu Bar */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={cycleLanguage}
            className="h-9 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 font-bold text-xs active:scale-95 transition flex items-center gap-1"
            title="Switch Language (English / ગુજરાતી / हिंदी)"
          >
            <span className="text-[10px] font-black uppercase text-orange-500">
              {lang === 'gu' ? 'ગુજ' : lang === 'hi' ? 'हिં' : 'EN'}
            </span>
          </button>

          <button
            onClick={() => setShowMobileSearch(!showMobileSearch)}
            aria-label="Search ERP"
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 active:scale-95 transition flex items-center justify-center"
            title="Search ERP"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            onClick={onOpenBranding}
            aria-label="Enterprise Settings"
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 active:scale-95 transition flex items-center justify-center"
            title="Enterprise Settings & Security"
          >
            <Settings className="w-4 h-4 text-slate-600 dark:text-slate-300" />
          </button>

          <PWAInstallButton lang={lang} />
        </div>

      </div>

      {/* Expandable Mobile Search Bar */}
      {showMobileSearch && (
        <div className="px-4 py-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-inner animate-in slide-in-from-top-2 duration-150">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={getTranslation(lang, 'searchPlaceholder')}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-9 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
            />
            <button
              onClick={() => {
                onSearchChange('');
                setShowMobileSearch(false);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          
            <GlobalSearchOverlay 
              query={searchQuery} 
              data={data} 
              lang={lang} 
              onNavigate={(tab) => {
                onNavigateTab(tab);
                setShowMobileSearch(false);
              }} 
              onClose={() => onSearchChange('')} 
            />
          </div>
        </div>
      )}
    </header>
  );
};
