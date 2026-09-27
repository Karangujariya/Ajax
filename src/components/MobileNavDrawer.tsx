import React, { useRef } from 'react';
import {
  X,
  LayoutDashboard,
  BookOpen,
  Truck,
  Wrench,
  Building,
  Users,
  Landmark,
  ShieldCheck,
  CreditCard,
  Target,
  FolderOpen,
  Download,
  Upload,
  Moon,
  Sun,
  Globe,
  ChevronRight,
  Zap,
  CheckCircle2,
  FileSpreadsheet,
  Settings
} from 'lucide-react';
import { CompanySettings, Language, ERPState } from '../types/erp';
import { getTranslation } from '../utils/translations';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  settings: CompanySettings;
  lang: Language;
  onLanguageChange: (lang: Language) => void;
  onOpenBranding?: () => void;
  onOpenSettings?: () => void;
  onExportJSON?: () => void;
  onImportJSON?: (data: ERPState) => void;
  machinesCount?: number;
  ledgerCount?: number;
  contractsCount?: number;
  staffCount?: number;
}

export const MobileNavDrawer: React.FC<Props> = ({
  isOpen,
  onClose,
  activeTab,
  onSelectTab,
  settings,
  lang,
  onLanguageChange,
  onOpenBranding,
  onOpenSettings,
  onExportJSON,
  onImportJSON,
  machinesCount = 0,
  ledgerCount = 0,
  contractsCount = 0,
  staffCount = 0,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (json && json.machines && json.ledger) {
          if (onImportJSON) onImportJSON(json);
          onClose();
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

  const menuSections = [
    {
      category: lang === 'gu' ? 'કાફલો અને સાઇટ કામગીરી' : lang === 'hi' ? 'फ्लीट व साइट संचालन' : 'Fleet & Field Operations',
      items: [
        { id: 'overview', label: lang === 'gu' ? 'મુખ્ય કમાન્ડ સેન્ટર' : lang === 'hi' ? 'कमांड सेंटर' : 'Command Center', icon: LayoutDashboard, badge: lang === 'gu' ? 'લાઈવ' : lang === 'hi' ? 'लाइव' : 'Live' },
        { id: 'fleet', label: lang === 'gu' ? 'મશીનરી કાફલો અને HMR' : lang === 'hi' ? 'फ्लीट मशीनरी व HMR' : 'Fleet Assets & HMR', icon: Truck, count: machinesCount },
        { id: 'maintenance', label: lang === 'gu' ? 'રિપેરિંગ અને સ્પેરપાર્ટ્સ' : lang === 'hi' ? 'रखरखाव व स्पेयर पार्ट्स' : 'Maintenance & Spares', icon: Wrench },
      ],
    },
    {
      category: lang === 'gu' ? 'નાણાકીય ખાતાવહી અને બિલિંગ' : lang === 'hi' ? 'वित्तीय बही व बिलिंग' : 'Financial Ledger & Invoicing',
      items: [
        { id: 'ledger', label: lang === 'gu' ? 'મુખ્ય રોકડમેળ / ખાતાવહી' : lang === 'hi' ? 'मास्टर रोकड़ बही' : 'Master Cashbook', icon: BookOpen, count: ledgerCount },
        { id: 'contracts', label: lang === 'gu' ? 'ગ્રાહક કરાર અને બિલ' : lang === 'hi' ? 'ग्राहक अनुबंध व बिलिंग' : 'Contracts & Invoices', icon: Building, count: contractsCount },
        { id: 'vault', label: lang === 'gu' ? 'દસ્તાવેજ વોલ્ટ અને પુરાવા' : lang === 'hi' ? 'दस्तावेज़ वॉल्ट व रसीदें' : 'Document Vault & Proofs', icon: FolderOpen, badge: 'GST/Audit' },
      ],
    },
    {
      category: lang === 'gu' ? 'કર્મચારી અને વેતન' : lang === 'hi' ? 'कर्मचारी व मजदूरी' : 'Workforce & Wages',
      items: [
        { id: 'payroll', label: lang === 'gu' ? 'સ્ટાફ પગાર અને ઉપાડ (Advance)' : lang === 'hi' ? 'स्टाफ वेतन व अग्रिम' : 'Staff Payroll & Advances', icon: Users, count: staffCount },
      ],
    },
    {
      category: lang === 'gu' ? 'મૂડી અને લોન વ્યવસ્થાપન' : lang === 'hi' ? 'पूंजी व ऋण प्रबंधन' : 'Capital & Finance Management',
      items: [
        { id: 'budgeting', label: lang === 'gu' ? 'પ્રોજેક્ટ બજેટિંગ' : lang === 'hi' ? 'परियोजना बजटिंग' : 'Project Budgeting', icon: Target },
        { id: 'emi_ledger', label: lang === 'gu' ? 'મશીનરી EMI ખાતાવહી' : lang === 'hi' ? 'मशीनरी EMI बही' : 'Machinery EMI Ledger', icon: CreditCard },
        { id: 'loans_equity', label: lang === 'gu' ? 'લોન અને પાર્ટનર મૂડી' : lang === 'hi' ? 'ऋण व पार्टनर पूंजी' : 'Loans & Partner Equity', icon: Landmark },
      ],
    },
  ];

  const languages: { code: Language; label: string }[] = [
    { code: 'en', label: 'English' },
    { code: 'gu', label: 'ગુજરાતી' },
    { code: 'hi', label: 'हिंदी' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-start bg-black/70 backdrop-blur-sm drawer-fade-in">
      {/* Backdrop */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Drawer Body */}
      <div className="relative w-full max-w-[320px] sm:max-w-sm bg-slate-900 text-white h-full shadow-2xl flex flex-col z-10 border-r border-slate-800 drawer-slide-in">
        
        {/* Drawer Header */}
        <div className="p-5 border-b border-slate-800/80 bg-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt="Logo"
                className="w-10 h-10 rounded-xl object-contain bg-black p-0.5 border border-slate-800 shrink-0"
              />
            ) : (
              <img
                src="/adrino-logo.jpeg"
                alt="Adrino"
                className="w-10 h-10 rounded-xl object-contain bg-black p-0.5 border border-slate-800 shrink-0"
              />
            )}
            <div className="min-w-0">
              <h2 className="text-sm font-black uppercase tracking-wider text-white truncate font-display">
                {lang === 'gu' && (settings.companyName === 'ADRINO CONSTRUCTIONS' || settings.companyName === 'Adrino Constructions') ? 'અદ્રિનો કન્સ્ટ્રક્શન્સ' : lang === 'hi' && (settings.companyName === 'ADRINO CONSTRUCTIONS' || settings.companyName === 'Adrino Constructions') ? 'अद्रिनो कंस्ट्रक्शन्स' : settings.companyName || 'Adrino Constructions'}
              </h2>
              <span className="text-[10px] font-bold text-orange-400 uppercase tracking-widest block">
                Mobile ERP Suite
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition active:scale-95"
            title="Close Drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Sections */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {menuSections.map((sec, idx) => (
            <div key={idx} className="space-y-1.5">
              <h4 className="px-3 text-[10px] font-black uppercase tracking-widest text-slate-500">
                {sec.category}
              </h4>
              <div className="space-y-1">
                {sec.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onSelectTab(item.id);
                        onClose();
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition text-left active:scale-[0.98] ${
                        isActive
                          ? 'bg-orange-500 text-white shadow-md shadow-orange-950'
                          : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                        <span className="truncate">{item.label}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {item.count !== undefined && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                            {item.count}
                          </span>
                        )}
                        {item.badge && (
                          <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-400 border border-orange-500/30">
                            {item.badge}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Language Switcher Bar */}
          <div className="pt-2 border-t border-slate-800">
            <h4 className="px-3 mb-2 text-[10px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
              <Globe className="w-3 h-3 text-slate-400" />
              Language / ભાષા
            </h4>
            <div className="grid grid-cols-2 gap-1.5 px-1">
              {languages.map((l) => (
                <button
                  key={l.code}
                  onClick={() => onLanguageChange(l.code)}
                  className={`py-1.5 px-2 rounded-lg text-xs font-bold transition text-center ${
                    lang === l.code
                      ? 'bg-orange-500/20 border border-orange-500 text-orange-400'
                      : 'bg-slate-800/60 text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Drawer Footer Actions */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={onExportJSON}
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition active:scale-95 border border-slate-700"
              title={lang === 'gu' ? 'બેકઅપ ડાઉનલોડ કરો' : 'Download backup'}
            >
              <Download className="w-3.5 h-3.5 text-blue-400" />
              <span>{lang === 'gu' ? 'બેકઅપ' : lang === 'hi' ? 'बैकअप' : 'Backup'}</span>
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition active:scale-95 border border-slate-700"
              title={lang === 'gu' ? 'બેકઅપ પુનઃસ્થાપિત કરો' : 'Restore from JSON backup'}
            >
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              <span>{lang === 'gu' ? 'રીસ્ટોર' : lang === 'hi' ? 'रीस्टोर' : 'Restore'}</span>
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".json"
              className="hidden"
            />
          </div>

          <button
            onClick={() => {
              onClose();
              if (onOpenSettings) onOpenSettings();
              else if (onOpenBranding) onOpenBranding();
            }}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold transition shadow-md shadow-orange-950 active:scale-98"
          >
            <Settings className="w-4 h-4 text-white" />
            <span>{lang === 'gu' ? 'કંપની સેટિંગ્સ અને એડમિન' : lang === 'hi' ? 'कंपनी सेटिंग्स व सुरक्षा' : 'Company Settings & Admin'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
