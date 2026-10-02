import React from 'react';
import {
  X,
  PlusCircle,
  Clock,
  FileText,
  Users,
  FolderOpen,
  Building,
  Fuel,
  Sparkles,
  Truck,
  Coins,
  Receipt,
  ArrowUpRight,
  ArrowDownRight,
  Camera,
  Landmark,
  Scale
} from 'lucide-react';
import { Language } from '../types/erp';
import { getTranslation, t } from '../utils/translations';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSelectAction: (actionKey: string) => void;
  lang: Language;
}

export const MobileQuickActionSheet: React.FC<Props> = ({
  isOpen,
  onClose,
  onSelectAction,
  lang,
}) => {
  if (!isOpen) return null;

  // Primary 4 Essential ERP Actions (Consolidated)
  const primaryActions = [
    {
      id: 'new_voucher',
      title: lang === 'gu' ? 'નવું વાઉચર' : lang === 'hi' ? 'नया वाउचर' : 'New Voucher',
      subtitle: lang === 'gu' ? 'રોકડમેળ વાઉચર' : lang === 'hi' ? 'रोकड़ बही वाउचर' : 'Cashbook Voucher',
      description: lang === 'gu' ? 'ડીઝલ, સ્પેરપાર્ટ્સ, સાઇટ ખર્ચ અથવા ગ્રાહક આવક નોંધો' : lang === 'hi' ? 'डीजल, पार्ट्स, साइट व्यय या ग्राहक भुगतान दर्ज करें' : 'Record diesel, spares, cash out or client payment',
      icon: Coins,
      color: 'bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-800',
      badge: lang === 'gu' ? 'વાઉચર' : lang === 'hi' ? 'वाउचर' : 'Voucher',
      badgeColor: 'bg-orange-100 text-orange-800 dark:bg-orange-900/60 dark:text-orange-300',
    },
    {
      id: 'new_partnership_voucher',
      title: lang === 'gu' ? '૫૦/૫૦ વાઉચર' : lang === 'hi' ? '50/50 वाउचर' : '50/50 Voucher',
      subtitle: lang === 'gu' ? '૫૦/૫૦ ભાગીદારી' : lang === 'hi' ? '50/50 साझेदारी' : '50/50 Partnership',
      description: lang === 'gu' ? 'પાર્ટનર ખર્ચ, આવક (Rent) કે ૫૦/૫૦ સરભર પતાવટ વાઉચર બનાવો' : lang === 'hi' ? 'पार्टनर खर्च, किराया आय या 50/50 समाधान दर्ज करें' : 'Record 50/50 partner expense, rent inflow or settlement',
      icon: Scale,
      color: 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800',
      badge: lang === 'gu' ? '૫૦/૫૦' : lang === 'hi' ? '50/50' : '50/50',
      badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300',
    },
    {
      id: 'new_hmr',
      title: lang === 'gu' ? 'HMR લોગ' : lang === 'hi' ? 'HMR लॉग' : 'HMR Log',
      subtitle: lang === 'gu' ? 'શિફ્ટ અને ડીઝલ ટાંકી' : lang === 'hi' ? 'शिफ्ट व डीजल टैंक' : 'Shift & Diesel Tank',
      description: lang === 'gu' ? 'મશીન રીડિંગ અને પુરાયેલ ડીઝલ લીટર નોંધો' : lang === 'hi' ? 'मशीन मीटर रीडिंग व डीजल खपत दर्ज करें' : 'Log machine hour meter reading & fuel liters pumped',
      icon: Clock,
      color: 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800',
      badge: lang === 'gu' ? 'HMR મીટર' : lang === 'hi' ? 'HMR मीटर' : 'HMR Meter',
      badgeColor: 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300',
    },
    {
      id: 'new_invoice',
      title: lang === 'gu' ? 'નવું GST બિલ' : lang === 'hi' ? 'नया टैक्स बिल' : 'New Invoice',
      subtitle: lang === 'gu' ? 'GST ટેક્સ ઇન્વોઇસ' : lang === 'hi' ? 'GST टैक्स चालान' : 'GST Tax Invoice',
      description: lang === 'gu' ? 'ઓટોમેટેડ GST ગણતરી સાથે ગ્રાહક ભાડા બિલ બનાવો' : lang === 'hi' ? 'स्वचालित GST के साथ ग्राहक किराया चालान बनाएं' : 'Create client rental billing with automated GST breakdown',
      icon: Receipt,
      color: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800',
      badge: lang === 'gu' ? 'ઇન્વોઇસ' : lang === 'hi' ? 'चालान' : 'Invoice',
      badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300',
    },
    {
      id: 'new_asset',
      title: lang === 'gu' ? 'નવું મશીન' : lang === 'hi' ? 'नई मशीनरी' : 'New Asset',
      subtitle: lang === 'gu' ? 'કાફલાનું મશીનરી સાધન' : lang === 'hi' ? 'फ्लीट उपकरण' : 'Fleet Machinery',
      description: lang === 'gu' ? 'કોંક્રિટ મિક્સર, જેસીબી, એક્સકેવેટર કે ક્રેન રજીસ્ટર કરો' : lang === 'hi' ? 'कंक्रीट मिक्सर, जेसीबी, पोकलेन या क्रेन दर्ज करें' : 'Register concrete mixer, excavator, dumper or crane',
      icon: Truck,
      color: 'bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800',
      badge: lang === 'gu' ? 'સાધન' : lang === 'hi' ? 'उपकरण' : 'Asset',
      badgeColor: 'bg-purple-100 text-purple-800 dark:bg-purple-900/60 dark:text-purple-300',
    },
  ];

  // Secondary Fast-Path Operations
  const secondaryActions = [
    {
      id: 'new_contract',
      title: lang === 'gu' ? 'ભાડા કરાર પત્રક' : lang === 'hi' ? 'किराया अनुबंध पत्र' : 'Rental Agreement',
      description: lang === 'gu' ? 'ગ્રાહક ભાડાની શરતો, માસિક દર અને ડિપોઝીટ નોંધો' : lang === 'hi' ? 'ग्राहक किराया शर्तें, मासिक दर व अग्रिम राशि' : 'Client machinery hire terms, monthly rate & advance',
      icon: Building,
      color: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800',
      badge: lang === 'gu' ? 'કરાર' : lang === 'hi' ? 'अनुबंध' : 'Contract',
    },
    {
      id: 'new_advance',
      title: lang === 'gu' ? 'સ્ટાફ ઉપાડ વાઉચર' : lang === 'hi' ? 'स्टाफ अग्रिम वाउचर' : 'Staff Cash Advance',
      description: lang === 'gu' ? 'ડ્રાઈવર / ઓપરેટર પગાર ઉપાડ અથવા સાઇટ પોકેટ ખર્ચ' : lang === 'hi' ? 'चालक / ऑपरेटर वेतन अग्रिम या साइट खर्च' : 'Driver / Operator wage advance or site pocket expense',
      icon: Users,
      color: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800',
      badge: lang === 'gu' ? 'પગાર' : lang === 'hi' ? 'वेतन' : 'Payroll',
    },
    {
      id: 'emi_ledger',
      title: lang === 'gu' ? 'લોન અને EMI પતાવટ' : lang === 'hi' ? 'ऋण व ईएमआई भुगतान' : 'Loan & EMI Repayments',
      description: lang === 'gu' ? 'ઓટોમેટેડ વ્યાજ ગણતરી અને બેંક રસીદ સાથે EMI ડ્રાફ્ટ નોંધો' : lang === 'hi' ? 'स्वचालित ब्याज गणना व बैंक रसीद सहित ईएमआई दर्ज करें' : 'Record EMI drafts with automated monthly interest & bank receipts',
      icon: Landmark,
      color: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800',
      badge: lang === 'gu' ? 'EMI' : lang === 'hi' ? 'ईएमआई' : 'EMI',
    },
    {
      id: 'vault',
      title: lang === 'gu' ? 'દસ્તાવેજ અને પુરાવા વોલ્ટ' : lang === 'hi' ? 'दस्तावेज़ व रसीद वॉल्ट' : 'Document & Proof Vault',
      description: lang === 'gu' ? 'અપલોડ કરેલ ડીઝલ સ્લિપ, બિલ, GST અને RC/વીમા કાગળો ઓડિટ કરો' : lang === 'hi' ? 'अपलोड की गई डीजल पर्चियां, बिल व RC/बीमा दस्तावेज' : 'Audit uploaded fuel slips, bills, GST & RC insurance papers',
      icon: FolderOpen,
      color: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
      badge: lang === 'gu' ? 'વોલ્ટ' : lang === 'hi' ? 'वॉल्ट' : 'Vault',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm transition-opacity p-0 sm:p-4">
      {/* Backdrop click to dismiss */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Slide-up / Centered Container */}
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border-t sm:border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden z-10 max-h-[90vh] flex flex-col animate-in slide-in-from-bottom sm:zoom-in-95 duration-200">
        
        {/* Grab Handle for Mobile */}
        <div className="flex sm:hidden justify-center pt-3 pb-1">
          <div className="w-12 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full" />
        </div>

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/30">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-orange-600 to-amber-500 text-white flex items-center justify-center shadow-md shadow-orange-500/20">
              <PlusCircle className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white font-display">
                {lang === 'gu' ? 'યુનિવર્સલ એક્શન હબ' : lang === 'hi' ? 'सार्वभौमिक क्रिया हब' : 'Universal Action Sheet'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'gu' ? 'કોઈપણ સ્ક્રીન પરથી તરત જ ફોર્મ ખોલો' : lang === 'hi' ? 'किसी भी स्क्रीन से तुरंत फॉर्म खोलें' : 'Launch instant creation modal from any screen'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Content Area */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          
          {/* Section 1: Core 4 Operations */}
          <div>
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {lang === 'gu' ? 'મુખ્ય ક્રિયાઓ' : lang === 'hi' ? 'मुख्य क्रियाएं' : 'Primary Actions'}
              </span>
              <span className="text-[10px] font-bold text-orange-500">
                {lang === 'gu' ? '૧-ક્લિક ફોર્મ ખોલો' : lang === 'hi' ? '1-क्लिक फॉर्म लॉन्च' : '1-Tap Form Launch'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              {primaryActions.map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.id}
                    onClick={() => {
                      onSelectAction(action.id);
                      onClose();
                    }}
                    className="flex flex-col justify-between p-3.5 sm:p-4 rounded-2xl border-2 border-slate-200/80 dark:border-slate-800 hover:border-orange-500 dark:hover:border-orange-500 bg-slate-50/70 dark:bg-slate-850 hover:bg-white dark:hover:bg-slate-800 text-left transition group active:scale-[0.97] shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2 mb-2 w-full">
                      <div className={`p-2.5 rounded-xl border shrink-0 ${action.color}`}>
                        <Icon className="w-5 h-5 group-hover:scale-110 transition-transform" />
                      </div>
                      <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md shrink-0 ${action.badgeColor}`}>
                        {action.badge}
                      </span>
                    </div>
                    <div>
                      <h4 className="font-black text-sm text-slate-900 dark:text-white leading-tight">
                        {action.title}
                      </h4>
                      <p className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 mt-0.5">
                        {action.subtitle}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 leading-snug">
                        {action.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 2: Smart Operations & Secondary Tools */}
          <div>
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {lang === 'gu' ? 'અન્ય કામગીરી' : lang === 'hi' ? 'अतिरिक्त कार्यप्रवाह' : 'Additional Workflows'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {secondaryActions.map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.id}
                    onClick={() => {
                      onSelectAction(action.id);
                      onClose();
                    }}
                    className="flex items-center gap-3 p-2.5 sm:p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-orange-400 dark:hover:border-orange-500 bg-white dark:bg-slate-850 hover:bg-slate-50 dark:hover:bg-slate-800 text-left transition group active:scale-[0.98]"
                  >
                    <div className={`p-2 rounded-lg border shrink-0 ${action.color}`}>
                      <Icon className="w-4 h-4 group-hover:scale-110 transition-transform" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                          {action.title}
                        </span>
                        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0">
                          {action.badge}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {action.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

        </div>

        {/* Footer cancel button */}
        <div className="p-3 sm:p-4 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:inline">
            {lang === 'gu' ? 'બંધ કરવા માટે ESC દબાવો' : lang === 'hi' ? 'बंद करने के लिए ESC दबाएं' : 'Press ESC to dismiss'}
          </span>
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition ml-auto"
          >
            {lang === 'gu' ? 'રદ કરો (Cancel)' : lang === 'hi' ? 'रद्द करें (Cancel)' : 'Cancel'}
          </button>
        </div>
      </div>
    </div>
  );
};


